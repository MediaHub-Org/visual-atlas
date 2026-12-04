# Frame — Visual Atlas

A first, local-only React/Vite prototype of a visual atlas of film and television.

Run `npm install`, then `npm run dev`. `npm run build` checks types and builds;
`npm test` runs the schema, unit and render tests. The conversation export in
`public/data/media_atlas_seed.json` is **unverified demonstration data**, not a
publishable catalogue. Posters and imported years come from a local TMDB cache
(see below); without it the cards fall back to generated artwork. This prototype
has a local-only database adapter, but no production backend, admin authentication or editing. See
the central roadmap in `AgenticHub/workspace-panel/working/ROADMAP.md` for scope and next steps.

## TMDB terms (what this repo does about them)

- **Non-commercial only.** TMDB's API may not be used commercially without a
  written agreement.
- **Attribution.** The TMDB logo and the "not endorsed or certified by TMDB"
  notice are shown in the app header and the detail panel.
- **Cache limit.** TMDB content may be cached for at most six months. Posters and
  imported years expire after 150 days (`scripts/tmdb-cache.mjs`); the app hides
  expired years and drops expired unchanged posters on start, and the scripts
  re-fetch them.
- **No redistribution.** The cache (`public/posters/`,
  `public/data/tmdb_metadata.json`, `public/data/tmdb_credits.json`) is ignored by Git, and `npm run build` strips
  it from `dist/`, so neither the repo nor a build ever contains TMDB images or cached metadata. The published
  site only links to posters on TMDB's image CDN (see *Published site*).

`npm run db:migrate` creates the local database and `npm run db:import` imports
the seed as provisional data. In development the UI overlays reviewed titles
and synopses from that database on the JSON catalogue, and adds standalone local
works with stable keys and their non-rejected franchise memberships. Other
fields and relations still come from JSON. The published static site does not
read the database.
The schema's invariants are tested against a real
PostgreSQL engine with `npm run test:db` (no server needed). The development
server is intended for local use only; do not expose it publicly.

## Licence

The code is **AGPL-3.0-or-later** (`LICENSE`): you can read, run, modify and share it, but a modified copy must stay
open under the same licence, including when it is run as a website for others. The editorial data is
**CC BY-NC-SA 4.0** (`LICENSE-DATA.md`): shareable with credit, not for commercial use, and under the same terms.
The in-world dates keep their fan wikis' CC BY-SA 3.0 (Wookieepedia, Marvel Cinematic Universe Wiki, DC Extended Universe Wiki) or Memory Alpha's
CC BY-NC 4.0 (Star Trek). See `NOTICE.md` for the third-party sources and why their
images and credits are never published.

## Published site

Live at **https://mediahub-org.github.io/visual-atlas/** (GitHub Pages). The data is demonstration data from an
unverified editorial seed; it is marked as such in the page footer.

The site is **static and prebuilt**: `npm run site:build` builds the app with relative paths, copies it into `site/`
(committed), and refuses to finish if anything that may not be redistributed is in it (posters, covers, the TMDB,
AniList and Comic Vine caches, `.env`; the rules are in `scripts/publish-guard.mjs` and tested). The workflow
`.github/workflows/pages.yml` only uploads `site/`: it installs nothing and builds nothing, so no npm runs on
GitHub and what is published is exactly what was built and checked here. `npm run site:check` re-checks the
committed `site/`. The published site hosts no poster or cover image files or raw provider caches.
Instead `site:build` writes `site/data/poster_links.json`, a map from work id to the cover's URL on
its source's own CDN (`image.tmdb.org`, Wikimedia, AniList, Comic Vine, IGDB or Open Library; `scripts/poster-links.mjs`, tested). The page
loads each cover from there. Expired cache entries and owner-supplied covers are left out, and the check refuses any
link to another host. Run `npm run dev` to see local-only credits and owner-supplied covers.
Rebuilding derives the links and public IGDB metadata from the local caches: a checkout without
those caches will produce fewer links and no IGDB metadata. Refresh the caches before rebuilding;
the committed `site/` itself can be served without credentials.

To publish a change: `npm run test`, `npm run site:build`, commit `site/` with the change, push to `main`.

## Views, settings and grouping

