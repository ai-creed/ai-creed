# ai-creed portfolio and engineering journal Implementation Plan

**Goal:** Deliver a locally verified founder portfolio with two working examples and a journal that stays hidden until publication.

**Architecture:** A build-time Astro collection validates all writing and exposes one ordered public set to the homepage and static article routes. A shared layout fills Base’s slots, native HTML handles session selection and disclosures, and one local player enhances bilingual film cards. Only article pages add section tracking and figure zoom.

**Tech Stack:** Astro 6, MDX, TypeScript, YAML, Temporal, Sharp, local Geist, FFmpeg for asset preparation, Node 22, pnpm 10.33.0, Playwright, axe and Lighthouse CI.

**Spec:** `docs/superpowers/specs/2026-12-20-ai-creed-portfolio-design.md` at `cd80db2`. Read both documents. L numbers below refer to that revision.

## Global Constraints

- SDD, local review only. This plan is the proposed split. Hand it back before implementation and wait for the execution phase. No push, deployment, workflow dispatch, tag, release, publication or changes in other checkouts.
- Read AGENTS.md and .github/workflows/deploy.yml again at execution. Use ai-cortex file discovery and scoped recall before unfamiliar edits, fetch applied memories, record corrections. Keep generated docs canonical under ~/.ai-pref-nsync/local-docs/ai-creed/ and mirror in the repo.
- Start each change with a failing test. Reuse helpers after drafting, keep temporary data under one short root per run and remove it on teardown. Verify as a visitor on built pages. Use Playwright’s headless shell, never macOS Chrome.
- Keep the project MDX, schema rules, status, installs, feature order, flagship checks and download ownership intact. Use the approved portfolio copy verbatim, terse and emoji-free. No catalog, new tracking, feedback service, authentication, CMS or archive.
- Keep private inputs out of output. Never edit, import or publish the parked post. Read local sources only. No substitute media. Public footage use requires separate approval.
- Static build, declared dependencies only. Node 22 (Astro requires ≥22.12.0), pnpm@10.33.0. Retain media, downloads, accessibility and performance limits. Only /piirax-player.js on home, included in 262,144 gzip bytes.
- Use repo formatting, comments only for non-obvious reasons, and conventional local commits with no Co-Authored-By. Report edge cases with evidence. Reproduce any other guard conflict and escalate the smallest change without relaxing the spec.

## Review Focus

- A private file reuses a public slug. Fail before Astro can overwrite either entry.
- A published MDX file becomes private in a warm build. Drop its route and assets even when no posts remain.
- Two players occur in one article. A language change or pending play promise must not affect the other player.
- A heading repeats the text of a page landmark. Keep both targets independently addressable.
- A reply title contains a literal plus sign, percent and CRLF. Preserve punctuation and prevent a second mail header.

## Coverage

