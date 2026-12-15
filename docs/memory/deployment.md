# Build & deployment

Read before touching `vite.config.ts`, the workflows in `.github/workflows/`, `public/luts/`, or anything about how the site is built and published.

## GitHub Pages, base path derived — never hardcoded (2026-08-20)

**Decision.** `vite.config.ts` computes `base` from `GITHUB_REPOSITORY` in CI (`owner/repo` → `/repo/`), falling back to `atelier` locally, with a `BASE_PATH` env override for a custom domain. **Why**: the base was hardcoded to the name the project was authored under, the repository was renamed, and every asset 404'd on the deployed site — a blank page. It then drifted a second time in the opposite direction, so the derived value is the only version that survives a rename. **How to apply**: never write a literal base path; if the site must serve from `/`, set `BASE_PATH=/`. Note the fallback string is still a hardcoded repo name — it only matters outside CI.

## The site serves from a custom domain, so `deploy.yml` pins `BASE_PATH=/` (2026-08-31)

**Decision.** The Build step of `.github/workflows/deploy.yml` sets `BASE_PATH: /`. **Why**: a custom domain serves the site at the ROOT, while the derived base would be `/atelier/` — so every asset was requested at `/atelier/assets/…` and 404'd. Same failure mode as the rename above, opposite cause: the derivation is right, the deployment moved. **How to apply**: the custom domain itself lives in the repository's Pages settings, **not** in a `public/CNAME` file — that file is only needed for the legacy branch-based deploy, and this repo publishes through `upload-pages-artifact` + `deploy-pages`, which keeps the setting across deploys. If the site ever returns to a `github.io/<repo>/` URL, remove the override rather than hardcoding anything.

## Deploy is push-to-`main`; CI gates everything else (2026-08-20)

**Decision.** `deploy.yml` builds and publishes to GitHub Pages on every push to `main` (tests run there too, and the deploy concurrency group is not cancel-in-progress so a deploy always finishes). `ci.yml` runs typecheck + lint + test + build on every push and pull request, cancelling superseded runs per branch. **Why**: before `ci.yml` existed, only the deploy workflow ran, so type and lint errors could land unnoticed on `main` — and landing on `main` means publishing. **How to apply**: run the same four commands locally before declaring a task finished; a red one on `main` ships a broken site.

## Every tool is its own chunk, cut at the registry (2026-09-22)

**Decision.** `src/app/tools.tsx` declares each tool's component with `React.lazy(…)` over a table of loaders (`LOAD`) that is also each entry's `preload` — the switcher fetches a tool's chunk on hover and focus of its row, so the click lands on a tool already here —, `App.tsx` draws the wait in a `Suspense` inside the tool's `ErrorBoundary`, and `main.tsx` listens for Vite's `vite:preloadError` and reloads, at most once every thirty seconds. **Why**: the ten static imports put the whole suite in one script — **1 907 kB minified, 606 kB gzip** — that the home page and every instrument downloaded and parsed before painting anything. **Measured after** (entry chunk alone): **511 kB / 172 kB gzip**; Trips 459 kB, Develop 157 kB, the Studio 100 kB, each fetched only on its route, and the shared modules two tools both reach hoisted by Rollup into common chunks (`save-*.js`, `finals-*.js`, `use-overlay-stage-*.js`). The seam was already there: no tool imports another and nothing in the shell imports a tool except the registry — `shared/` never importing `tools/` is what made this a one-file change. **Rev. 2026-10-06**: the entry had grown back to 650 kB — two shell screens (Home, Sources) importing the three document stores statically, and the Library sidebar importing `project-types.ts` for one small record — and is **425 kB / 139 kB gzip** since `app/documents-read.ts` (the stores' readers, imported with `import()` by both screens) and `projects/media-ref.ts` (`SavedMediaRef` apart from the model, re-exported). **Rule**: the SHELL imports no document store and no document model statically; a record the shell needs lives in a module of its own; what the entry reaches is checked with the static-import walk in `testing.md`, «What the entry chunk reaches» — `architecture.md`, «The shell reads the stores through one dynamically imported module». **Rev. 2026-12-06 (pass D, D9)**: back up to **1 143 kB / 384 kB gzip** — `App.tsx` imported `HandoffScreen` statically, whose `handoff-targets.ts` reads the trip and roll MODELS (and through `trip-types.ts` Trips' opener planners `map-plan`/`drive-plan`, through `roll-types.ts` the develop record and the render's mask and repair): ~435 kB; the Library's *browse all* modal (`LibraryPicker` → the whole Winnow picker) ~125 kB; `oauth4webapi`, read at boot through `stockage/session.ts`, ~20 kB. Now `React.lazy` for the hand-off screen and the picker, the OAuth library `import()`ed on the first sign-in / refresh / sign-out (a failed chunk forgotten so the next ask retries): **562 kB / 185 kB gzip**; then, on his word (2026-12-07), the shell's reading screens lazy too (`SourcesScreen` with its Postiz row and client, `AgentsGuide`, `LegalNotice`, one `Suspense` for the three): **481 kB / 159 kB gzip**, each screen's chunk fetched on its route only (checked from `vite preview`: Home fetches none of the three). **Rule, restated**: a SCREEN or a MODAL the shell opens on a route or a click is `lazy`, never a static import; a library only a rare action needs is `import()`ed by that action.

