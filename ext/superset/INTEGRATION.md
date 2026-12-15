# Build the sViewer map chart into a Superset 6.1+ image

For whoever builds a Superset image (e.g. geOrchestra's `superset-core`): the chart
is compiled from source by Superset's own frontend build. No prebuilt bundle, no
extra tooling.

Superset 4.x / 5.x use the dynamic plugin instead (`dist/`, README "Installation").

## Quick Setup: `integration.sh`

Steps 1 to 3 in one command. The script works from the folder that holds `sviewer/`,
which must also hold `superset-core/`:

```text
<work dir>/
├── sviewer/         # this repo, under that name
└── superset-core/   # Superset source, e.g. georchestra/superset-core at tag 6.1.0-georchestra-02
```

```bash
cd <work dir>
git clone --depth 1 --branch 6.1.0-georchestra-02 https://github.com/georchestra/superset-core.git
bash sviewer/ext/superset/integration.sh
```

- The image name is the `IMAGE=` value on the script's last line: put your registry
  there, **without a tag**. `Makefile-geor` tags it `:latest` and
  `:snapshot-<date>-<commit>`.
- Safe to run again: it replaces the plugin's `src/` and skips the registration when
  it is already there. It stops if `dev/superset-core.patch` does not apply (another
  Superset version): then do step 2 by hand and run it again.
- Needs bash, git, Node 22 and npm 10 (another Node version only prints an
  `EBADENGINE` warning); for the image, GNU make and Docker. On Windows, run it from
  WSL, with Docker Desktop's WSL integration on for that distro (Settings → Resources
  → WSL integration).

Then commit the Superset tree's changes (end of step 3) and do steps 4 and 5.
Steps 1 to 3 below are what the script does, by hand.

## 1. Copy two things

In the Superset source tree (e.g. `georchestra/superset-core` at tag
`6.1.0-georchestra-02`):

```bash
SV=/path/to/sviewer/ext/superset
P=superset-frontend/plugins/plugin-chart-sviewer

mkdir -p $P
cp -r $SV/src $P/src
cp $SV/superset-package.json $P/package.json
```

Copy **only** these. `ext/superset/package.json` and the jest, ESLint, babel,
webpack and TypeScript configs are this repo's own tooling: inside Superset's
npm workspace they clash with Superset's versions.

## 2. Register the chart (3 lines)

`superset-frontend/package.json`, in `dependencies`:

```json
"superset-plugin-chart-sviewer": "file:./plugins/plugin-chart-sviewer",
```

`superset-frontend/src/visualizations/presets/MainPreset.ts`:

```ts
import SviewerChartPlugin from 'superset-plugin-chart-sviewer';
// in the plugins list:
new SviewerChartPlugin().configure({ key: 'sviewer_map' }),
```

The key must be `sviewer_map`: saved charts use it. Same change as a patch, for
`6.1.0-georchestra-02`: `git apply $SV/dev/superset-core.patch`.

## 3. Lock file and image

```bash
cd superset-frontend && npm install && cd ..   # adds the plugin to package-lock.json
make -f Makefile-geor docker-build IMAGE=<registry>/superset   # geOrchestra recipe
```

`IMAGE` takes no tag: the recipe adds `:latest` and `:snapshot-<date>-<commit>`.

The image build runs `npm ci` from `package.json` and `package-lock.json`: commit
both, with `plugins/plugin-chart-sviewer/`.

## 4. Superset configuration

- `TALISMAN_CONFIG` → `content_security_policy` → `frame-src`: list the origin of
  the sViewer the charts show (e.g. `https://example.org`), or the iframe is blocked.
- Instance that used the dynamic plugin: delete its `sviewer_map` entry (Settings,
  Plugins), else the chart is registered twice and the last one loaded wins. Remove
  `DYNAMIC_PLUGINS` from `FEATURE_FLAGS` if nothing else uses it.
- sViewer serves `ext/superset/extension.js` (loaded by the chart's iframe with
  `?ext=superset`): deploy a sViewer at least as recent as the plugin.

## 5. Check

- "New chart" lists **sViewer Map** ("Carte sViewer") with its thumbnail.
- Existing `sviewer_map` charts open unchanged.

## Update

New plugin version: run the script again. By hand: replace `$P/src` and
`$P/package.json` (step 1), `npm install`, rebuild the image. A change to `extension.js` only ships with sViewer: no image
rebuild.