<!-- prettier-ignore -->
| Requirement | Task | Test | Rejects |
| --- | --- | --- | --- |
| L7–16 local portfolio and working examples | 10 | `evidence` | product-only page |
| L20 no catalog, redesign, hosting or live agents | 10 | `evidence` | project tiles or live calls |
| L21–22 no new services, tracking, CMS or archive | 10 | `evidence` | analytics or comments widget |
| L23–25 private inputs and local scope | 10 | `evidence` | article in production or push |
| L31–36 inspect local preview and article | 10 | `evidence` | prototype shipped or hash routing |
| L154–156 self-contained build | 10 | `evidence` | absolute dependency on another checkout |
| L314–316 AC 1–10 handback, no deployment | 10 | `evidence` | missing player review or upload |
| L320–324 escalate new guard conflict | 10 | `evidence` | lowering threshold |
| L38–41 AC1 static Base shell limited to home and writing | 3 | `shell` | global restyle |
| L44 skip and single main | 3 | `shell` | two main elements |
| L49 AC1 home title and description | 3 | `shell` | old marketing metadata |
| L40,51 shared 1200×630 social art and source | 3 | `shell` | stale PNG |
| L57–59 mark and wordmark link home | 3 | `shell` | brand links to app |
| L57–59 Work, Writing, About targets | 3 | `shell` | bare article fragments |
| L58–59 Say hello visibility and recipient | 3 | `shell` | no desktop action |
| L60–62 exact introduction order | 3 | `shell` | abbreviated intro |
| L62–63 AC1 both hero jumps | 3 | `shell` | only Work lands |
| L63–64 portrait design and both crops | 3 | `shell` | clipped face on phone |
| L64,72 About identity and thumbnail | 3 | `shell` | different avatar |
| L72–75,104–111 exact story, game once | 3 | `shell` | reference in footer |
| L75,136–137 GitHub and founder links | 3 | `shell` | company reply address |
| L76–77 footer organization, country and year | 3 | `shell` | stale year |
| L76–77 footer address and page top | 3 | `shell` | article jumps home |
| L211–213 graphite, red, type and rule colors | 10 | `layout` | coral hover or dark links |
| L214–216 Geist, mono, 1220px wrapper | 10 | `layout` | legacy Fraunces |
| L41–44 AC9 flagship validation | 3 | `legacy` | invalid rank builds |
| L46–47 AC9 both products links | 3 | `legacy` | alias lands at hero |
| L280–283 bio and 404 | 3 | `legacy` | missing non-project route |
| L280–283 seven details, status, links and installs | 3 | `legacy` | one altered install |
| L281 old redirect | 3 | `legacy` | goes to homepage |
| L65–67 AC2 aligned product headings | 4 | `work` | second heading lower |
| L65–67 both disclosures aligned and independent | 4 | `work` | accordion closes peer |
| L81–85 Phingoo copy and destination | 4 | `work` | download CTA |
| L86–90,95–102 both stories verbatim | 4 | `work` | wrong film origin |
| L91–92,134–135 tools immediately below pair | 4 | `work` | one wrong repo or pitch |
| L81–85,118–123 AC3 four rows, three projects, agents, statuses | 4 | `sessions` | missing second piirax |
| L115–116 first selected and status text | 4 | `sessions` | color-only state |
| L258–260 every path, message and checked state | 4 | `sessions` | stale detail or two checked |
| L115–116 keyboard retains focus | 4 | `sessions` | focus moved to message |
| L260 script-free local data | 4 | `sessions` | live connection or JS dependency |
| L141–142 optimized portrait and existing mark | 2 | `assets` | GitHub photo or new logo |
| L144–147 both episode 118 originals | 2 | `assets` | same film twice |
| L148–149 both VTT tracks, timing and subtitle inspection | 2 | `assets` | drift or duplicate overlay |
| L154–156 missing source handling | 2 | `assets` | placeholder or CI reads local originals |
| L86–88,125–126 EN initial title and lang | 5 | `player` | VI on fresh visit |
| L125–127 VI title and persistence | 5 | `player` | resets on close |
| L127,261 AC4 Watch starts in one action | 5 | `player` | two clicks |
| L127,261 poster starts in one action | 5 | `player` | poster inert |
| L128,262–263 switch stops old and starts at zero | 5 | `player` | audio overlap or inherited time |
| L127,263 Close pauses, restores focus and scroll | 5 | `player` | audio continues |
| L127,263 Escape does the same | 5 | `player` | lost opener |
| L127–128 same clip resumes | 5 | `player` | starts over |
| L128 completed replay | 5 | `player` | remains ended |
| L129 blocked playback controls | 5 | `player` | blank dialog |
| L149–151 localized default captions | 5 | `player` | wrong track active |
| L150–151 controls, poster, playsinline, preload none | 5 | `player` | autoplay |
| L224,265 both native links without scripts | 5 | `player` | only EN usable |
| L225,265 no early payload or external embeds | 5 | `player` | hidden video fetch |
| L130 same article behavior | 9 | `figures` | article-only dead button |
| L199 native fullscreen | 5 | `player` | custom overlay only |
| L222–223 AC10 one exact player, limited scope | 6 | `budget` | site-wide bundle |
| L227–228 absent tag | 6 | `budget` | zero scripts accepted |
| L227–229 missing file | 6 | `budget` | dangling src |
| L228 duplicate | 6 | `budget` | two allowed tags |
| L228 inline | 6 | `budget` | inline body accepted |
| L228 alternate local | 6 | `budget` | suffix match |
| L228–229 external script and resource gate | 6 | `budget` | remote URL accepted |
| L228–229 handlers and additional loads | 6 | `budget` | onclick bypass |
| L229,285 exact gzip accounting | 6 | `budget` | double count or omission |
| L299–301 player alone tips over limit | 6 | `budget` | budget exemption |
| L160–163 stable unique slug grammar | 1 | `policy` | slug from title |
| L163,170 duplicates across all states | 1 | `policy` | last file wins |
| L163,167 private default and incomplete draft | 1 | `policy` | requires private title |
| L164–165 published title required even scheduled | 1 | `policy` | blank title |
| L164–165 published excerpt required even scheduled | 1 | `policy` | whitespace excerpt |
| L164–165 valid ISO timestamp with zone | 1 | `policy` | local or impossible date |
| L167–169 single captured instant and inclusive boundary | 1 | `policy` | per-route time or strict less-than |
| L169 equivalent offsets and descending time | 1 | `policy` | lexical order |
| L170 slug tie break | 1 | `policy` | filesystem order |
| L170–171 named diagnostics | 1 | `policy` | generic build failure |
| L160 separate Markdown and MDX | 1 | `collection` | MDX only |
| L169 first eligible rebuild | 1 | `collection` | stale cached visibility |
| L171–172 private media outside public | 1 | `collection` | draft asset bundled |
| L167–172 AC5 same routes, canonical and sitemap | 7 | `publication` | orphan sitemap entry |
| L171–172,269–270 private and future leaks on every surface | 7 | `publication` | secret in JS or metadata |
| L174 empty build | 7 | `publication` | empty Writing heading |
| L174 private-only build | 7 | `publication` | dangling nav |
| L174 future-only build | 7 | `publication` | scheduled teaser |
| L68–69,174 one featured link | 7 | `publication` | split title and CTA |
| L69–71,175 each older post once with date | 7 | `publication` | duplicate latest or counts |
| L162 title change leaves URL | 7 | `publication` | slug drift |
| L165 English UTC month and year | 7 | `publication` | local month |
| L175–178,287 isolated fixtures and clean real output | 7 | `publication` | test article ships |
| L55–77 AC1 both homepage orders | 7 | `publication` | About before Writing |
| L49–51 every title, excerpt and social URL | 7 | `article` | home description reused |
| L182–184 first exact underline | 7 | `article` | all occurrences |
| L184 absent phrase | 7 | `article` | invented emphasis |
| L184 unmatched phrase | 7 | `article` | case-folded match |
| L201–203 shared shell, byline and thumbnail | 7 | `article` | missing date |
| L201–202 both return links | 7 | `article` | footer points to top |
| L205 reply opposite return | 7 | `article` | reply in header |
| L205–207 AC8 exactly one founder reply per post | 7 | `article` | two links |
| L206,277–279 one encoded subject, special characters | 7 | `article` | split at ampersand |
| L206 line breaks to spaces | 7 | `article` | header injection |
| L207,278–279 no submissions, tracking or network | 7 | `article` | reply API request |
| L182,271 AC6 centered 824px reading area | 8 | `sections` | shift with index |
| L185 sticky right index from 1280px | 8 | `sections` | overlaid body |
| L186 below 1280 Contents opposite return | 8 | `sections` | hidden navigation |
| L186–187 close on selection | 8 | `sections` | open after jump |
| L187 close on Escape | 8 | `sections` | mouse only |
| L187 close on outside interaction | 8 | `sections` | stuck open |
| L187–188 rendered H2 only, unique readable anchors | 8 | `sections` | H3 included or collision |
| L188,272 no headings | 8 | `sections` | empty index |
| L202,272 repeated headings | 8 | `sections` | second jumps to first |
| L273 long headings | 8 | `sections` | clipped text |
| L188,273 direct fragment | 8 | `sections` | top on deep link |
| L273 refresh | 8 | `sections` | lost anchor |
| L189 current at 36% | 8 | `sections` | first visible instead |
| L189 none before first | 8 | `sections` | premature highlight |
| L189 last at end | 8 | `sections` | penultimate highlighted |
| L190,273 explicit jumps and back/forward | 8 | `sections` | replace-only history |
| L190 scrolling alone | 8 | `sections` | hash changes |
| L202–203 usable no-JS links | 8 | `sections` | empty client index |
| L191–193 paragraphs, inline and selectable long code | 9 | `figures` | truncated snippet |
| L191–193 wide tables and identifiers | 9 | `figures` | page overflow |
| L191–193 dated ordered timeline stacks | 9 | `figures` | phone columns |
| L194–195 captioned video stacks at 680px | 9 | `figures` | wrong source order |
| L195–196 each wide still avoids index | 9 | `figures` | diagram covers links |
| L196–197 named zoom and explicit close | 9 | `figures` | image-only trigger |
| L197 Escape and focus return | 9 | `figures` | lost keyboard position |
| L197 diagram vertical at 800px | 9 | `figures` | horizontal at boundary |
| L198,202–203 alternatives and text equivalents without JS | 9 | `figures` | canvas only |
| L198–199,275–276 audio captions and playback | 9 | `figures` | silent caption loss |
| L199,274 text-only no reserved space | 9 | `figures` | empty media rail |
| L274–276 AC7 mixed article desktop and phone | 9 | `figures` | only isolated figures pass |
| L214–216 desktop spacing and rules | 10 | `layout` | crowded columns |
| L215–216 all four home stacks at 720px | 10 | `layout` | Writing stays split |
| L216 direct mobile navigation | 10 | `layout` | hamburger only |
| L255–257 AC2 both layouts and reference comparison | 10 | `layout` | wrong type or portrait |
| L257 320px upward no clipping, collisions or overflow | 10 | `layout` | hidden horizontal overflow |
| L302–305 all nine widths and empty home | 10 | `layout` | desktop-only pass |
| L217,286 keyboard and visible focus | 10 | `access` | invisible radio focus |
| L217 meaningful headings and media labels | 10 | `access` | unnamed controls |
| L217,286 phone controls ≥44×44 | 10 | `access` | small VI target |
| L218,287 reduced motion | 10 | `access` | animated scroll |
| L218,287 disabled-script readability | 10 | `access` | blank page |
| L286 no serious or critical axe violations | 10 | `access` | article omitted |
| L291–293 TDD, fixed fixtures and cleanup | 1 | `collection` | leftover build data |
| L294–298 rendered copy and actions | 10 | `access` | old CTA count or hidden CTA |
| L296–298 project scans and link provenance | 10 | `access` | forged marker |
| L297–298 idle media guard on fixture and production | 10 | `access` | lazy autoplay |
| L305–306 both input modes, no mail sent | 10 | `access` | real email launch |
| L284,307–312 pinned CI checks in order | 10 | `gates` | skipped downloads or media |
| L313 three-run median performance ≥0.95 | 10 | `gates` | single best run |
| L313 LCP ≤2246 ms | 10 | `gates` | rounded up limit |
| L313 CLS ≤0.019 | 10 | `gates` | rounded to 0.02 |