**Two things the split forces, both handled.** (1) **A stale chunk after a deploy**: the site is republished on every push to `main` with hashed names, so a tab left open across a deploy asks for a chunk that no longer exists the first time it opens another tool. Vite's `vite:preloadError` is the hook and a reload the documented cure; it is guarded by a `sessionStorage` TIMESTAMP (a reload less than 30 s ago means the file is genuinely gone, so the boundary's panel shows instead of a loop — a boolean flag, the first version, recovered from only the first deploy a tab lived through). (2) **mp4box was in the entry chunk** (176 kB) through `AssetLibraryContext` → `video-metadata.ts`, whose `probeContainer` is only ever called for the ACTIVE clip of a tool: it now `await import('mp4box')` on first use, and the parser is a chunk shared by the tools that also import it statically for the export. A function documented as best-effort must stay so once it imports: the import and the read loop are both caught and resolve `{}` — the three callers have no `.catch`, and a read that threw used to leave the promise unsettled for ever.

**How to apply**: a new tool is still one registry entry — write it as `lazy(() => import(…))` like the others. A heavy dependency reached from the shell (anything `main.tsx` → `App.tsx` → `AssetSidebar` → … can see statically) belongs behind a dynamic import at the point of use, the way `maplibre-gl`, `libraw-wasm` and `@ffmpeg/ffmpeg` already are. To see what the entry chunk holds: `npx vite build --sourcemap`, then attribute the map's segments to sources (a 60-line script did it; no dependency was added for it). Smoke-tested from `vite preview` in headless Chromium: every route at 1280 and 390 px, no console error, no horizontal overflow, each route fetching only its own chunks.

## Node 26, pinned in `.nvmrc`, and `npm ci` (2026-08-20, rev. 2026-10-24)

**Fact.** Node is pinned in ONE place, `.nvmrc` (`26` since 2026-10-24, when the portfolio convention moved to 26 — C14 in `second-brain`; it was `24` before, and 20 reached end of life in April 2026): `ci.yml` and `deploy.yml` read it (`actions/setup-node@v5`, `node-version-file: .nvmrc`, `cache: npm`) and install with `npm ci`; `engines` in `package.json` states the floor, `>=22`, the lowest Node the scripts and the generators run on (`scripts/ts-imports.mjs` needs 22.18) — and what the agent container runs, so the gate is green on both. Dependabot's rules are their own entry, « Dependabot (C20) », below. `@types/node` is `^26` to match: the types follow the Node the build runs on, not the newest major, and move with `.nvmrc` in ONE pull request (C20's hand-made major; 2026-10-24: `.nvmrc` and `@types/node` 26.6.5 together, the lockfile changing only it and `undici-types`, the gate green under Node 26.12.1 / npm 11.20). No Docker image here, so no base tag moves; GitHub Pages serves the static `dist/` and runs no Node of its own. **How to apply**: `package-lock.json` must stay in sync with `package.json` or `npm ci` fails the build; commit the lockfile with any dependency change, and do not introduce a second lockfile (pnpm/yarn/bun) — the cache key and `npm ci` both assume this one. **Trap**: regenerate the lockfile with a real `npm install <pkg>` under npm 11, never `npm install --package-lock-only` — that wrote a lock missing optional dependencies (`@emnapi/wasi-threads`, `tslib`) and `npm ci` refused it. **Trap**: `tsconfig.app.json` is `lib: ES2020` on purpose and its program includes the `.test.ts` files; `@types/node` 22 happened to leak newer array typings (`Array.prototype.at`) into it, `@types/node` 24 and 26 do not, so tests use `.slice(-1)[0]`, not `.at(-1)`. Do not raise `lib` to make a test compile — the app's floor is a decision, not a test convenience.

