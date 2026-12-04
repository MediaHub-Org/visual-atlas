import {defineConfig, type Plugin} from 'vite';
import {access, mkdir, readdir, readFile, rename, rm, unlink, writeFile} from 'node:fs/promises';
import {createHash, randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {tmdbExpiry} from './scripts/tmdb-cache.mjs';
import {PGlite} from '@electric-sql/pglite';
import {reviewedWorks, workReview, saveWorkReview, pendingWorks, catalogueRecords} from './db/atlas.mjs';
import {sourceUrl} from './src/source-link';

// PGlite holds an exclusive filesystem lock. Queue local requests and close
// each connection before resolving, including when a query fails.
let atlasQueue: Promise<void> = Promise.resolve();
function withAtlas<T>(path: string, run: (db: PGlite) => Promise<T>): Promise<T> {
  const task = atlasQueue.then(async () => {
    const db = new PGlite(path);
    try { return await run(db); } finally { await db.close(); }
  });
  atlasQueue = task.then(() => undefined, () => undefined);
  return task;
}

// Development only: use a pre-existing, migrated database; never create or
// modify it as a side effect of opening the application.
function localAtlas(): Plugin {
  return {
    name: 'local-atlas',
    configureServer(server) {
      server.middlewares.use('/api/atlas', async (req, res) => {
        const host = req.headers.host;
        const origin = req.headers.origin;
        if (!host || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || (origin && origin !== `http://${host}`) ||
          (req.method !== 'GET' && !(req.method === 'POST' && origin === `http://${host}`))) {
          res.statusCode = 403; res.end(); return;
        }
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        const url = new URL(req.url ?? '/', `http://${host}`);
        const id = url.searchParams.get('id');
        if (url.pathname !== '/reviewed-works' && url.pathname !== '/work' && url.pathname !== '/pending') {
          res.statusCode = 404; res.end(JSON.stringify({error: 'Not found'})); return;
        }
        if (url.pathname === '/work' && (!id || id.length > 200)) {
          res.statusCode = 400; res.end(JSON.stringify({error: 'Invalid work id'})); return;
        }
        const search = url.searchParams.get('q') ?? '';
        const offsetText = url.searchParams.get('offset') ?? '0';
        if (url.pathname === '/pending' && (search.length > 200 || !/^\d{1,7}$/.test(offsetText))) {
          res.statusCode = 400; res.end(JSON.stringify({error: 'Invalid search'})); return;
        }
        if (req.method === 'POST' && (url.pathname !== '/work' || req.headers['content-type']?.split(';')[0] !== 'application/json')) {
          res.statusCode = 400; res.end(JSON.stringify({error: 'Expected JSON work update'})); return;
        }
        const path = join(process.cwd(), 'db', '.data');
        try { await access(path); } catch {
          if (req.method === 'POST') { res.statusCode = 404; res.end(JSON.stringify({error: 'No database'})); return; }
          res.end(JSON.stringify(url.pathname === '/work' ? {work: null, database: false} : url.pathname === '/pending' ? {works: [], total: 0, offset: 0, database: false} : {works: []})); return;
        }
        try {
          if (req.method === 'POST') {
            let body = '';
            for await (const chunk of req) {
              body += chunk.toString();
              if (body.length > 20000) { res.statusCode = 413; res.end(JSON.stringify({error: 'Request too large'})); return; }
            }
            let input;
            try { input = JSON.parse(body); } catch { res.statusCode = 400; res.end(JSON.stringify({error: 'Invalid JSON'})); return; }
            let saved: boolean;
            try { saved = await withAtlas(path, db => saveWorkReview(db, id, input)); }
            catch (error) {
              if (error instanceof Error && /^(Invalid editorial fields|The source must|A source URL)/.test(error.message)) {
                res.statusCode = 400; res.end(JSON.stringify({error: error.message})); return;
              }
              throw error;
            }
            if (!saved) { res.statusCode = 409; res.end(JSON.stringify({error: 'Record changed or not found'})); return; }
            res.end(JSON.stringify({saved: true})); return;
          }
          const result = await withAtlas(path, async db => url.pathname === '/work'
            ? {work: await workReview(db, id), database: true}
            : url.pathname === '/pending' ? {...await pendingWorks(db, search, Number(offsetText)), database: true}
            : {works: await reviewedWorks(db), catalogue: await catalogueRecords(db)});
          res.end(JSON.stringify(result));
        } catch (error) {
          console.error('Unable to read the local atlas database:', error);
          res.statusCode = 500;
          res.end(JSON.stringify({error: 'Unable to read the local atlas database'}));
        }
      });
    },
  };
}

// Reading 800+ sidecars on every load is slow; the status scan is cached briefly
// and invalidated whenever a poster is saved.
let statusCache: {at: number; body: {configured: boolean; posters: string[]; types: Record<string, string>; sources: Record<string, {name: string; url?: string}>}} | null = null;
const COVER_TYPES = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'} as Record<string, string>;
let provenanceQueue: Promise<void> = Promise.resolve();
function serialProvenance<T>(run: () => Promise<T>): Promise<T> {
  const task = provenanceQueue.then(run);
  provenanceQueue = task.then(() => undefined, () => undefined);
  return task;
}

// Local-only development adapter, not an authenticated production API.
function localPosters(): Plugin {
  return {
    name: 'local-posters',
    configureServer(server) {
      server.middlewares.use('/api/posters', async (req, res) => {
        const send = (status: number, data: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(data));
        };
        const origin = req.headers.origin;
        const host = req.headers.host;
        if (!host || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || (origin && origin !== `http://${host}`)) {
          return send(403, {error: 'Local requests only'});
        }
        try {
          const url = new URL(req.url ?? '/', `http://${host}`);
          if (url.pathname === '/provenance' && (req.method === 'GET' || req.method === 'POST')) {
            const id = url.searchParams.get('workId') ?? '';
            const ext = url.searchParams.get('ext') ?? '';
            if (!/^(film|series|short|text|tv|game|novel)--[a-z0-9-]+$/.test(id) || !['jpg', 'png', 'webp'].includes(ext)) return send(400, {error: 'Invalid image'});
            if (req.method === 'POST' && (!origin || req.headers['content-type']?.split(';')[0] !== 'application/json')) return send(403, {error: 'Same-origin JSON required'});
            let input: any = null;
            if (req.method === 'POST') {
              let body = '';
              for await (const chunk of req) { body += chunk.toString(); if (body.length > 12000) return send(413, {error: 'Request too large'}); }
              try { input = JSON.parse(body); } catch { return send(400, {error: 'Invalid JSON'}); }
              if (!input || typeof input.sha256 !== 'string' || typeof input.revision !== 'number' || !Number.isInteger(input.revision) || input.revision < 0 ||
                typeof input.attribution !== 'string' || input.attribution.length > 1000 || typeof input.licence !== 'string' || input.licence.length > 1000 ||
                typeof input.sourceUrl !== 'string' || input.sourceUrl.length > 2000) return send(400, {error: 'Invalid provenance'});
              if (input.sourceUrl.trim()) {
                try { if (new URL(input.sourceUrl.trim()).protocol !== 'https:') throw new Error(); } catch { return send(400, {error: 'HTTPS source required'}); }
              }
            }
            const result = await serialProvenance(async () => {
              const file = join(process.cwd(), 'public', 'posters', `${id}.${ext}`);
              const bytes = await readFile(file);
              const sha256 = createHash('sha256').update(bytes).digest('hex');
              const sidecar = `${file}.provenance.json`;
              const saved = await readFile(sidecar, 'utf8').then(JSON.parse).catch(() => null);
              const current = saved?.sha256 === sha256 ? saved : {sha256, revision: 0, attribution: '', licence: '', sourceUrl: ''};
              if (req.method === 'GET') return {status: 200, body: current};
              if (input.sha256 !== sha256 || input.revision !== current.revision) return {status: 409, body: {error: 'Image or notes changed'}};
              const next = {sha256, revision: current.revision + 1, attribution: input.attribution.trim(), licence: input.licence.trim(), sourceUrl: input.sourceUrl.trim()};
              const temp = `${sidecar}.${randomUUID()}.tmp`;
              try { await writeFile(temp, JSON.stringify(next, null, 2)); await rename(temp, sidecar); }
              finally { await rm(temp, {force: true}); }
              return {status: 200, body: next};
            });
            return send(result.status, result.body);
          }
          if (req.method === 'GET' && url.pathname === '/status' && statusCache && Date.now() - statusCache.at < 15000) {
            return send(200, statusCache.body);
          }
          if (req.method === 'GET' && url.pathname === '/status') {
            const dir = join(process.cwd(), 'public', 'posters');
            const files = await readdir(dir).catch(() => [] as string[]);
            const textCache = await readFile(join(process.cwd(), 'public', 'data', 'text_metadata.json'), 'utf8').then(JSON.parse).catch(() => null);
            const posters: string[] = [];
            const types: Record<string, string> = {};
            const sources: Record<string, {name: string; url?: string}> = {};
            const images = files.filter(f => /^(film|series|short|text|tv|game|novel)--[a-z0-9-]+\.(jpg|png|webp)$/.test(f));
            // Metadata reads are independent. Sequential reads can keep every poster
            // invisible for minutes on Windows/cloud-backed folders.
            for (let offset = 0; offset < images.length; offset += 64) {
              await Promise.all(images.slice(offset, offset + 64).map(async file => {
              const path = join(dir, file);
              try {
                const meta = JSON.parse(await readFile(`${path}.json`, 'utf8')) as {expires: string; sha256: string; suppressed?: boolean; source?: unknown; sourceUrl?: unknown; pageUrl?: unknown; tmdbId?: unknown};
                if (meta.suppressed) return;
                if (Date.now() >= Date.parse(meta.expires)) {
                  const digest = createHash('sha256').update(await readFile(path)).digest('hex');
                  // Never remove an image changed independently since our download.
                  if (digest === meta.sha256) {await unlink(path); await unlink(`${path}.json`);}
                  return;
                }
                const id = file.slice(0, file.lastIndexOf('.'));
                if (typeof meta.source === 'string' && meta.source.trim() && meta.source.length <= 100) {
                  let rawUrl = meta.sourceUrl ?? meta.pageUrl;
                  // TMDB sidecars store the numeric id; its page is built from it, never from the title.
                  if (meta.source === 'TMDB' && Number.isInteger(meta.tmdbId)) {
                    const kind = /^(series|tv)--/.test(id) ? 'series' : /^(film|short|motion)--/.test(id) ? 'film' : null;
                    if (kind) rawUrl = sourceUrl('tmdb', meta.tmdbId as number, kind) ?? rawUrl;
                  } else if (meta.source === 'IGDB') {
                    // The sidecar only records the IGDB home page, not the game's page.
                    rawUrl = undefined;
                  } else if (meta.source === 'AniList') {
                    const entry = textCache?.entries?.[id];
                    if (entry?.source === 'anilist' && Number.isInteger(entry.sourceId)) rawUrl = sourceUrl('anilist', entry.sourceId, 'manga') ?? rawUrl;
                  }
                  let url: string | undefined;
                  if (typeof rawUrl === 'string') {
                    try { const parsed = new URL(rawUrl); if (parsed.protocol === 'https:') url = parsed.href; } catch { /* no valid source URL */ }
                  }
                  sources[id] = {name: meta.source, ...(url ? {url} : {})};
                }
              } catch (error) {
                if ((error as NodeJS.ErrnoException).code !== 'ENOENT') return;
              }
              const id = file.slice(0, file.lastIndexOf('.'));
              const ext = file.slice(file.lastIndexOf('.') + 1);
              if (!posters.includes(id)) posters.push(id);
              if (ext !== 'jpg') types[id] = ext;
              }));
            }
            statusCache = {at: Date.now(), body: {configured: !!process.env.TMDB_API_KEY, posters, types, sources}};
            return send(200, statusCache.body);
          }
          // A cover the owner supplies for a comic or manga: raw image bytes, validated by magic number.
          if (req.method === 'POST' && url.pathname === '/upload') {
            const type = String(req.headers['content-type'] ?? '').split(';')[0].trim();
            const ext = COVER_TYPES[type];
            const workId = url.searchParams.get('workId') ?? '';
            if (!origin || !ext) return send(403, {error: 'Same-origin JPEG, PNG or WebP required'});
            if (!/^(text|novel|game)--[a-z0-9-]+$/.test(workId)) return send(400, {error: 'Only reading works and games take an uploaded cover'});
            const chunks: Buffer[] = [];
            let size = 0;
            for await (const chunk of req) { size += chunk.length; if (size > 5_000_000) return send(413, {error: 'Cover too large'}); chunks.push(chunk as Buffer); }
            const data = Buffer.concat(chunks);
            const magic = {jpg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47], webp: [0x52, 0x49, 0x46, 0x46]}[ext]!;
            if (!magic.every((value, index) => data[index] === value)) return send(400, {error: 'The file is not the image type it claims'});
            const dir = join(process.cwd(), 'public', 'posters');
            await mkdir(dir, {recursive: true});
            for (const other of ['jpg', 'png', 'webp']) { await rm(join(dir, `${workId}.${other}`), {force: true}); await rm(join(dir, `${workId}.${other}.json`), {force: true}); }
            const target = join(dir, `${workId}.${ext}`);
            await writeFile(target, data);
            // No expiry: the owner chose this file, it is not a provider cache.
            await writeFile(`${target}.json`, JSON.stringify({source: 'uploaded by the owner', cachedAt: new Date().toISOString(), sha256: createHash('sha256').update(data).digest('hex')}, null, 2));
            statusCache = null;
            return send(200, {url: `/posters/${workId}.${ext}`});
          }
          return send(404, {error: 'Not found'});
        } catch {
          return send(500, {error: 'Poster operation failed. Check connectivity and server configuration.'});
        }
      });
    }
  };
}
// Vite copies public/ into the build. The TMDB cache (posters, imported years and credits)
// is local-only: TMDB's terms forbid redistributing it, so a build never ships it.
function stripTmdbCache(): Plugin {
  let outDir = 'dist';
  return {
    name: 'strip-tmdb-cache',
    apply: 'build',
    configResolved(config) { outDir = config.build.outDir; },
    async closeBundle() {
      await rm(join(outDir, 'posters'), {recursive: true, force: true});
      await rm(join(outDir, 'data', 'tmdb_metadata.json'), {force: true});
      await rm(join(outDir, 'data', 'tmdb_credits.json'), {force: true});
      await rm(join(outDir, 'data', 'tmdb_runtimes.json'), {force: true});
      await rm(join(outDir, 'data', 'tmdb_titles.json'), {force: true});
      await rm(join(outDir, 'data', 'tmdb_tv_details.json'), {force: true});
      await rm(join(outDir, 'data', 'text_metadata.json'), {force: true});
      await rm(join(outDir, 'data', 'igdb_game_metadata.json'), {force: true});
      await rm(join(outDir, 'data', 'text_adaptation_proposals.json'), {force: true});
    },
  };
}

// Relative base: the build works at a site root and under a project path (GitHub Pages).
export default defineConfig({base: './', plugins: [localAtlas(), localPosters(), stripTmdbCache()], server: {host: '127.0.0.1'}});