## Plan decisions

- Keep one plan because the public set controls both routes and navigation, both surfaces share the player and the gates verify one build. Tasks are local review units. Run final integrated guards after assembly.
- Use an Astro loader with a YAML preflight before registering any assets. The installed glob loader defaults to frontmatter slug and can overwrite duplicates. Use source-relative filenames for diagnostics, explicit slugs as public identities and a fresh snapshot per loader run. Use Temporal for offset normalization and strict calendar checks.
- Use a Node assertion runner with isolated real builds and Playwright, reusing the two guards’ common browser logic. Extend check:copy to run new regression tests after CI installs Chromium. No CI job change or production test clock.
- Use local variable Geist Latin and Vietnamese subsets, a red rendering of the existing mark, optimized WebP portrait variants and VP9/Opus WebM for bundled Chromium playback. Ship finished files so FFmpeg and originals stay local. Hide Say hello and stack timeline dates at ≤720px to match the home stack.
- Use radios and sibling panels, independent details and native dialogs. Scope player state to each card for its document lifetime. For section IDs reserve the prefix `section-`, suffix collisions in document order and derive the index from final rendered markup. No persistence across new page visits.
- Use literal expected copy from the spec and reviewed preview in tests, independent of component data. Compare rendered geometry and manual reference notes because the fixture article has different words.

---

## File map and execution conventions

All ten tasks extend `scripts/test-portfolio.mjs`. The following map groups paths by owner. Task Files blocks give each full path.

| Task        | Files                                                                                                                                                   | Responsibility                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 1           | src/lib/{publication,writing-loader}.ts, src/content.config.ts, scripts/portfolio-fixtures.mjs                                                          | snapshot, validation and build isolation |
| 2           | public/portfolio/{vu.webp,vu-small.webp,mark.png,mars.webp,mars-en.webm,mars-vi.webm,en.vtt,vi.vtt}                                                     | optimized local copies                   |
| 3           | src/layouts/Portfolio.astro, src/styles/portfolio.css, src/pages/index.astro, src/assets/og-home.svg, public/og-home.png, scripts/portfolio-browser.mjs | shell, social card and server            |
| 4           | src/components/{SelectedWork,SessionDemo}.astro, src/pages/index.astro                                                                                  | product pair and controls                |
| 5           | src/components/{MarsPlayer,SelectedWork}.astro, public/piirax-player.js                                                                                 | bilingual player                         |
| 6           | scripts/check-homepage-budget.mjs                                                                                                                       | one counted player                       |
| 7           | src/pages/index.astro, src/pages/writing/[slug].astro, src/components/Writing.astro, src/lib/article.ts, scripts/portfolio-fixtures.mjs                 | list, routes and replies                 |
| 8           | src/components/ArticleBody.astro, src/lib/sections.ts, src/pages/writing/[slug].astro                                                                   | section navigation                       |
| 9           | src/components/{ArticleFigure,Timeline,ArticleBody}.astro, scripts/portfolio-fixtures.mjs                                                               | rich article media                       |
| 10          | scripts/{check-homepage-copy,check-a11y,portfolio-browser}.mjs                                                                                          | browser checks and CI                    |
| 1, 3, 6, 10 | package.json and pnpm-lock.yaml for dependency changes                                                                                                  | direct packages and check:copy command   |

- Before Task 1 read the instructions and workflow, check git state, consult project memory per Global Constraints and repeat scoped lookup for each new area. Inspect the private HTML at L31–36 locally including Writing → Read the article. Record visual observations only. Confirm all L141–146 inputs. Report missing paths and continue independent steps.
- The current default Node is 26. On this machine prepend `$HOME/.npm/_npx/52027bd8fc0022aa/node_modules/node/bin` to PATH for this shell, verify `node -v` gives v22.24.0 and `pnpm --version` gives 10.33.0. Else select a compatible Node 22. Run `pnpm install --frozen-lockfile` before baseline checks.
- The table’s evidence and gates entries refer to manual review and CI commands in Task 10. Each remaining test name is a group in `scripts/test-portfolio.mjs`. Register **each** listed input, viewport, gesture and mutation as a separately named case with its own expected value. Assertions below use `eq` = Node strict deep equality, `ok` = strict truth assertion. Observation names denote actual parsed build values or Playwright measurements, never values read back from the expected data. Assertions are test outlines, not existing APIs.
- For each task, write the assertions, check existing helpers before adding new ones, run the indicated red command, implement, then repeat that command for green. Require exit 0 with every named case executed, no skipped cases and clean teardown. For each commit stage only that task’s files, run `git diff --cached --check`, then use the indicated message. No unrelated cleanup.