## Actions on Node 24, runners named (2026-10-08)

**Decision.** Every workflow uses action majors that run on Node 24 (`checkout@v5`, `setup-node@v5`, `upload-artifact@v7`, `configure-pages@v6`, `upload-pages-artifact@v5`, `deploy-pages@v5`, `github-script@v8`) and `runs-on: ubuntu-24.04`, never `ubuntu-latest`. **Why**: the Node 20 majors raise a deprecation warning on every run, and `ubuntu-latest` moves to Ubuntu 26 from 2026-10-19 — a named image makes that move a one-line bump someone chose. **How to apply**: when the runner log ends with "The following actions target Node.js 20", that warning names the exact actions to bump. The action runtime is unrelated to `node-version`, which is the Node the build runs on. Pages' artifact action skips dotfiles since v4, and `dist/` has none.

## Built-in LUTs are discovered at build time, not listed (2026-08-20)

**Decision.** A small Vite plugin in `vite.config.ts` scans `public/luts/` recursively at build/dev time and exposes the result as the `virtual:luts` module; folder names become picker groups, filenames become labels (first letter capitalised only, so deliberate casing like `Rec709`/`DLog` survives), hidden files and macOS sidecars are skipped. The dev server re-scans and full-reloads when a `.cube` is added or removed. **Why**: static hosting cannot list a directory at runtime, and a hand-maintained manifest goes stale the moment someone drops a file in. **How to apply**: adding a look = dropping a `.cube` into a sub-folder of `public/luts/`. No code edit. The starter looks under `classic/` are generated by `node scripts/gen-luts.mjs` (affine looks are exact at grid size 2 because trilinear interpolation reproduces any affine transform exactly; the contrast S-curve needs a larger grid).

## The city index is generated and COMMITTED, like the LUTs (2026-09-20, rev. 2026-09-29)

**Decision.** `public/geo/cities.json` (135 233 places and their 3 865 regions, 6.5 MB, 2.6 MB over the wire) is built by `node scripts/gen-gazetteer.mjs` and committed, the same shape as `gen-luts.mjs` and `gen-icons.mjs`: a generator in `scripts/`, its output in `public/`, both in the repo. It is what names a deduced Road Trip leg offline (`roadtrip.md`, «The itinerary is DEDUCED from one position per day»), fetched through `import.meta.env.BASE_URL` and **only when a leg needs naming** — never at boot. Sizes for scale: `public/models` is 17 MB and `public/luts` 37 MB.

**Regenerating it needs no dependency and no GeoNames access.** With paths it reads a `cities1000.txt` dump and an `admin1CodesASCII.txt`; with none it fetches two pinned npm packages instead — `cities-with-1000`, which ships the dump verbatim, and `cities.json`, whose `admin1.json` is the same region table as JSON — and unpacks each with a small tar reader in the script. **Regions are interned**: one `[key, name]` table, each city an index into it, so «Western Australia» is written once and not 448 times. The key is `<country>.<admin1>`, never the code alone and never a name — GeoNames numbers Australia's states `01`…`08`, and the file holds two Perths, in Western Australia and in Tasmania. 202 keys have no name in GeoNames' table; they still group, they just offer no word. Nothing is installed and `package.json` is untouched. That second path exists because **`download.geonames.org` is refused by the agent container's network policy** (403 at the CONNECT) while npm is allow-listed. **GeoNames is CC BY 4.0**: the attribution is written into the generated file and must not be stripped.

## The world's land outline is generated and COMMITTED, like the city index (2026-09-29)

