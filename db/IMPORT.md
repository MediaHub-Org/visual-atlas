# Import plan

**Status: second pass implemented, 2026-11-23.** The owner approved the defaults:
`needs_review` / `reviewed` / `rejected`, review columns (and reviews need a
date), and a first pass over the five entities with no claim semantics. The
second pass adds the relations and claims, still as draft rows. The verbatim
payload of every imported row is kept in `imported_metadata`, so nothing the
curated tables cannot hold is lost.

What runs today:

    npm run db:migrate   # schema.sql + db/migrations/*.sql into db/.data (ignored)
    npm run db:import    # entities, relations and claims; --dry-run writes nothing
    node db/import-new-games.mjs nba-2k wwe-2k  # insert only missing games in selected franchises
    node db/import-new-reading.mjs --novel-franchises narnia,foundation --text-ids text--uzumaki
    node db/import-new-video.mjs series--halo--2022  # selected missing audiovisual works only
    npm test             # 51 tests (schema + migrations + import)

The targeted game import leaves existing works, franchise rows and memberships
untouched. New rows remain `needs_review` and keep their original seed payload.
The targeted reading import follows the same rule for selected novel franchises
and specific manga or comic IDs.
The audiovisual importer inserts selected missing works, sources and
continuities without refreshing existing records. Story collections and motion
comics use their own formats, added by migration 013.

On 2026-11-23 the local database (`db/.data`, ignored) ended with 1 source, 84
companies, 73 franchises, 909 works, 13 tags, 141 continuities, 855 franchise
memberships, 836 continuity memberships, 206 franchise/company associations, 26
company claims, 92 work/tag links and 2,413 verbatim payloads; every row is
`needs_review`.

## Why it is not a straight copy

1. **Identity.** Seed ids are strings (`film--the-phantom-menace--1999`,
   `star-wars--main-continuity`); the schema uses `bigint` identities. Matching by
   title is what the seed's own `import_contract` forbids, so migration
   `001_review_and_seed_key.sql` adds `seed_key text` with a unique index.
2. **Review state.** Every seeded claim carries `review_status: needs_review`. The
   migration adds that column (plus `reviewed_at`/`reviewed_by`) to the five
   entities and to the four claim join tables, and a check refuses `reviewed`
   without a date. The import never writes it.
3. **Claims are provisional.** Company and franchise associations are imported
   as reviewable claims, not proof of ownership. Work-company credits remain
   outside the current import.

## What the first pass imports

| Seed array   | Table        | Notes                                                                                                                    |
|--------------|--------------|--------------------------------------------------------------------------------------------------------------------------|
| `sources`    | `sources`    | no access date is invented; the seed's `verification_status` goes to `license_notes`                                     |
| `companies`  | `companies`  | name only                                                                                                                |
| `franchises` | `franchises` | name only; count claims stay in the payload                                                                              |
| `works`      | `works`      | films and series; `episode_count` only on series; an unknown animation classification imports as `false` and stays draft |
| `tags`       | `tags`       | rationale; no source id in the export, so null                                                                           |

Everything else keeps its JSON in `imported_metadata` (`provider = 'seed'`,
`external_id = '<array>:<id>'`). A seed section without a mapping aborts the
import instead of being skipped quietly.

## What the second pass imports

| Seed array                    | Tables written                                                   | Notes                                                                 |
|-------------------------------|------------------------------------------------------------------|-----------------------------------------------------------------------|
| `continuities`                | `continuities`                                                   | upserted by `seed_key`; franchise reference checked                   |
| `memberships`                 | `franchise_memberships`, `continuity_memberships`                | a row with `continuity_id: null` writes only the franchise membership |
| `franchise_company_associations` | `franchise_companies`                                         | always `catalog_association`; `ownership_asserted: false` is kept     |
| `company_relationship_claims` | `company_relationships`                                          | subject = parent, object = child; the cycle trigger still applies     |
| `work_tags`                   | `work_tags`                                                      | write-once links                                                      |

The membership type (`included` / `related_series`) is stored on both membership
tables; without it every row would read as the same claim. Migration
`002_relations_and_claims.sql` gives `continuities` and `company_relationships`
their own `seed_key` and review columns, and `work_tags` its draft state.

Natural keys make the joins idempotent: `(work_id, franchise_id)`,
`(continuity_id, work_id)`, `(franchise_id, company_id, relationship)` and
`(work_id, tag_id)`. A reviewed row is frozen: re-import refreshes only
`needs_review` rows, and a tag link that already exists is never touched.