### Task 1: Validate and select writing once per build

**Files:** Create `src/lib/publication.ts`, `src/lib/writing-loader.ts`. Modify `src/content.config.ts`, `package.json`, `pnpm-lock.yaml`. Test in new `scripts/test-portfolio.mjs` and `scripts/portfolio-fixtures.mjs`.

**Interfaces:** `Source = {file:string, data:Record<string,unknown>, body:string}`, `Post = {slug:string,title:string,excerpt:string,published:true,publishedAt:string,emphasis?:string}`. Produce `selectPosts(files:Source[], now:string): Array<{source:Source,post:Post}>`, `comparePosts(a:Post,b:Post):number`, `month(iso:string):string`, `writingLoader(clock:()=>string):Loader`. Tests use `buildCase(files:Record<string,string|Buffer>, instant:string, reuseRoot?:string):Promise<{root:string,dist:string,status:number,log:string}>` with paths relative to the scratch checkout.

- [ ] **Step 1: Write policy and collection tests.** Build the runner and fixture helper here. Accept group names as positional arguments, all by default. Dispatch sequentially. Use one `mkdtemp` under /tmp per invocation (reuse an enclosing test root when supplied), set TMPDIR for children, close servers and browser and remove that root in finally on success or error. Copy src, public, scripts, package.json, pnpm-lock.yaml, tsconfig.json, lighthouserc.json and astro.config.mjs to a short child. Give each copy private node_modules with symlinks to installed direct packages and .bin, no shared .astro or .vite cache. Run `pnpm run build` there, capture output. Inject a counting clock only in the copied registration, reading the instant from the child environment. For warm tests pass the previous root, change just the fixture inputs or clock, retain cache and run a fresh build. Keep isolated writing sources separate from any real posts. Probe collection IDs via a scratch-only Astro page importing getCollection. Never patch real sources for mutations.

    `policy` at `2026-12-20T12:00:00Z` with a counting clock and distinct file paths:

    - `eq(slugs, ["a","b","older"])` for b exactly now, a at 19:00:00+07:00, older one second earlier, later one second ahead, an unflagged complete post, slug-only draft and explicit false. Reverse input and repeat. `eq(clockCalls,1)` per load.
    - `eq(month("2027-01-01T00:01:00+07:00"),"December 2026")`. Rename title, `eq(slug,"one-2")`.
    - For missing slug, empty, uppercase, leading/trailing hyphen, doubled hyphen, slash and underscore, `ok(error.includes(file))`. Duplicate slug across private/public, future/private and two public files must name both paths.
    - On current and scheduled entries independently omit title, excerpt or publishedAt, blank title or excerpt, try an impossible date, no zone, invalid offset and malformed timestamp. `ok(status !== 0 && log.includes(file))` for real build diagnostics, including duplicate and invalid slugs.

    `collection` uses separate .md and .mdx sources. `eq(sortedIds,["a","b"])`, advance to the scheduled instant and expect the third ID. Demote every entry and rebuild warm, `eq(ids,[])`. Include a private MDX image import outside public and assert its marker absent from dist. Exercise forced test failure and verify cleanup from the parent.

- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs policy collection` reports missing selector, then missing writing entries.
- [ ] **Step 3: Implement.** Declare direct dependencies `yaml` and `@js-temporal/polyfill` via pnpm and update the lock. In publication.ts require `^[a-z0-9]+(?:-[a-z0-9]+)*$` on every string slug. Read an explicit boolean published, default false. Check uniqueness before filtering. Validate nonblank strings and ISO 8601 timestamp with explicit Z or numeric offset before comparing instants, including scheduled posts. Require a time component and explicit zone before Temporal parsing. Use Temporal.Instant comparison descending and ASCII slug ascending on ties. Format English month/year in UTC.
      In writing-loader.ts read all Markdown/MDX under src/content/writing recursively, treat an absent directory as empty, parse YAML frontmatter with dates preserved as strings and attach filenames to errors. Keep image paths relative to their owning source. Snapshot clock once, call selectPosts, clear the scoped store even on empty results and register only eligible entries after parseData. Use root-relative filePath, slug ID, body, renderMarkdown with fileURL and imagePaths as assetImports for Markdown, deferredRender for MDX. In content.config.ts add writing with a Zod schema for Post and `writingLoader(() => new Date().toISOString())`. Leave projects untouched. No real post files.
- [ ] **Step 4: Green.** Repeat Step 2 and `pnpm run check`. Expect both groups green and no Astro errors.
- [ ] **Step 5: Commit** `feat(writing): validate and select public entries at build time`.

### Task 2: Prepare local assets

**Files:** Create `public/portfolio/vu.webp`, `public/portfolio/vu-small.webp`, `public/portfolio/mark.png`, `public/portfolio/mars.webp`, `public/portfolio/mars-en.webm`, `public/portfolio/mars-vi.webm`, `public/portfolio/en.vtt`, `public/portfolio/vi.vtt`. Test in `scripts/test-portfolio.mjs`.

**Interfaces:** Static URLs below /portfolio/ use those filenames. Capture intrinsic dimensions and per-language burned-in subtitle findings for Tasks 3 and 5.

- [ ] **Step 1: Write assets.** For each image `ok(width>0 && height>0)`, `ok(smallWidth < heroWidth)`. For each language `eq(header,"WEBVTT")`, `eq(cueCount,lang==="en"?16:25)`, `ok(webmBytes>0)`. Locally compare every cue text and start/end against the source SRT and final narration. Inspect each film for baked subtitles, legible frames, complete ending and correct audio. Record results independently for EN and VI.
- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs assets` fails on missing web copies.
- [ ] **Step 3: Generate.** Use Sharp to orient, crop and compress the supplied vu-phan.JPG for face-safe responsive views. Recolor the existing brand facets using scripts/generate-brand-mark.mjs as reference with #761919 accents. Keep legacy files. From L144–146 use FFmpeg libvpx-vp9 and libopus at portrait aspect without trimming (about 55s EN and 80s VI), convert both SRTs to WebVTT, and use Sharp on a representative frame for the poster. No originals or generation inputs in public.
- [ ] **Step 4: Green.** Repeat Step 2. Check both outputs with `ffprobe -show_streams -show_format <file>` and local playback, record original versus encoded streams, cue comparisons, crop and subtitle findings. Only the output-file assertions run in CI.
- [ ] **Step 5: Commit** `feat(portfolio): prepare portrait and bilingual Mars footage`.