For the Valve candidates requested for the catalogue, a group must contain at
least five distinct works across media. Half-Life and Portal are separate
franchises grouped as a shared world, based on a [statement by Gabe Newell](https://store.steampowered.com/news/posts/?appids=620%3A93&enddate=1304854934),
without asserting a story order. Counter-Strike has five separately catalogued
releases; CS2 was distributed as an upgrade to CS:GO. Dota and Artifact currently
have four distinct works including the animated series, so their existing seed
data is retained but held out of the catalogue until the minimum is met. Other
Valve games are not grouped merely because they share a developer.

*The Last of Us* and *Elden Ring* now include at least five distinct works
across games, expansions and adaptations. Expansions and alternate adaptations
are explicitly identified; *Dark Souls* is counted separately from *Elden Ring*. Franchise
groupings do not imply that films, reboots and games share a continuity: the
Halo television series, for example, has its own Silver Timeline. Books of
short stories and motion comics retain their own formats. The publisher places
*Elden Ring Nightreign* in a parallel universe to *Elden Ring*; that distinction
is retained rather than inferred from the developer.

The bare address opens a **welcome page** without the sidebar: a hero with a collage of covers spread over the
catalogue's years (each opens its work), a stats strip, the **Watch** and **Read** doors, the eight largest
universes (each opens its filtered dashboard), the three views, and a works-per-decade chart
(`src/components/Welcome.tsx`). Settings open only from the gear at the top right.
Each door opens that catalogue's dashboard (`?media=all`, `video` or `text`, always present on a dashboard, so
older links still open one); the brand logo and "Atlas" in the breadcrumb return to the welcome page, and Back does
too. The catalogue switch is **All | Watch | Read**, All first and the default: films, series, anime, comics and manga
together, so a universe shows its manga and its anime (Dragon Ball) or its comics and its films (Marvel) side by side.
It lives on the welcome page and desktop sidebar; on narrow screens a labelled
top navigation replaces the sidebar. The game sidebar shows one franchise list;
developer and publisher filters remain available in the catalogue controls.
The result count shows matching works out of the selected catalogue total.

The sidebar is a short list: the switch and the **media groups** (the roots of the company tree: Skydance, Disney,
Hitotsubashi Group...), the ten largest for the open catalogue and "+N more"; a group opens to its companies (skipping a chain of single
holding companies: Comcast opens on Universal, DreamWorks, Illumination), and only that list scrolls. A media group
spans two or more franchises; a company tied to a single franchise is its producer or rights holder (Amblin for
Jurassic Park, Danjaq for James Bond, Legendary for Godzilla) and sits in a folded **Producers & rights holders**
list, since it already counts under the studio that owns the franchise. Groups that cover exactly the same works are one row (Pokemon's co-owners: Nintendo · The
Pokemon Company · Game Freak · Creatures), and labels sit under their owners (TriStar and Ghost Corps under Sony
Pictures, Summit under Lionsgate, United Artists under Amazon MGM, Blue Sky under 20th Century, Nickelodeon under
Paramount, Eon under Danjaq; `needs_review` claims). One tree serves every catalogue: films and series hang from a company by franchise, comics and manga
by their original publisher, and the text seed links publishers to their groups (Disney → Marvel Comics, Warner Bros.
→ DC, Hitotsubashi Group → Shueisha, Shogakukan and Hakusensha; `needs_review` claims). **Search** sits in the top bar on
every page (the welcome page too, where typing opens the results; "/" focuses it from anywhere); the dashboard keeps
only the Remasters chip above its filters. **Display** (Posters / Text) and **Sort** sit at the right of the view tabs. Location,
**Format** (its counts follow the chosen universe or franchise), **Universes** (families first, then the largest
franchises, "+N more") and Collections are pill rows; on narrow screens the media groups become a pill row too.
**Sort** has two keys, Date and A–Z; clicking the active one reverses it (↑ / ↓; `?sort=releaseDesc`, `title`,
`titleDesc`).

