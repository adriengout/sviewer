# Local Superset 6.1 with the sViewer plugin built in

Dev only. A local Superset 6.1 (geOrchestra fork, tag `6.1.0-georchestra-02`) in which
the sViewer chart plugin is compiled in as a native chart, plus a PostGIS database
with edge-case fixtures. Frontend changes in `../src` reload in seconds.

Real-data checks stay on the GeoBretagne beta instance (Superset 4.x, dynamic plugin).

## What it does to Superset

Two lines, kept in `superset-core.patch` — the same change an image integrator makes:

- `superset-frontend/package.json`: `"superset-plugin-chart-sviewer": "file:./plugins/plugin-chart-sviewer"`
- `MainPreset.ts`: `new SviewerChartPlugin().configure({ key: 'sviewer_map' })`

`superset-core-devfix.patch` (dev only, not for integrators): removes
`LayerConfigsControl/dragDropUtil.tsx`, dead code in tag `6.1.0-georchestra-02` that
imports two types `./types` no longer exports. Nothing imports the file, but the dev
server's type check reports it and webpack's error overlay then covers every page.

The plugin's `src/` and a minimal `plugin-package.json` are mounted into
`superset-frontend/plugins/plugin-chart-sviewer/` (a workspace of Superset's frontend).

In dev, `plugin-package.json` points the package entry at `src/entries/package.ts`, so
Superset compiles the TypeScript source and hot-reloads it. The published package points
at the compiled `esm/` instead; the `MainPreset` import line is the same in both cases.

## Start

```bash
./setup.sh                      # clone superset-core at the pinned tag + apply the patch
docker compose -p sviewer-s6 \
  -f superset-core/docker-compose-light.yml -f compose.sviewer.yml up -d
docker compose -p sviewer-s6 \
  -f superset-core/docker-compose-light.yml -f compose.sviewer.yml logs -f superset-node-light
```

The first start builds the images and runs `npm install` + the webpack dev server:
expect 20–40 min. Then open <http://localhost:9001>, log in as `admin` / `admin`.

Ports, all bound to 127.0.0.1: `9001` Superset (dev server), `55432` PostGIS.

## sViewer inside the chart

Set the chart's sViewer URL to `http://localhost/sviewer/` (this machine's nginx).
`superset_config_sviewer.py` adds it to Superset's CSP `frame-src`.

## Fixtures

Database `fixtures`, schema `sviewer` (loaded on first start of the PostGIS volume):

| Table | Edge case |
|---|---|
| `pts_colocated` | 5 sites × 4 rows on identical coordinates |
| `poly_nested` | 1 large zone over 6 small parcels (draw order) |
| `lines` | 10 linestrings |
| `cats_many` | 18 categories (> 12) |
| `nulls` | NULL and empty category / label / value |
| `outliers` | 48 ordinary values + 2 extremes |
| `big` | 5 000 points (> 2 000 row limit) |

Each table has `geom`, `geojson` (text, for "GeoJSON column" mode); point tables also
`lat` / `lon`.

Connect it in Superset (Settings → Database connections):
`postgresql://superset:superset@db-light:5432/fixtures`

Reload fixtures:

```bash
docker compose -p sviewer-s6 \
  -f superset-core/docker-compose-light.yml -f compose.sviewer.yml \
  exec db-light psql -U superset -d fixtures -f /sviewer-fixtures/fixtures.sql
```

## Compile-in check (V1)

Proves the **packed** plugin (the `npm pack` tarball, compiled `esm/` + types) builds into
Superset 6.1 as a native chart, exactly as an integrator would add it: tarball installed as a
dependency + the 2 `MainPreset.ts` lines from `superset-core.patch`.

```bash
dev/v1-compile-in.sh          # ~10 GB in dev/v1-work/ (gitignored); runs on the host, Node 22
dev/v1-compile-in.sh --clean  # remove dev/v1-work/
```

Runs Superset's `plugins:build`, `npm run type` and production `npm run build`, then checks
the plugin's code is in the built assets. Ends with `V1 OK` or `V1 FAILED: <step>`.
Independent of the dev stack above (separate git worktree). Re-run on each Superset version
we claim to support (change `TAG` in the script).

## Parity: dynamic bundle vs package

The dynamic bundle (`dist/`, Superset 4.x/5.x `DYNAMIC_PLUGINS`) and the package entry
(`esm/`, built into Superset 6.1+) must be the same plugin, so a chart reads the same before
and after the 5 → 6 switch. Compares the **built** outputs: chart key, metadata, control
panel, column choices, query and chart props on every fixture.

```bash
npm run test:parity           # builds both, then tests/parity/
```

Run before each release (both outputs come from one commit, one version number).

## Comparison with evo (L2)

Runs evo's plugin and ours on the same rows and compares what the map shows (features) and
what Superset queries. Evo's committed bundle is read from git (`evo/main`) into memory:
nothing from evo is copied into this tree.

```bash
git fetch evo                 # remote https://github.com/mgtlbn/sviewer-superset-plugin (read-only)
npm run test:evo              # rebuilds dist/, then tests/compare/
EVO_REF=<commit> npm run test:evo   # against another evo version
```

Not part of `npm test` (needs the `evo` remote). Each milestone keeps it green and adds the
golden cases of its migration rules.

## Migration rules (evo / 0.1 charts → sviewer_map)

Built with the plugin: a change that would make a saved chart open differently (renamed
setting, new value format, new default…) ships with its rule, in the same commit series.

- `migrate/rules/<id>.ts`: one pure, idempotent rule (format in `migrate/rules/types.ts`),
  appended to `migrate/rules/index.ts`.
- `migrate/ledger.ts`: what becomes of every evo and 0.1 setting (kept, rule, pending,
  dropped). Update it when a setting is ported.
- Tests: `tests/migrate/` (contract, before/after, coverage; in `npm test`) and
  `tests/compare/golden.test.ts` (migrated evo chart = evo chart; in `npm run test:evo`).

Not shipped in the package. The CLI that applies the rules over the Superset REST API comes
with M7.

## Stop / remove

```bash
docker compose -p sviewer-s6 -f superset-core/docker-compose-light.yml -f compose.sviewer.yml down      # keep data
docker compose -p sviewer-s6 -f superset-core/docker-compose-light.yml -f compose.sviewer.yml down -v   # drop data
```

Containers run as root and write into `superset-core/` (node_modules, the plugin mount
points). To delete `superset-core/` without sudo:

```bash
docker run --rm -v "$PWD":/w alpine rm -rf /w/superset-core
```