### Task 3: Shared shell, identity and compatibility

**Files:** Create `src/layouts/Portfolio.astro`, `src/styles/portfolio.css`, `scripts/portfolio-browser.mjs`. Modify `src/pages/index.astro`, `src/assets/og-home.svg`, `public/og-home.png`, `package.json`, `pnpm-lock.yaml`. Test in `scripts/test-portfolio.mjs`.

**Interfaces:** Portfolio props `{title:string,description:string,hasWriting:boolean}`, default slot inside Base main. Consume `getFlagships():Promise<Flagship[]>`, SITE_CONTACT_EMAIL and FOUNDER_EMAIL. Browser helper `serve(dist:string):Promise<{origin:string,close:()=>Promise<void>}>`, `visible(el:Element):boolean` in page context.

- [ ] **Step 1: Write shell and legacy.** Extract the guards’ loopback server for built pages, add WebP, JS, VTT, WebM and range responses for seeking. Reuse Chromium across cases. Check computed display, visibility, positive box and every ancestor’s opacity. Save a pre-change baseline of bio, 404 and project text, hrefs, install blocks and availability in the test expectations. Compare normalized content, excluding changing footer year.
    - `shell` at 390 and 1440: `eq([mainCount,skipTarget,brandHref],[1,"#main","/"])`, Tab and activate skip. Compare rendered name/role, H1, introduction and all About paragraphs to literals L60–62 and L104–111. `eq(gameOccurrences,1)` in final paragraph only. Verify About identity, both image URLs and decoded sizes. `eq([title,description],["Vu Phan · ai-creed",intro])`. Check absolute canonical https://ai-creed.dev/, og:title/description/url and both social images against L49–51. `eq(pngSize,[1200,630])`. Inspect generated image for new identity.
    - `eq(nav,["/#work","/#about"])` on empty home. Verify nav labels and links are visible. Click each and both hero links, assert expected section visible. `eq(helloVisible,width>720)`. Check exact mailto addresses hello@ai-creed.dev for Say hello and footer, vu.phan@ai-creed.dev for Email me, profile https://github.com/vuphanse, literal AI-CREED Ltd and Vietnam, UTC current year and local top jump.
    - `legacy`: `eq(projects,["ai-cortex","ai-ezio","ai-pref-nsync","ai-samantha","ai-whisper","ai-xavier","phingoo"])` sorted. Load each, /bio/ and /404.html, compare baseline and absence of new shell. Check /projects/ai-14all redirect reaches Phingoo. Click header and article back links separately from a detail page, `eq(hash,"#products")` and Selected work is in view. Change Phingoo rank to 2 in scratch, `ok(status!==0 && log.includes("flagship contract"))`.
- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs shell legacy` fails on old title and alias location.
- [ ] **Step 3: Implement.** Declare `@fontsource-variable/geist` and lock it. Import only local Latin and Vietnamese variable faces. Fill Base header/footer slots with L57–59,76–77, #top and current-page footer anchor. Scope CSS to this layout using a unique wrapper/landmark and :has on html/body. Override legacy tokens, hover and focus. Use L211–218 palette, white labels, light links, system mono for technical text, 1220px maximum and ≤720px stacking. In index await getFlagships(), render introduction with color portrait, dotted corner and red bracket, #work with co-located #products, then About. Use responsive sources with explicit dimensions and matching thumbnail. Start with hasWriting=false until Task 7. Replace OG artwork with founder identity and run `pnpm run og`.
- [ ] **Step 4: Green.** Repeat Step 2 and `pnpm run build`. Inspect both portrait crops, mark and social card. Confirm legacy pages use original layout. Confirm exact type and color rules again under layout in Task 10.
- [ ] **Step 5: Commit** `feat(portfolio): introduce Vu and preserve project navigation`.

### Task 4: Selected work and script-free sessions

**Files:** Create `src/components/SelectedWork.astro` and `src/components/SessionDemo.astro`. Modify `src/pages/index.astro`. Test in `scripts/test-portfolio.mjs`.

**Interfaces:** SelectedWork owns #work and #products. SessionDemo takes no props. Reuse `PhingooSiteLink` with variant inline and label Phingoo. Task 5 adds the film card above the piirax heading.

- [ ] **Step 1: Write work and sessions.**
    - `work`: `eq(productNames,["Phingoo","piirax"])`, `eq(resolvedHref,"https://phingoo.app/")`, verify origin marker. Compare pitches (L81–82 and “Turn a question into a short animated video in English and Vietnamese.”), both “Why I built it” summaries and opened texts (L97,101–102). `eq(openStates,[[false,false],[true,false],[true,true],[false,true],[false,false]])` after successive left/right/left/right toggles. Check desktop heading tops and summary tops pairwise equal including unequal wrapping. Compare the next block’s two names, descriptions and hrefs in order to L134–135.
    - `sessions`: instantiate the four literal tuples at L120–123. In fresh JS-on and JS-off contexts `eq(initialIndex,0)`, `eq(projectCount,3)`, compare each row’s project, agent and visible textual status. For each label click and keyboard arrow selection `eq(checkedIndices,[i])`, `eq([path,message],expected[i].detailPair)`, assert accessible radio name and checked state, keyboard focus on that radio, unchanged remaining rows, URL and zero calls after idle.
- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs work sessions` finds no demos.
- [ ] **Step 3: Implement.** Replace the work section in index with SelectedWork. Use desktop shared grid tracks for media, heading, pitch and independent details, source-order stacking ≤720px, developer tools immediately after the pair. SessionDemo uses a named native radio group, full-row labels with visible focus, unique control IDs and CSS :checked selection of one associated detail panel. No data service or script.
- [ ] **Step 4: Green.** Repeat Step 2 plus shell and legacy. Recheck alignment after Task 5.
- [ ] **Step 5: Commit** `feat(portfolio): show selectable agent sessions and founder stories`.

### Task 5: Bilingual playback

**Files:** Create `src/components/MarsPlayer.astro`, `public/piirax-player.js`. Modify `src/components/SelectedWork.astro`. Test in `scripts/test-portfolio.mjs`.

**Interfaces:** `MarsPlayer.astro` takes no props. Each [data-mars] owns its trigger buttons, language controls, local sources, title, dialog and video. `initPlayer(root:HTMLElement):void` runs once per root in one deferred classic script. Include it exactly once from SelectedWork and once per article with players in Task 9.