Five views share one toolbar and URL: cards, list/table, company hierarchy,
narrative sequences and a vertical release timeline. Editorial **collections** (tags from the seed) are
collections, not ownership or verified influence claims. Remasters (3D re-releases of Disney and Fox films, special editions, restored series) are separate works that
re-release a film or series; the **Remasters** chip in Watch shows or hides them (hidden by default, saved) and
they carry a mark next to the title. Announced works (Bond 26, the HBO Harry Potter series) carry an "Announced" mark.
Comics and manga have no remasters. Curated `creators` and `release_year` in `media_text_seed.json` win over the
imported ones. The **Location** pills (Earth / Earth fantasy / Fictional world / Not classified, `?setting=`) comes from `works.setting`; a work
nobody has classified stays "Not classified" rather than being guessed. Covers that TMDB, AniList and Comic Vine
could not match are backfilled by `node scripts/fetch-wikipedia-covers.mjs` (the lead image of a hand-listed Wikipedia
article, local-only cache like the others, never a logo), and `scripts/tmdb-ids.mjs` lists the TMDB ids of translated
or renamed films so `fetch-posters.mjs` reads them directly; a remaster without its own poster or credits shows those
of the work it re-releases. The Watch format filter is Film, Series, Anime and Cartoon (Anime and Cartoon are flags across film and series). Card size and year spacing are fixed (no density setting): the gap
between years on the release timeline and the in-world date axis grows with the years between them, clamped. In
In-universe timeline each story line is a wrapping grid read left to right and top to bottom (the badge is the
position), never a sideways scroll. The timeline uses the full width for works released in the same year. Company groups come from the seed's unverified
parent-company claims; they are labelled as claims, never as verified ownership.

Settings (gear icon) store language (English/Spanish), theme (dark/light/system),
and base calendar in `localStorage`. The base calendar
is a display preference: year-only releases are never converted. The converter
accepts complete Gregorian dates and offers Gregorian, Hebrew and three named
Islamic variants through the browser's `Intl` implementation.

`npm run test:db` (102 tests) exercises the proposed schema; `npm run build`
type-checks and builds. The seed is fetched at runtime from
`public/data/media_atlas_seed.json`, so the JavaScript bundle stays around
310 kB (95 kB gzip).

## Posters and offline use

The local development server can search TMDB and save a selected poster. Obtain
a TMDB API key for non-commercial use, copy `.env.example` to `.env` in this
directory and enter the key there, privately. Restart `npm run dev`. Never send
the key in chat or put it in frontend code. Open a work, search in its details,
check the title and year and explicitly confirm a poster. No automatic match is
made. The key is used only by the local development server.

Saved posters and their sidecar metadata are in `public/posters/`, excluded from
Git. They can be viewed offline while the local app is running. Separate local
notes for image attribution, source and licence or permission are editable from
the work detail. They are tied to the image's content hash, are not published,
and do not establish or verify rights. TMDB posters are cached for at most 150
days, shorter than its six-month cache limit. Expired
unchanged cache files are removed when the app checks its posters; if the app is
not started, remove expired files yourself. Replaced or manually modified files
are not automatically removed. Review TMDB's current terms and attribution
requirements before distribution; the bundled logo is from its approved logos
page. This development adapter has no administrator authentication and must not
be exposed to a network.

For a first local library, the backfill script matches titles exactly (normalised
title plus release year) and skips anything ambiguous instead of guessing:

```powershell
node --env-file-if-exists=.env scripts/fetch-posters.mjs --dry-run --limit 20
node --env-file-if-exists=.env scripts/fetch-posters.mjs --franchise "Star Wars"
```

Pass arguments to `node` directly: this npm version swallows flags after
`npm run … --`, so the npm alias only works without arguments. The script is
resumable, skips works that already have an image, checkpoints its manifest
every 25 works and writes saved, ambiguous and unmatched results to
`public/posters/manifest.json`. Review the ambiguous list in the app; each work
also has its own manual search box.

Runs on 2026-11-19 cached **871 of 909 posters (~82 MB)**; 38 works
remain, almost all *Crayon Shin-chan* and *Doraemon* films whose English titles
differ on TMDB. The matcher accepts an exact title, a contained title with the
exact year, or an exact alternative title; it allows a ±2 year window only for an
exact title (festival vs. wide release), prefers the popular entry when two
catalogue duplicates share title and year, and refuses event/premiere titles.
`scripts/title-rules.mjs` holds the explicit, reviewable overrides for seed
labels such as «Doctor Who: original series» or «Doraemon: 1979 series».

## Text media (comics & manga)