**Decision.** `public/geo/land.json` (Natural Earth 1:50m land, 1 419 polygons, 60 635 points, **459 kB, 174 kB gzipped**) is built by `node scripts/gen-coastline.mjs` and committed — the fifth generator of the `gen-gazetteer.mjs` shape. It is the offline basemap of the Trips overview's map view (his call, 2026-09-29: *«with the coastline»*), fetched through `BASE_URL` by `shared/map/load-land.ts` only when that view opens. **Why a format of our own and not GeoJSON**: the same data as GeoJSON with three decimals is 1 043 kB; integers of 1/1000° with each ring's points after the first as DELTAS is 459 kB, and the decoder is twenty lines (`shared/map/land.ts`, tested against the shipped file). **Traps the script carries**: Natural Earth is SPHERICAL, so a ring crossing the antimeridian jumps 360° between two points and draws a band across the world when flattened — rings are UNWRAPPED (each longitude taken the short way from the last), a ring that winds round a pole (Antarctica) is closed THROUGH the pole, and every ring is shifted back onto the world the camera opens on, because Eurasia's ring starts in Chukotka and unwrapped to −377…−170, a whole copy west, where MapLibre draws it only when that copy is on screen. Source is `world-atlas@2.0.2` from the npm registry (npm is reachable from the agent container), TopoJSON decoded by hand; Natural Earth is public domain and the credit rides in the file anyway.

## The look picker's tiles are generated and COMMITTED, not baked at build (2026-09-20)

**Decision.** `scripts/gen-lut-thumbs.mjs` bakes every built-in look and every film stock onto the two references in `public/reference/` and writes `public/lut-thumbs/` (one WebP tile per look + `index.json`, **~140 KB**), committed. It is run BY HAND after adding or removing a `.cube` under `public/luts/` or changing a stock's numbers — the fourth generator of exactly this shape, beside `gen-luts.mjs`, `gen-icons.mjs` and `gen-gazetteer.mjs`.

**Why not the Vite plugin the plan proposed** (`docs/lut-packs.md` §7 floated "a plugin, like `virtual:luts`"). Baking needs a JPEG **decoder** for the references and an image **encoder** for the tiles — `sharp`, a native module — and `gen-icons.mjs` already carries this repo's ruling on that: installed with `npm i --no-save`, deliberately not a project dependency, because *"CI would pay for a native install on every job"*. A plugin would also make every `vite build` **and every `npm run dev`** decode two JPEGs and bake ~34 lattices; `virtual:luts` is a cheap directory scan, this is real CPU. And the input changes about as often as the icons do. **Measured, walking all six rail families**: 28 `.cube` requests (37 MB) before, **0** after.

**How to apply.** Forgetting to re-run it is not a breakage: a look with no tile bakes live in the gallery exactly as it used to, and a missing `index.json` puts the whole picker back on the old path — verified by serving it a 404. Do re-run it in the same commit as the `.cube` you added, and **commit `public/lut-thumbs/`**. Note `lut-packs.md` §3 rule 3 ("nothing in `public/` or git") is about PURCHASED pack lattices and does not reach these: a built-in's cube is already committed and already shipped.

**A generator can import the app's own TypeScript** (`scripts/ts-imports.mjs`). Node strips types by itself since 22.18, so a `.ts` file loads; what it will not do is resolve the extensionless specifiers TypeScript is written with (`./interpolate`), which that helper adds in ~20 lines and no dependency. **Why it matters**: the tiles must come out of `bakeLutPreview`/`parseCube`/`filmCubeFor` themselves, not a second copy of the arithmetic in a script, or a tile stops meaning what it shows. Only DOM-free modules load — the same line `vitest.config.ts` draws — which is a feature. It needs **Node ≥ 22.18** and says so by name rather than failing on a syntax error; CI never runs it, so the version floor costs nothing there.

## The dev server WRITES two files: the house styles (2026-09-15)

**Decision.** `houseStylePlugin` in `vite.config.ts` (`apply: 'serve'`) answers `POST`/`DELETE /__atelier/house-style/<trip|project>` by writing/removing a FIXED file per key of its `HOUSE_STYLES` table (`src/shared/roadtrip/house-style.json`, `src/shared/projects/house-style.json`) — the request names a key, never a path; an unknown key is a 404 — and refuses a foreign `Origin` (403; a cross-origin JSON POST is preflighted and the preflight gets a 405), a non-JSON body and a body whose `kind` is not that target's. A third house style is one table row plus its module. The route sits outside `base` because a middleware added directly in `configureServer` runs before Vite's own. The UI is gated by `import.meta.env.DEV` on BOTH the section list and the render, so `vite build` folds it away — **verified by grepping `dist/` for `__atelier`**; redo that grep after touching the panel. **Why**: a browser cannot write into the repo, and the deployed site is static. **How to apply**: the file is read through `import.meta.glob` (`house-style-bundle.ts`) so its absence is a valid state, not a failing import.