- [ ] **Step 1: Write player.** Use fresh contexts and real media for the Cartesian product of Watch/poster, EN/VI, keyboard/pointer and Close/Escape. Repeat on article in Task 9, restricting the one-script assertion to home.
    - Before opening check EN default then select each language. `eq([title,lang],language==="en"?["Why are sunsets on Mars blue?","en"]:["Vì sao hoàng hôn trên Sao Hỏa lại có màu xanh?","vi"])`. Observe requests from navigation through selection, `eq(mediaHits,[])`. Assert no remote embeds, fonts or script loads.
    - After one activation await playing. `eq([open,paused,src],[true,false,expectedURL])`. Assert native controls, playsinline, local poster, preload none, no autoplay, matching track language, cue content and default mode per Task 2. In real playback inspect correct voices, captions and native fullscreen on desktop and phone.
    - Instrument native play/pause calls without changing behavior. In each direction assert old pause before source replacement, `eq(timeAtNewPlay,0)`, correct localized dialog and card title, track, source and playing state. Switching while closed must not start playback.
    - Capture currentTime on pause. For each dismissal `eq([paused,active,scrollY],[true,opener,beforeOpen])`. Reopen, `eq([lang,startAtPlay],[selected,pausedAt])`. Seek near the end, await ended, reopen and expect zero. Reload and expect EN.
    - Separately reject play via test-only init script. `ok(videoVisible && controls && selectedSrcCorrect)`. Without JS, `eq(linkLabels,["EN","VI"])`, verify both local destinations independently serve playable files and no dead player controls.
- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs player` fails on missing poster action.
- [ ] **Step 3: Implement.** In MarsPlayer render labeled native links as baseline, reveal enhanced controls only after initialization. Use a labeled showModal dialog, explicit Close and video with L149–151 attributes. Set source and captions on demand, call play synchronously with activation, handle rejection visibly and ignore stale events after rapid switches. On close pause before restoring the opener with preventScroll. Preserve the element for resume, reset on ended or actual language change. Use `<script is:inline defer src="/piirax-player.js"></script>` in SelectedWork to preserve the public URL. No other code in that script.
- [ ] **Step 4: Green.** Repeat Step 2 with work and sessions, then `pnpm run build && pnpm run check:media` → check:media ok. The existing script gate is the expected red for Task 6.
- [ ] **Step 5: Commit** `feat(piirax): play and switch the Mars episode on demand`.

### Task 6: Enforce the single-script budget

**Files:** Modify `scripts/check-homepage-budget.mjs`, `package.json`, `pnpm-lock.yaml`. Test in `scripts/test-portfolio.mjs`.

**Interfaces:** Existing `pnpm run check:budget` reads dist/index.html and reports gzip rows and TOTAL. Preserve CLI status and diagnostics for missing files, external resources and excess transfer.

- [ ] **Step 1: Write budget.** Run the real guard from each isolated root. With only HTML and one valid tag/file `eq(status,0)`, `eq(playerRows,[gzipSync(js).length])`, `eq(total,gzipSync(html).length+gzipSync(js).length)`. Independently expect nonzero and matching cause for absent tag, missing file, duplicate, inline alone, inline beside valid, body inside src tag, different existing local file, query suffix, remote script, external image, missing image, onClick attribute and extra modulepreload. Include single quotes and unquoted attributes. Generate incompressible test data, prove `ok(htmlGzip<=262144 && htmlGzip+jsGzip>262144)` and require over-limit failure. For actual home `eq(scriptRequests,["/piirax-player.js"])` before and after both demos. Read the script to verify player-only behavior and no imports.
- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs budget` fails valid case under the blanket script check.
- [ ] **Step 3: Implement.** Declare parse5 as a direct dev dependency. Parse script elements and handler attributes, require one empty-bodied script with exact src, reject additional loads/handlers. Pass the validated URL through existing take once using its Set. Keep CSS recursion, images, largest srcset, poster, preload, icon, external and missing checks, gzip calculation and LIMIT = 262_144. Update stale zero-JS comment and diagnostic.
- [ ] **Step 4: Green.** Repeat Step 2, then `pnpm run build && pnpm run check:budget` → check:budget ok. Record player row and total.
- [ ] **Step 5: Commit** `test(budget): allow only the counted Mars player on home`.

### Task 7: Public list, article route and replies

**Files:** Modify `src/pages/index.astro`. Create `src/components/Writing.astro`, `src/pages/writing/[slug].astro`, `src/lib/article.ts`. Test in `scripts/test-portfolio.mjs`, `scripts/portfolio-fixtures.mjs`.

**Interfaces:** `published():Promise<CollectionEntry<"writing">[]>` sorts getCollection("writing") using comparePosts on data. Writing accepts `{posts:CollectionEntry<"writing">[]}`. `replyHref(title:string):string`, `titleParts(title:string,emphasis?:string):[string,string,string]`. Route getStaticPaths maps each post to params.slug and props.post. Consume Portfolio, render(post) and month.

- [ ] **Step 1: Write publication and article.** Build independent empty, private-only (slug only and unflagged), future-only, single, many and mixed fixtures at Task 1’s clock. Include a valid MD and MDX, offset ties, a boundary post, a future one second ahead and both duplicate and unique titles. Generate distinct private/future slug, metadata, body and imported asset markers.
    - `publication`: independently derive exact expected paths from fixture constants. `eq([diskRoutes,sitemapWriting,homeHrefs],[routes,routes,orderedRoutes])` with disk and sitemap sorted and duplicates retained. Check canonical on every page. Search **every** dist path and file bytes, including metadata, chunks, maps and images for each hidden marker, private asset content and parked title. Assert public controls present. Include one published MDX importing a uniquely marked image and then demote it to the only private entry. Assert both optimized asset path and bytes disappear. Repeat after public→private, future→eligible and title-only rebuilds using same child and verify exact path sets each time.
    - `eq(order,["header","intro","work",...writing,"about","footer"])` where writing is [] or ["writing"]. `eq([writingSections,writingNav],hasPosts?[1,1]:[0,0])`, verify all three nav targets when populated. For single and many `eq(featureLinks,[[latest.href,latest.title,latest.excerpt,"Read the article"]])` as one accessible link. `eq(olderRows,expectedOlder)` in exact order with UTC dates, one per older post, no counts, thumbnails or empty list. Compare Writing and About column edges. Check real dist separately with zero posts for this handback. Keep ongoing zero-state tests on empty fixtures so future legitimate publication remains possible.
    - `article`: loop every route. Assert exact title plus “ · Vu Phan”, excerpt, canonical, OG and Twitter image, common header, footer, single main, Vu Phan thumbnail and English UTC date. For “One One” selecting “One” `eq(parts,["","One"," One"])` and first span alone underlined in red. Absent, empty and “one” leave plain text. Activate both Back to Writing links independently, verify /#writing and visible list. Check bottom link opposite Reply by email and same-page top link.
    - For every post including “Việt Nam & C++: 50%?” and a multiline title `eq(replyCount,1)`, `eq(address,"vu.phan@ai-creed.dev")`, `eq([...url.searchParams],[["subject",expectedSubject]])`. Test CR, LF and CRLF separately, each break becoming one space. Use `eq(url.search,"?subject="+encodeURIComponent(expectedSubject))` with e.g. “Re: Việt Nam & C++: 50%?” and “Re: First Second” for each newline variant. Inspect href without sending. `eq([feedbackForms,trackingCalls,reactions,comments],[0,0,0,0])` and no click handler or submission.
- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs publication article` finds no published route.
- [ ] **Step 3: Implement.** Implement published(), replyHref and titleParts in article.ts. Keep titleParts and replyHref testable with plain strings. Use published() on both surfaces. Pass hasWriting from nonempty results and omit Writing entirely otherwise. Render L68–71 inside the shared layout. Use directory URLs /writing/<slug>/ and render Content with the byline, top and bottom links in an 824px maximum centered column. Use indexOf for first literal emphasis and escaped text nodes. Encode the whole normalized “Re: ” plus title once with encodeURIComponent in a mailto using FOUNDER_EMAIL. Let existing sitemap integration discover generated pages.
- [ ] **Step 4: Green.** Repeat Step 2 plus policy, collection and shell. Confirm no production entries or archive.
- [ ] **Step 5: Commit** `feat(writing): render published articles and email replies`.

### Task 8: Reading column and section navigation

**Files:** Create `src/components/ArticleBody.astro`, `src/lib/sections.ts`. Modify `src/pages/writing/[slug].astro`. Test in `scripts/test-portfolio.mjs`.

**Interfaces:** Wrap Content in ArticleBody’s default slot and move the top return link into that component’s index row. Pass the title and byline through a named slot. `indexSections(html:string):{html:string,links:{id:string,text:string}[]}` processes only trusted rendered article HTML.

- [ ] **Step 1: Write sections.** For no H2, `eq(indexCount,0)`. Separately test repeated, long, inline-formatted, Vietnamese and landmark-name headings with H3 and a literal MDX h2. `eq(linkTexts,renderedH2Texts)` for each variant, `eq(uniqueIdCount,idCount)`, each href resolves to its own heading and readable IDs survive reload.
    - At 1279, 1280 and 1440, `eq(columnWidth,824)`, centered on viewport with top return, title, byline, body and final row sharing left edge. At smaller sizes check centered fit. `eq(stickyVisible,width>=1280)`, verify right margin separate from text after scrolling. Below breakpoint open Contents opposite Back to Writing. For each of selection, Escape and outside click reopen and `eq(details.open,false)` after action. Check focus on dismissal.
    - Test direct fragment then refresh separately, verify target visible. Click two distinct links, assert hash and target after each, go back and forward to corresponding fragments. For scroll positions before first, across each 36% crossing and at article end `eq(currentIds,expectedIds)` using `headings.filter(h=>h.top<0.36*innerHeight).at(-1)` with no selection before the first and final at end even when short. `eq([url,historyLength],beforeScroll)`. Check active state after resize and a short last section. Run each visible variant with scripts disabled and follow every link.
- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs sections` fails on missing index.
- [ ] **Step 3: Implement.** Render the body once via Astro.slots.render("default"), use parse5 on the fragment, reserve existing non-heading and layout IDs and assign unique readable section IDs in order. Reuse serialized output and link records for sticky desktop nav and native mobile details. Keep long labels wrappable and the sticky list scrollable. Scope enhancements to ArticleBody. Use native hash navigation with focus/target correction when collapsing Contents. Update aria-current and visual highlight on load, scroll, resize and history traversal. Use top < 0.36 × innerHeight and override at article end. Never write history from scrolling.
- [ ] **Step 4: Green.** Repeat Step 2 with article. Inspect both breakpoint edges and history.
- [ ] **Step 5: Commit** `feat(writing): index rendered sections and track reading position`.

### Task 9: Article figures and timeline

**Files:** Create `src/components/ArticleFigure.astro`, `src/components/Timeline.astro`. Modify `src/components/ArticleBody.astro`. Test in `scripts/test-portfolio.mjs` and `scripts/portfolio-fixtures.mjs`.

**Interfaces:** Timeline takes `{events:{iso:string,label:string,description:string}[]}`. ArticleFigure takes `{kind:"image"|"screenshot"|"diagram"|"video",caption:string,label:string}` and a default slot for the actual figure. Consume MarsPlayer unchanged. ArticleBody emits the single external player script only when rendered cards exist.

- [ ] **Step 1: Write figures.** Compare a text-only .md with a synthetic .mdx mixing paragraphs, inline code, a selectable long fenced block, long identifiers, wide table, timeline, captioned bilingual portrait video with introduction, wide image, screenshot and diagram. Use local test imagery. Make the diagram a supported ArticleFigure variant with ordered text nodes in its slot and responsive styles in ArticleFigure itself. Include a separate two-player fixture.
    - `eq([textOnlyFigures,emptyRails,playerScripts],[0,0,0])`, adjacent prose uses normal spacing. `eq(selectedText,originalCode)`, check table cells and full line accessible via internal scroll. `ok(scrollWidth<=clientWidth)` on the document. Verify ol, li and time values. `eq(datesAbove,width<=720)`, `eq(videoBelowIntro,width<=680)`, `eq(diagramVertical,width<=800)` at each boundary and one pixel above.
    - For every still at phone and desktop verify caption, actual alt or equivalent text and named zoom. `eq(overlapsIndex,false)` for wide content and open zoom. For explicit Close and Escape independently `eq([dialogOpen,focus,scrollY],[false,trigger,priorY])`. Check enlarged content scrolls within viewport. Disable JS and check original text, figures, alternatives, links, section navigation and native playback.
    - Repeat player group on mixed article at both sizes. In two-player case start a switch, close immediately and open the other, `eq([first.paused,second.lang,scriptCount],[true,"en",1])` after pending events settle.