The sidebar's Watch, Read and Play buttons can be selected independently or in
combination. At least one stays active; the welcome page's All button selects
all three. Pair selections use `?media=video,text`, `?media=video,game` or
`?media=text,game`; existing single-media and `?media=all` links still work.
TV formats are reached through the Format row whenever Watch is selected, and
open inside the atlas with the sidebar. Existing `?media=tv` links still open
the TV view. TV versions have their own filters and are not included in the
other works' counts or timelines.

**Games and novels pilot:** Play (`?media=game`) includes an initial, incomplete
selection of games; novels appear in Read and All. The browser merges the
provisional `media_games_seed.json` and `media_novels_seed.json` alongside the
existing seeds; the database importer also imports their draft rows.
Their titles and memberships need independent review, and unknown dates,
platforms, creators and rights are deliberately omitted. The games seed also
contains three Avatar films so its games can be browsed with the films. Shared
franchise membership does not assert shared continuity. Game and novel covers
can be cached locally or uploaded by the owner from each work's detail.
`scripts/seed-games-novels.mjs` generates the pilot and preserves existing work
IDs when entries are reordered; it refuses to remove or rename a work without
an explicit identity review. Sourced platform lists are selections, not
necessarily every supported platform.
`node scripts/fetch-steam-game-covers.mjs` can also cache a small, explicitly
identified set of Steam covers locally; it verifies each Steam title and does
not replace an existing image. Steam files are not included in the static site.
For IGDB, register a confidential app in the Twitch Developer Console and add
`IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` to the ignored local `.env` file.
Then run `node --env-file-if-exists=.env scripts/fetch-igdb-covers.mjs` (optional
`--limit N` or `--only game--…`). It skips existing images and ambiguous titles,
checks a release year when supplied, and records the IGDB ID and provisional
matching evidence in local sidecars. The static site links to valid IGDB CDN
images without copying the downloaded image files.
Never put credentials in the client or commit them.
`node --env-file-if-exists=.env scripts/fetch-igdb-game-metadata.mjs` retrieves
provisional release years, platforms, developers and publishers for games whose
IGDB cover IDs have already been matched. It caches the results locally in
`public/data/igdb_game_metadata.json`; the release timeline and game filters use
fresh local entries, with curated years taking priority. The raw cache is ignored by
Git and excluded from static builds; `site:build` exports a validated, attributed
subset for known games, keeping expiry and provisional status. A platform or credit can refer to a later
port or another region; it is not an ownership claim. Games without a sourced
in-universe position are grouped separately and ordered by release only, never
presented as a story chronology. `public/data/game_sequences.json` contains
small, source-linked editorial proposals for Halo, The Witcher and Mass Effect;
they do not place other works or establish a common continuity with adaptations.
These frontend groupings are not imported as reviewed database claims.
`node scripts/fetch-novel-covers.mjs` and `node scripts/fetch-comic-covers.mjs`
use conservative Open Library title/author matching and retain source details
in local sidecars. A cover represents one edition or volume and is not assumed
to be the first; existing or suppressed images are never overwritten. These
image files stay local; valid Open Library covers are linked directly from its CDN
in the published site, with attribution.
The **Watch** and **Read** catalogues (`?media=video`, `?media=text`) narrow the whole
catalogue (Watch: films, series and anime; Read: novels, comics, manga and graphic novels). Read has the same filters as
Watch: Location, Format, **Publishers** (each work's original publisher, `work_company_credits` with role
`original_publisher`; Shueisha and DC reuse the video seed's company rows) and **Collections** (eleven editorial
tags such as Shōnen Jump Classics, Silver Age Marvel or European Comics). Years, creators and locations
are omitted where unknown; editorial data remains `needs_review`. Its In-universe timeline shows one
**Publication order** line per universe (first year of each series), never a reading order. Text media is its own catalogue with its own franchises and is linked to
video adaptations. The comics and manga catalogue lives in `public/data/media_text_seed.json`, using the same row shapes as the
video seed; its editorial entries are provisional, and no synopsis is copied.

- **Adaptations** (`adaptations` table, migration `005_text_media.sql`) link a source work
  to the work adapted from it, either direction. Seed links are certainty `unknown`
  (shown as "Editorial proposal · unverified"); the import refuses `confirmed`.
- **Not in the pilot:** volumes, issues, arcs, reading order, regional
  editions, in-world chronology. Read's "In-universe timeline" only groups works by series (Marvel and DC
  as families), with no position; it never invents an order.