**Trap — a self-accepting module that must stay live across several HMR updates.** Copying the new value into the old instance from the `accept(cb)` callback works ONCE: Vite clears the old instance's callbacks when the new one registers, so the second update lands in an instance nobody imports and the app keeps the stale value (seen: a reset after a save left the old style in memory). Keep the value in a holder stored in `import.meta.hot.data` and let every instance write into it — `shared/lib/held-across-updates.ts` does exactly that. The literal `import.meta.hot.accept()` must stay in the loader itself: Vite finds a self-accepting module by reading that call in its source, so hiding it in a helper would turn every save into a full reload.

## The build EMITS the agent bridge as one file (2026-10-10)

`agentBridgePlugin` (`vite.config.ts`) writes `dist/atelier-mcp.mjs` from `scripts/atelier-mcp.mjs` at every build — and `dist/atelier.mcpb`, the same file zipped with its manifest for Claude Desktop — and serves both in dev — generated, never committed, unlike the gazetteer or the LUT tiles, because it must speak the protocol of the build beside it — `agent-commands.md`.

## ffmpeg.wasm and the dev server (2026-08-20)

**Fact.** `optimizeDeps.exclude` lists `@ffmpeg/ffmpeg` so dev pre-bundling cannot rewrite its module-worker URL, and `worker.format: 'es'` makes the dev and production worker formats match. **How to apply**: leave both in place when touching the Vite config; removing either breaks the transcode path in exactly one of the two modes, which is the hardest kind of bug to notice.

## Build type-checks (2026-08-20)

**Fact.** `npm run build` is `tsc -b && vite build`, and `tsconfig.app.json` enables `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedSideEffectImports`. **How to apply**: an unused import or parameter is a **build** failure, not a lint warning. ESLint (`eslint.config.js`, flat config, `typescript-eslint` recommended) ignores `dist`.

## Unattended agent runs live in Actions, not in a scheduler (2026-09-19)

**Decision.** `.github/workflows/memory-audit.yml` runs the weekly memory-vs-code
audit from GitHub Actions. **Why**: the alternative — a scheduled Claude session
fired from outside — was built, measured and abandoned. A fired session cannot
reach `api.github.com` for this owner's repositories at all: `curl`, `gh api` and
a `gh` CLI it installed itself are refused identically, so it is a proxy-level
block on repository access, not a missing client, and no `add_repo` tool exists
inside such a session to lift it. A workflow has the runner's own
`GITHUB_TOKEN` and the problem disappears. **How to apply**: anything unattended
that must read or write this repository belongs in a workflow here; the portfolio
-wide record of that finding, and the six routine prompts it produced, are in
`second-brain`'s `CLAUDE-OPS.md` and `claude-ops/routines/`.

**Fact — the agent reads this repository's memory like a local session does.**
`actions/checkout` puts the tree on the runner and `claude-code-action` runs the
Claude Code CLI inside it, so `CLAUDE.md`, its `@MEMORY.md` import and
`docs/memory/` all apply. Without the checkout step it has nothing to audit.

**Fact — one secret, `CLAUDE_CODE_OAUTH_TOKEN`, generated by `claude setup-token`.**
It bills the maintainer's Claude subscription rather than API usage, which also
means a workflow run spends the SAME weekly quota as an interactive session:
moving work into Actions buys access, never capacity. No GitHub token is created
for it — the action authenticates as the Claude GitHub App when `github_token`
is left unset, and that is also what makes CI run on commits it pushes (a push
made with the default `GITHUB_TOKEN` triggers no workflow).

**Trap — a scheduled workflow only fires from the default branch**, so this file
does nothing until it is merged, and `workflow_dispatch` only appears in the UI
once it is there. Test it from the Actions tab after the merge, never before.

**Trap — in automation mode the agent starts with no tools.** A `prompt` input
without `--allowedTools` in `claude_args` yields an agent that can neither read
a file nor call `gh`. Grant exactly what the prompt needs, with argument
patterns rather than a bare `Bash`, and keep `--max-turns` and
`timeout-minutes` set: the expensive failure here is a runaway agent spending
subscription quota, not the Actions minutes (this repository is public, so its
minutes are free).

**Trap — `--allowedTools` is a bad fence for a shell, and it silently eats the
deliverable (2026-09-19).** The first audit run reported
`"subtype": "success", "is_error": false` with `permission_denials_count: 7`
and opened no issue at all: a long issue body reaches for a heredoc, and
`$(cat <<'EOF' …)` is command substitution, which a `Bash(gh issue create:*)`
prefix pattern refuses. **How to apply**: the `permissions:` block is the real
boundary — a bare `Bash` under `contents: read` + `issues: write` can do
nothing else — so grant tools broadly there and narrow the TOKEN instead. And
never let a report depend on one tool call: write it to a file, upload it with
`actions/upload-artifact` under `if: always()`, and pass it to `gh` with
`--body-file`.