- [ ] **Step 2: Red.** `node --experimental-strip-types scripts/test-portfolio.mjs figures` fails on missing components.
- [ ] **Step 3: Implement.** Use semantic figure/figcaption, timeline ol/time and scoped prose styles. Contain code and table scrolling locally. Place wide stills in free margin with the right rail reserved, stack per tests. For zoom move the original still into a labeled dialog with explicit close, restore its position, scroll and focus on dismissal. Keep base content visible without scripts. Use one article-only initializer after slot rendering. Preserve native video controls including fullscreen.
- [ ] **Step 4: Green.** Repeat Step 2 with sections and player. Run check:media against the mixed build from its root. Inspect both languages for synchronized captions.
- [ ] **Step 5: Commit** `feat(writing): support accessible figures and dated timelines`.

### Task 10: Integrate and verify the release checks locally

**Files:** Modify `scripts/check-homepage-copy.mjs`, `scripts/check-a11y.mjs`, `scripts/portfolio-browser.mjs`, `package.json`. Test in `scripts/test-portfolio.mjs`. Read .github/workflows/deploy.yml and lighthouserc.json unchanged.

**Interfaces:** Export `checkCopy(dist:string,expectedSlugs:string[]):Promise<void>` and `checkA11y(dist:string,routes:string[]):Promise<void>` from their guards with separate direct CLI entry points. Use existing pnpm names. New groups layout and access call these functions on fixtures without invoking the full suite recursively.

- [ ] **Step 1: Write layout and access.** Use the production build, isolated single and multiple builds, text-only and mixed routes. Run each mutation separately. Require check:copy to fail on a transparent ancestor, wrong copy, broken target or deleted section. Require check:a11y to fail on an undersized visible control, unlabeled button or premature media load. Insert a forged data-dl-origin in a scratch src/pages/index.astro and expect the unchanged check:downloads to reject it. Keep a clean positive case too.
    - `layout`: for **each** width 320, 390, 680, 720, 721, 800, 1279, 1280, 1440 assert `eq(stacked,width<=720)` individually for introduction, pair, Writing and About. Check direct visible nav, `ok(wrapperWidth<=1220)`, equal desktop product baselines, grid edges and actual scroll extents. Resize through intermediate widths starting at 320px and check no intersecting controls, cut text or page overflow including expanded states. Verify computed background, primary, secondary, dividers and accent against #101012, #f7f6f6, #b7b7bf, #303034, #761919. Check red details, white filled-action text, light links including hover, no coral outside demos, loaded Geist and mono technical labels, timestamps and code.
    - `access`: retain 1440×900 and 390×844 axe scans on home, /projects/phingoo/, /projects/ai-xavier/ and /projects/ai-samantha/. Add fixture home and every fixture article with menus, disclosures and dialogs exercised. `eq(seriousOrCritical,[])`. At phone widths inspect every visible interactive target including open controls and radio hit areas, `ok(width>=44 && height>=44)`. Preserve legacy paragraph-link exception only for existing checks. Assert visible keyboard focus, names, meaningful heading order and reachable exits. Test pointer and keyboard, reduced motion (no animated scroll or transition) and disabled JS independently. Observe network before navigation through idle, `eq(earlyMedia,[])` on home and articles. For each disabled-script page compare visible copy and link destinations and exercise native controls. Never launch a mail client.
- [ ] **Step 2: Red.** `pnpm run build`, then run `pnpm run check:a11y` and `pnpm run check:copy` separately. Expect old download-count and hero assertions to reject new home. Run `node --experimental-strip-types scripts/test-portfolio.mjs layout access` to expose missing fixture checks.
- [ ] **Step 3: Implement.** Replace obsolete guards with shared server and visibility checks from Task 3 and rendered assertions from Tasks 3–7. For production derive writing expectations from emitted routes and compare nav and cards, order via publication tests. Verify all local fragments land, including /# links. Retain existing project scans, provenance, media listeners and target checks. Wire `check:copy` to `node scripts/check-homepage-copy.mjs && node --experimental-strip-types scripts/test-portfolio.mjs`. Keep fixture builds isolated from production dist. Fix any failing implementation in its owning files with a reproducing test first.
- [ ] **Step 4: Green, gates and evidence.** Repeat Step 2. Then read the current workflow and run the following build checks in order. Use the workflow’s GITHUB_TOKEN environment for downloads without printing credentials (the current guard reads local files). On CI the install step is `pnpm exec playwright install --with-deps chromium`. Locally verify the bundled shell via `pnpm exec playwright install --dry-run chromium` and use its installed executable for LHCI. On this Mac set `CHROME_PATH` as below, stop if it is missing and install the matching Playwright chromium before continuing. Run from the checkout. The test runner owns its short root. For LHCI only, prepare the disposable child described below and set LHCI_ROOT to its absolute path. Never fall back to system Chrome.

    ```sh
    set -e
    pnpm install --frozen-lockfile
    pnpm run check
    pnpm run lint
    pnpm run format:check
    pnpm run build
    pnpm run check:media
    pnpm run check:budget
    pnpm run check:downloads
    pnpm exec playwright install chromium
    pnpm run check:a11y
    pnpm run check:copy
    export CHROME_PATH="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell"
    test -x "$CHROME_PATH"
    (cd "$LHCI_ROOT" && pnpm run lighthouse)
    ```

    Require all exits zero, no skipped tests, unchanged thresholds and three-run median-run performance ≥0.95, LCP ≤2246 ms and CLS ≤0.019. After check:copy, before the final subshell, use an isolated run child with copies of package.json, lighthouserc.json and the verified dist plus linked installed dependencies as in Task 1. Run from that child so .lighthouseci reports are captured there. Read metrics before teardown and preserve any existing local reports. Use a temporary directory context so both valid and failed runs clean up. Verify temp cleanup and git status. Reinspect the real zero-post build separately. In the same browser session compare the single synthetic home and article to the private preview at 390×844 and 1440×900. Record typography, spacing, rules, alignment, hierarchy, portrait crops, media and gesture findings, allowing different article text. Check no catalog, CMS or archive route and no unrequested external actions. Inspect source diff and requests for services, altered projects, private input paths, parked material, false origin claims or new dependencies outside the checkout.

- [ ] **Step 5: Commit** `test(portfolio): verify rendered portfolio and journal in CI`. Return AC 1–10 evidence with commands, cases, failures or blocked checks, comparison notes, transfer breakdown and Lighthouse results. Explicitly flag the one-script guard change, player gzip bytes and AC 4 outcomes for Vu. State that publication and footage release remain separate. Stop before any push, upload or deployment.