- **Local enrichment:** `node --env-file-if-exists=.env scripts/fetch-text-metadata.mjs`
  (`--dry-run`, `--only <id>`, `--limit`) takes year, creators and a cover from AniList
  (manga, no key) and Comic Vine (`COMICVINE_API_KEY` in `.env`, never committed). Cache:
  `public/data/text_metadata.json` and covers in `public/posters/`, local-only, 150-day
  expiry, ignored by Git and stripped from `dist/`. A work is cached only on an exact
  normalised title match. AniList's reported adaptations go to
  `public/data/text_adaptation_proposals.json` for you to review; they never enter the
  seed on their own. AniList forbids hoarding data and branding with its name; the footer
  credits each source in use.
- **Covers:** the script saves JPEG, PNG or WebP covers (`public/posters/<id>.<ext>`); in a comic or manga's card, "Add cover…" lets you pick your own image file (local server only, no expiry).
- **Add a title:** add the work, its franchise membership (an existing franchise id or a
  new franchise) and, if a video work really adapts it, an `unknown` adaptation to
  `media_text_seed.json`; run `npm test` and `npm run db:import -- --dry-run`.

## Universe families and the franchise size rule

`public/data/universe_families.json` holds the families the owner approved: Marvel and DC
(comics included) and **Disney / Pixar**, flagged `theory: true` because the shared world is a
fan theory the studios do not confirm (badge "Fan theory"). A family only groups blocks; it
never merges continuities.

A Watch franchise ordinarily needs **four distinct works**; films, series and shorts each count once,
while seasons and re-releases do not. User-requested exceptions and franchises linked across media are
listed in `tests/franchise-size.test.mjs`, which enforces the Watch rule.
Many works were typed from knowledge and then compared with TMDB
(`TMDB_API_KEY` in `.env`); all stay `needs_review`.

## In-world chronology

The release timeline orders works by real-world year; the **in-universe order** view
orders them inside their story, one **story line** per continuity. A universe with a calendar gets a switch inside
its block, **Story lines | By in-world date**, that places works on that universe's own calendar (only universes
with dates show it). The pilot is Star Wars: BBY/ABY
(years before/after the Battle of Yavin), with the dates taken from Wookieepedia's
canon timeline (`canon_timeline`/`timeline`, never Legends) and kept in the committed
file `public/data/chronology/star-wars.json`. Each entry carries the page, its URL,
the revision id, the retrieval date, the licence (**CC BY-SA 3.0**) and the raw
infobox string; the detail panel and the footer credit Wookieepedia. They are that
wiki's claim, not verified facts: in the database they are `estimated` (or `unknown`
when open-ended) and `needs_review`. Where the seed's list order disagrees with the
dates the axis says so; the dates never rewrite the list.