## Rules the importer follows

- One transaction: a single bad row rolls the whole import back (tested).
- Upsert by `seed_key`; a row still in `needs_review` is refreshed, a `reviewed`
  row is frozen. A work's locally edited title and synopsis are preserved while
  still a draft; other draft fields can refresh, and seed payloads remain
  available in `imported_metadata`.
- `--dry-run` runs the real statements and rolls back (tested).
- Re-import refreshes each payload's work link as well as its contents, so the
  audit trail remains attached to the work identified by the seed.

## Third pass: sequences (owner's rule, 2026-11-24)

The seed's 235 sequences and 1,425 items are an editorial proposal from the
conversation export. They import into `sequences` / `sequence_items`
(migration `003_sequences.sql`) with `certainty = 'unknown'` and
`origin = 'editorial_proposal'` -- never `estimated` or `confirmed` -- and every
row `needs_review`. The seed's own `certainty` / `position_certainty` values stay
in the verbatim payload. Items must belong to the sequence's continuity
(composite foreign key), and a reviewed item is frozen on re-import. Release
order and narrative order of one continuity are two sequences, which is why they
do not go into `chronology_entries`.

## Fourth pass: in-world dates (2026-11-24)

`public/data/chronology/*.json` (Star Wars from Wookieepedia, CC BY-SA 3.0, written by
`scripts/fetch-wookieepedia-dates.mjs`) loads into `fictional_calendars` and
`narrative_periods` (migration `004_inworld_chronology.sql`). A period holds signed
years on the calendar's own line (N BBY = -N), the qualifier the source used
(`exact`, `circa`, `open_after`, `days_before`), the raw string and the page,
revision, retrieval date and licence. Certainty is `estimated` for a stated date and
`unknown` for an open-ended one, never `confirmed`; every row is `needs_review` and a
`reviewed` row is frozen on re-import. A date the parser could not read creates no
row (its raw string stays in the verbatim payload). The seed's editorial sequences are
not rewritten by these dates.

## Fifth pass: text media (2026-11-24)

Comics and manga live in a second committed file, `public/data/media_text_seed.json`,
with the same row shapes as the video seed (`works` with format `comic_series`,
`manga_series` or `graphic_novel`, `franchises`, `continuities`, `memberships`) plus an
`adaptations` array. `importSeed(db, seed, { text })` adds its works, franchises,
continuities and memberships to the video seed's and runs the same passes; a text id
that the video seed already uses is refused. A text work may join an existing
franchise (Dragon Ball's manga joins `dragon-ball`).

`works.setting` (migrations `006_setting.sql` and `008_setting_earth_fantasy.sql`) says where a story is set:
`earth` (realistic), `earth_fantasy` (Earth with fantasy, supernatural or superpowered elements),
`fictional_world` (a completely invented world) or `unknown` (the default). The seed's optional `setting` field is imported as is, `unknown` when absent, and any
other value stops the import. It is filled only for franchises whose setting is clear (about 750 works); the rest
stays `unknown` for the owner to review.

`works.remaster_of` and `works.remaster_kind` (migration `007_remasters_and_announced.sql`) make a film or series
the re-release of another one: `3d`, `restoration` or `special_edition`. Only films and series, with the same
format on both sides, never a chain, never a comic or manga (another edition of a comic is not a remaster here).
The seed's `remaster_of` names the original; one that is not in the seed stops the import. A remaster never counts
towards a franchise. `works.release_status` is `released` (default) or `announced` for a work with no release yet.

`adaptations` (migration `005_text_media.sql`) link a source work to the work adapted
from it, in either medium direction, by seed id. Rows import `needs_review`, certainty
`unknown` (or `estimated` if a source states it); the import **throws on `confirmed`**,
since only a reviewer sets that, and on an endpoint that is in neither seed. A reviewed
row is frozen like every other.

## Still out, on purpose

- **Chronology.** `chronology_entries` and `chronology_relations` stay empty: a
  sequence is an editorial list, not a verified chronology, so no position or
  relation is derived from it.
- **Posters.** `posters` records provenance and expiry; importing the cached files
  is a separate step under TMDB's terms.
- **Users, roles, RLS.** Still absent on purpose.
- **Publishing.** Nothing here is publishable: the export is
  `publication_ready: false` and every imported row is a draft.