**Trap — `--max-turns` fails the job even on success.** That run ended at 42
turns against a cap of 40 and the action raised
`Claude reported a successful result after 42 turns`, turning a finished audit
into a red job. Auditing this repository's memory is ~40 turns of reading, so
the cap is 100 and `timeout-minutes` is the real stop.

**Measured — one audit run costs about $3.79 of model usage** (3m07s of Claude,
Sonnet, ~42 turns; a Haiku side model appears in `modelUsage` and is normal).
On a subscription that is quota, not an invoice, but it is the figure to
multiply before putting this workflow on every repository.

## Versions and releases ride the same deploy (2026-10-17)

**Decision**: Atelier carries one SemVer version in the root `package.json`
(1.0.0 « Sepia », 1.1.0 « Tyrian » and 1.2.0 « Ultramarine » on 2026-10-21), `CHANGELOG.md` as the source, and `.github/release.mjs` +
`.github/workflows/release.yml` (identical across the portfolio, C13 in
`second-brain`) tag and publish each section on `main`. The deploy itself is
unchanged. **Why**: the owner made SemVer mandatory on every repo that ships,
and his site will show each project's version and changelog. **How to apply**:
the home footer reads the version through `src/app/version.ts`, a named JSON
import so the bundle carries only the string; the agent bridge keeps its own
v1, v2… apart. 0.1.0–0.12.0 are backfilled sections (`<!-- commit: sha -->`):
GitHub refuses the workflow's own token a tag on a commit whose workflows differ
from `main`'s, so `release.yml` skips them with a warning and `second-brain`'s
"Backfill releases" workflow publishes them with the owner's token. **Trap**: a
tag or release made with `GITHUB_TOKEN` triggers no other workflow, so a deploy
that should follow a release must run inside `release.yml`'s publish job.
**Trap (2026-11-29, the 1.13.0 release)**: `node .github/release.mjs check`
reads the TAGS and the history, and a cloud session's clone is shallow and
tagless. Without history it fails on the backfilled 0.1.0/0.2.0 ("names a
commit not in history"); without tags it calls 1.0.0, 1.1.0, 1.2.0… "no tag
yet: name its commit to backfill it" — a release already published, not a
CHANGELOG fault. Run `git fetch --depth=1500 --tags origin` before the check;
it then answers "agree on x.y.z", which is the only result to report.

2026-10-24 (rev. 2026-10-25) — **The shared workflows** (`.github/workflows/registry.yml`,
`release.yml`, `.github/release.mjs`) are copied byte for byte from
`second-brain/system/meta/common-project-spec/shared/`, never from another repo;
their `check` jobs, and since 2026-10-25 (option C) the writing `send` and
`publish` jobs too, run on `vars.CI_RUNNER || 'ubuntu-24.04'`, which only the
private repos set; this repo is public, so every job stays hosted.

## The portfolio standard applied (2026-10-19)

**Decision.** `COMMON-PROJECT-SPEC.md` in `second-brain` (C14–C19, validated by the maintainer on 2026-10-19) is the source of the rules in force here beside this repo's own, each pasted into `CLAUDE.md` rather than enforced by being written there: Node pinned by `.nvmrc` with `engines` as the floor (C14, the entry above; no Docker image here, so no base tag to pin), Dependabot (C15), the linter in the PR gate (C14 — ESLint stays: Biome is for a project that has none), the canonical `/memorize` (`.claude/commands/memorize.md`, byte for byte `metube-extension`'s with `docs/memory/`: a cloud session pushes its branch and opens or updates its pull request, a local one never pushes — the old text said "Do not push" to every session), `AGENTS.md` as a symlink to `CLAUDE.md` (K1), the commit trailer being whatever the harness asks for and never a spelling of the repo's own (K2), and `CLAUDE.md` stating the repository is PUBLIC, which is what binds a Registry block to `Project:`, ticked boxes and one `Log:` line. **Left out, on purpose** (C16, C17 and E4–E6 of the catalog): a content security policy — a `<meta>` policy cannot be report-only, and the app loads wasm, module workers, blob URLs and opt-in tiles, so a policy written blind would break a tool silently and GitHub Pages sends no header to report to; a French dictionary (N4 — every string is in the TSX and the suite is English-only, which `CLAUDE.md` now has to say if it stays so); an e2e/axe suite and a coverage gate (recommended, not required). **C18 (2026-10-20)**: `CLAUDE.md`'s Context states where a person's data lives and how it comes back — the browser's stores, their own exports (`.roadtrip.json`, `.atelier.json`, `.roll.json`, the gallery's backup) and a Winnow of theirs — so no dump is scheduled for a site that holds nothing; the detail stays `local-first.md`'s persistence entry. **How to apply**: a new rule of the spec lands here as an entry naming the contract it serves, and in `CLAUDE.md` only when a session must obey it without being told.

## Dependabot (C20)

**Decision (2026-10-21, C20 of `COMMON-PROJECT-SPEC.md`, after red Dependabot PRs piled up across the portfolio).** `.github/dependabot.yml` is the portfolio's shape: npm at `/`, uv at `/training`, github-actions; MONTHLY, a 7-day cooldown (30 for a major; security updates skip both), one `minor-and-patch` PR for every other minor and patch, dev and prod together, at most three open majors; no auto-merge. **Revised 2026-11-05**: a `tooling` group (minor and patch only, after the family groups and before `minor-and-patch`) takes the tools that ARE the gate — here `typescript`, `eslint`, `@eslint/*`, `typescript-eslint` — into a PR of their own, because a linter's or type checker's minor adds rules and reformats files with nothing that ships touched (Biome 2.6 turned four repos of the portfolio red on 2026-11-01 and held their whole month back); keep its patterns to packages this repo has. Families that move a major together, listed first: `react` (+ `react-dom` and both types), `vite` (`vite`, `@vitejs/*`, `vitest`, `@vitest/*` — vitest pins its Vite and plugin-react names Vite's major as a peer, so #381/#382/#384 each failed `npm ci` alone), `eslint`, `tailwind`. **Held majors and when to lift them**: `@types/node` follows `.nvmrc`; React 19 (a code migration nobody decided — lift by hand with the code); `maplibre-gl` 6 (SEC-09, his call); the `vite` family — MEASURED with vite 8 + plugin-react 6 + vitest 5 together: Vite 8 ships no `esbuild` (`bundleBridge` in `vite.config.ts` imports it) and stops leaking Node's types into `tsconfig.app.json`, whose specs import `node:fs` — lift with the PR that fixes both; `typescript` `>=6.1.0` (typescript-eslint 8's peer is `<6.1.0` — lift when it accepts TS 7); `@eslint/js` 10 (its recommended set adds rules, `no-useless-assignment` among them, that 37 lines break — lift with the PR that fixes them; `eslint` itself is already 10). **How to apply**: a red Dependabot PR is never left open nor merged red: fix the repo in its own PR, or add an `ignore` with its reason here and in the file, then close it; never push to Dependabot's branch. Lifting an ignore is a deliberate PR that does the migration.

## Moved from the MEMORY.md index (2026-10-22)

The index outgrew its ~200-line budget, so its long entries were moved here verbatim on 2026-10-22; the index keeps a one-line pointer to this section. Fold an entry into the matching section above when you next touch it.

### Decisions (were "Decisions at a glance")

- The GitHub Pages base path is derived from `GITHUB_REPOSITORY`, never hardcoded — `deployment.md`.
- Every tool is its OWN CHUNK, cut at the registry with `React.lazy` (2026-09-22): the entry script went from 1.9 MB to 511 kB — and to 425 kB on 2026-10-06, once the SHELL stopped importing the document stores and the project model statically (`app/documents-read.ts` behind `import()`, `projects/media-ref.ts` — `architecture.md`, `deployment.md`) —, a stale chunk after a deploy reloads once through `vite:preloadError`, and a heavy dependency the shell can see statically (mp4box was) goes behind a dynamic import at its point of use — `deployment.md`.
- Built-in LUTs are discovered by a Vite virtual module scanning `public/luts/` — no manual list — `deployment.md`. Their PICKER TILES, by contrast, are baked by a script run by hand and committed (`scripts/gen-lut-thumbs.mjs` → `public/lut-thumbs/`), like the icons and the gazetteer, so the gallery opens without fetching a single `.cube` — `deployment.md`, `media-pipeline.md`.
- **Dependabot is C20** (2026-10-21): monthly, cooled down, one `minor-and-patch` PR and one `tooling` PR for the gate's own tools (2026-11-05), families moving a major together (react, vite+vitest, eslint, tailwind), and every held major (`@types/node`, React 19, maplibre 6, Vite 8, TypeScript ≥ 6.1, `@eslint/js` 10) an `ignore` with the condition that lifts it; a red Dependabot PR is fixed or held, never left open — `deployment.md`, « Dependabot (C20) ».
- **Versions** (C13 in `second-brain`, 2026-10-17): one SemVer version in `package.json`, `CHANGELOG.md` in English as source, tags and GitHub Releases made by `release.yml` on `main`, a release is its own PR on the maintainer's word; 1.0.0 "Sepia" with twelve turning points backfilled as 0.1.0–0.12.0; codenames are pigments, alphabetical, and after 1.6.0 Zaffre the alphabet starts again at A with pigments never used (his call, 2026-10-24) — a codename is never reused; the home page's footer shows the version; the agent bridge keeps its own v1, v2… — CLAUDE.md rule 4, `deployment.md`.
- **The portfolio standard, `COMMON-PROJECT-SPEC.md` in second-brain, adopted 2026-10-19** (C14–C19): Node pinned by `.nvmrc` (24, then 26 since 2026-10-24) with `engines` as the floor (22), Dependabot, ESLint kept in the PR gate, the canonical `/memorize` (a cloud session pushes its branch), `AGENTS.md` a symlink, the commit trailer being the harness's own, the repository stated PUBLIC — `deployment.md`, « The portfolio standard applied », which also names what was left out on purpose (a CSP, a French dictionary, axe and a coverage gate); the public page's canonical address, social card, `robots.txt`, sitemap, `llms.txt` (2026-10-22) and the legal notice at `#/legal` with its measurement switch, a test holding the notice to every third-party host the code may request — `public-page.md`. The suite is English-only (N4's exception, stated in `CLAUDE.md`).
- A session that changes code reports this project's state to its fiche, project `atelier` in the private `second-brain` repo — the register is that repo, never Claude's memory nor `git log`. No session touches `second-brain` (since 2026-10-02): the session writes a Registry block — hidden in an HTML comment in its PR description (cloud), after a `Registry:` line in its commit body (local), and in a public repo nothing but the `Project:` line, ticked boxes and a `Log:` line, checked on the PR by `registry.yml`'s `check` job —, and `.github/workflows/registry.yml` sends it on every push to `main` to `second-brain`, which applies it mechanically and regenerates `PROJECTS.md`. **2026-10-04: everything a machine parses is English** (the block's `Project:` / `Last point:` / `Log:` labels, the workflow and its jobs, the register's paths), what a person reads stays French; a fiche is found by its slug because the register files it by group and domain (`create/apps/…`), which may move. The write token for `second-brain` lives in an environment still named `registre` that only `main` can read — renaming it needs `bin/registry-setup.sh` on the maintainer's machine. The workflow file is identical across the portfolio; C10 in `second-brain`'s `COMMON-PROJECT-SPEC.md` is the source. — CLAUDE.md rule 3.

### Open items (were the index's "Open items")

- 2026-10-17 — **The backfilled releases 0.1.0–0.12.0 wait on `second-brain`'s "Backfill releases" workflow** (a tag on a commit older than `release.yml` needs the maintainer's token), run once for every repo when all are versioned.
- 2026-08-20 — `scripts/gen-luts.mjs` tells the reader to add an entry to `src/lut/builtin-luts.ts` after regenerating. That path does not exist (it is `src/shared/lut/builtin-luts.ts` since phase 0) and the manual list it describes is gone — `builtin-luts.ts` now just reads the `virtual:luts` manifest. The comment is stale in both halves.

**Merging two pull requests cut one from the other** (2026-12-15, #504 and #505). The second was cut from an EARLIER head of the first, so after the first merges its branch conflicts with `main`. **How to apply**: before merging anything, merge both heads onto `main` in a scratch branch with `git -c rerere.enabled=true merge` (command-line config: `.git/config` stays untouched), resolve, run the gates there (`check-render` and any gate the second PR adds need the dev server up); then merge the first PR, merge `origin/main` into the second's branch with the same flag (the resolutions replay), check its tree equals the tested one (`git rev-parse HEAD^{tree}`), push, wait for its CI, merge it. Merge commits, as `main`'s history uses.