The second is the **Marvel Cinematic Universe**: ordinary years ("2012", "1260 BC") read from the Dates column of
the Marvel Cinematic Universe Wiki's *Chronological Order/Viewing Timeline* table (one request; committed file
`public/data/chronology/mcu.json`, CC BY-SA 3.0, with the page revision and the raw cells). A film is its row; a
series spans its episode rows, and is left undated when any episode names no year (Loki: "Outside of
Space-Time"). A row the wiki colours as an alternate universe keeps that Earth as the period's label
(The Fantastic Four: First Steps, 1965 · Earth-828). The map of the 41 MCU works is
`scripts/chronology/mcu-pages.mjs`; refresh with `node scripts/fetch-mcu-dates.mjs`. Story-line cards show this
date above the title, and each axis credits only its own source.

The third is the **DCEU** (`public/data/chronology/dceu.json`, DC Extended Universe Wiki, CC BY-SA 3.0). That wiki has
no per-film date column: its year and decade pages (listed by `Template:TimelineNavigation`) tag each event with the
film it comes from (`{{Media button|MoS}}`). A film's year is the year holding the most of its tagged events, and the
entry stores those counts ("16 of 21 events tagged WW fall in 1918"); a tie or no tagged event dates nothing (The
Suicide Squad has no tagged events). Justice League pools the theatrical and Snyder-cut tags. 14 of the 15 DCEU films
are dated; refresh with `node scripts/fetch-dceu-dates.mjs`. The other DC continuities (Burton, Nolan, Reeves,
classic Superman, the DCAU, the 2025 DCU) have no such source and stay undated.

The fourth is **Star Trek** (`public/data/chronology/star-trek.json`, Memory Alpha, **CC BY-NC 4.0**, compatible with
the data's non-commercial licence and credited separately). Only years linked in the `date` field of a film or
episode page count, never stardates; a linked decade ("[[2270s]]") is approximate (c. 2270–2279). A film is its
page; a series spans from its first to its last episode, each end with fallback candidates (the Enterprise finale
and the Strange New Worlds pilot link no year). Kelvin-timeline films carry that label. All 21 works are dated, from
Enterprise (2151–2155) to Nemesis (2379); the map is `scripts/chronology/star-trek-pages.mjs`, refresh with
`node scripts/fetch-memory-alpha-dates.mjs`.

The fifth is the **Wizarding World** (`public/data/chronology/harry-potter.json`, Harry Potter Wiki, CC BY-SA 3.0),
and it is different in kind: that wiki has no in-world date field on film or novel pages, so the years are an
**editorial map** (`scripts/chronology/harry-potter-pages.mjs`) from each film to the wiki page of its school year
("1994–1995 school year") or year ("1926"). `node scripts/fetch-harry-potter-dates.mjs` keeps a film dated only while
that page mentions every clue listed for it (Goblet of Fire: "Triwizard Tournament"), and the axis says the years
are an editorial map rather than the wiki's claim (`source.method: "editorial-map"`). All 11 films are dated, from
Fantastic Beasts (1926) to Deathly Hallows: Part 2 (1998); the documentary and the HBO series stay undated.

The sixth is **Middle-earth** (`public/data/chronology/middle-earth.json`, The One Wiki to Rule Them All on Fandom,
CC BY-SA 3.0; Tolkien Gateway answers automated clients with a browser challenge, so it is not used). Its calendar
counts **ages**: one continuous count (First Age y = y − 590, Second Age y = y, Third Age y = 3441 + y) printed per age
("T.A. 2941", "S.A. 1693"; `calendar.ages`, read by `formatYear`). An event page's infobox `date` gives the years
when it links one ([[TA 3019]]: The Two Towers via the Battle of the Hornburg); otherwise a year page ("TA 2941")
gives its title's year only while it mentions the film's clue. All 9 works are dated, from The Rings of Power
(S.A. 1693–1701) to The Return of the King (T.A. 3019); refresh with `node scripts/fetch-middle-earth-dates.mjs`.

The seventh is **Jurassic Park / Jurassic World** (`public/data/chronology/jurassic.json`, Jurassic Park Wiki,
CC BY-SA 3.0). Its *Timeline* page has year sections (`===1993===`, `===May 1997===`), and a film is dated by the
section that says its events happen ("The events of {{film|7}} occur", or a link to the film's page); a mere
citation does not count. Jurassic World, which the page never says that of, keeps an editorial year (2015) only
while that section mentions "Indominus". All 7 films are dated, from 1993 to Rebirth in 2027; refresh with
`node scripts/fetch-jurassic-dates.mjs`.

**Godzilla** has no in-world dates on purpose. Wikizilla does not answer automated clients, and the Godzilla Wiki's
year pages cite most films once, often for a backstory (Final Wars would land in 1964, King of the Monsters in
2002) or not at all (Minus One, Shin Godzilla); its MonsterVerse timeline stops in the 1950s. A rule on that data
would publish wrong years, so the films keep only their release years.

The Star Wars map covers the films and eleven series; works with no story-line position (the series) are listed
open and ordered by in-world date in a universe that has a calendar. The Bad Batch stays undated ("19 BBY–During or
after 18 BBY" is not an accepted shape). Refresh with `node scripts/fetch-wookieepedia-dates.mjs`. A second franchise needs a
file like `scripts/chronology/star-wars-pages.mjs` (calendar block + reviewed page map),
a fetch run and its name added to `CHRONOLOGY_FILES` in `src/data.ts`. A date the
parser cannot read is stored raw with no value, never guessed.

## Imported credits

`scripts/fetch-credits.mjs` imports directors, writers (a series' creators) and the
eight top-billed cast with their characters into `public/data/tmdb_credits.json`
(same local-only cache and 150-day expiry as the years and posters). It only looks up
works whose TMDB id is already known from a saved poster or an imported year, never
by title, and keeps that id in each entry: the detail panel shows it as «TMDB #id»
with a link, so a wrong poster match is visible instead of spreading to the credits.
Run `node --env-file-if-exists=.env scripts/fetch-credits.mjs` (`--limit N`,
`--force`). Names in the panel filter the collection by person (`?person=<id>`), and
the search box also matches them. Nothing here is verified.

## Imported metadata

TV-format logos and national-version posters can be fetched with `npm run tv-artwork:fetch`.
Only unambiguous TMDB matches with a matching year and country are used; missing artwork
shows a neutral icon. These images use the same local cache, expiration and published
CDN-link rules as other covers, and individual programme titles remain in their local form.
The same command caches provisional TV season and episode counts in
`tmdb_tv_details.json`, which is displayed locally and excluded from published builds.

Film and short-film durations can be refreshed with `npm run runtimes:fetch`.
The script uses existing poster matches and checks the release year against TMDB;
ambiguous or missing matches and re-releases are skipped. Durations are provisional,
can vary by edition, expire after 150 days, and are displayed only in local development.
The `tmdb_runtimes.json` cache is ignored by Git and excluded from published builds.

`npm run titles:fetch` refreshes explicit English and Spain-Spanish TMDB titles for
film and series IDs already matched by a poster and checked against the release year.
The interface falls back to the seed title when a translation is unavailable or expired;
the `tmdb_titles.json` cache is local-only and is not included in published builds.

`scripts/fetch-metadata.mjs` fills only release years the seed leaves empty and
writes `public/data/tmdb_metadata.json` (a local cache, ignored by Git; each
entry expires after 150 days and is re-fetched on the next run). It never overwrites a curated field; the
UI marks those years with an asterisk and explains the origin in the detail
panel. Run on 2026-11-19: all 92 year-less series got a first-air year — 69 reused
the poster cache and the rest came from search with title overrides. Series
labelled «: anime», «: original series» or «: 1979 series» are resolved through
`scripts/title-rules.mjs`, never by guessing from the label alone.

Each work's detail shows **Original source** links built only from identifiers the
catalogue already holds: `external_ids`, `source_ids` rows with an https URL,
`imported_metadata` provider ids, and — in local development — the poster sidecar's
TMDB, AniList, Open Library, Steam or Wikipedia page and the credits' TMDB id.
A title is never turned into a URL. A numeric IGDB or Comic Vine id does not name
a page by itself, so those pages come from the committed
`public/data/source_pages.json` (work id → an IGDB slug or a Comic Vine volume's
own `site_detail_url`); a work without a recorded id still shows no guessed page.
`src/source-link.ts` holds the per-provider constructor and
`tests/source-link.test.mjs` covers it; `scripts/source-pages.mjs` validates the
file and its parsers are tested. The published site can only show links
derivable from committed data; a checkout with the local caches has more.

`npm run slugs:fetch` fills `source_pages.json` from numeric ids already recorded
by the cover scripts: IGDB through `IGDB_CLIENT_ID`/`IGDB_CLIENT_SECRET`, Comic
Vine through `COMICVINE_API_KEY` (about one request per second), reusing existing
rows. It stores no provider payload and no credential, and leaves the file
untouched when no numeric ids are cached. Run `npm run site:build` afterwards so
the committed site ships the new links.

Comics that have no source page yet are reviewed with
`npm run comics:review` (`node --env-file-if-exists=.env
scripts/fetch-comicvine-sources.mjs`, with `--dry-run`, `--limit`, `--only` and
`--refresh`). It searches Comic Vine and records a volume in `source_pages.json`
only when the catalogue's title, first-publication year **and** original publisher
all equal that volume's own record. Every other result is written to
`docs/comicvine-review.md` with the closest candidates: a title alone never
becomes a URL. The key is read in this process only; candidates are cached under
`out/audit/` (ignored by Git) so a re-run does not repeat the lookups.


```powershell
node --env-file-if-exists=.env scripts/fetch-metadata.mjs
```

To use an independently licensed local JPEG instead, place it in
`public/posters/` using the exact work ID as filename, e.g.
`film--the-phantom-menace--1999.jpg`, and reload the page. Work IDs appear in
the `work` URL parameter when the detail panel is open. Do not reuse a TMDB
poster under this mechanism to bypass its cache limit. You are responsible for
the rights and attribution of independently sourced images.
