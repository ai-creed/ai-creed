# ai-creed.dev portfolio and engineering journal

Status: approved scope, 20 December 2026

Workflow: ai-whisper spec-driven development (SDD)

Deliverable: a locally verified Astro implementation ready for Vu’s review

## Goal and why

The first visit should tell a reader who Vu Phan is, what ai-creed builds and how Vu makes engineering decisions.
Phingoo has its own landing page at phingoo.app. Give visitors to ai-creed.dev a reason to stay here.
They can try a small example, read why the product exists, inspect an engineering decision and contact Vu.

Make the site the company’s home and Vu Phan’s portfolio. Show the practical judgment of a senior engineer
who builds AI tools for people doing real work. The site must stand on its own before the first article is ready.

## Non-goals

- No project catalog on the homepage, product-page redesign, download hosting or live agent integration.
- No public comments, reactions, counters, sign-in, feedback service or new tracking. No CMS or standalone
  archive page in this version.
- No writing, editing, importing or publishing the parked article. No dummy posts in the production output.
- No changes to other workspaces. No push, deployment, release or workflow dispatch. A push to master
  triggers deployment. Future release and public use of the demo footage need separate approval.

## Behavior

### Reference and boundaries

Use the final self-contained preview at
`~/.ai-pref-nsync/local-docs/ai-creed/brainstorm/2026-12-20-ai-creed-portfolio.html`.
Open it locally and use Writing → Read the article to inspect the sample. The preview is the visual
reference for composition, exact first-person copy and example interactions. This spec controls behavior,
publication and scope. The preview’s hash routing, embedded media, sample article and accumulated CSS
are disposable. Keep the preview private and out of the build. No localhost session is required.

Use the existing static Astro site. Replace the Phingoo-centered composition in `src/pages/index.astro`
and its marketing metadata. Scope the new shell to home and writing. Keep the canonical URL and social
metadata conventions of `src/layouts/Base.astro`. Update the homepage social image and its generation
source together. Article titles and descriptions come from the entry. Preserve the existing project
collection, its build-time checks including the invariants in `src/lib/flagships.ts`, project links and
download ownership. Today the homepage is the only caller of `getFlagships()`. Preserve that validation
during the build even when its output no longer drives the layout. Retain the skip link and a single
main landmark. The July homepage hierarchy and its marketing copy checks are superseded here.
Keep `/#products` as an alias at Selected work for the existing links in `src/components/Header.astro`
and `src/pages/projects/[...slug].astro`. Use `/#work` for new links.

Use “Vu Phan · ai-creed” as the homepage title and the introduction paragraph below as its description.
Use the post title plus “ · Vu Phan” and the excerpt for each article. Refresh `src/assets/og-home.svg`
and regenerate the 1200×630 `/og-home.png` with `pnpm run og`. Use it on home and articles.

### Homepage

Use this order on desktop and mobile.

1. **Header.** Link the existing mark and ai-creed wordmark to home. Work, Writing and About point to
   `/#work`, `/#writing` and `/#about`. Say hello opens the company email. Hide that last action on small
   screens and keep the company address in the footer.
2. **Introduction.** Show “Vu Phan / Founder of ai-creed” above “I build tools for people who work with AI.”
   Follow with “I’m Vu, a software engineer in Vietnam. After more than 12 years of writing code, I’m still
   happiest making someone’s work a little easier.” See my work and About me jump to their corresponding
   sections. Use Vu’s supplied white-shirt portrait in color, with the dotted corner and red lower bracket.
   Keep the face visible in both crops. The same image supplies the About and article thumbnails.
3. **Selected work.** Pair Phingoo and piirax. Align their headings and independent “Why I built it”
   disclosures even when descriptions wrap differently. Opening one should leave the other closed unless
   the reader already opened it. Keep the shorter developer tools list immediately below.
4. **Writing.** Give the latest published article a linked title, short excerpt and Read the article link
   treatment within one accessible link. Use the About section’s two-column alignment. Once there is more
   than one published article, list earlier titles and dates below it, newest first, without thumbnails or
   engagement counts.
5. **About me.** Pair Vu’s name, role, country and portrait with the first-person story. He built tools for
   his day job at Favro and realized other developers might find them useful. The preview names his favorite
   game, _Assassin’s Creed_, as inspiration for “creed” and connects it to helping people work better with AI.
   Keep the game reference in this paragraph only, as in the reviewed preview. Link GitHub to vuphanse and Email me to the founder address.
6. **Footer.** AI-CREED Ltd, Vietnam, current year, the company email and a link to the top of the current
   page. Keep the company and founder addresses distinct using the constants in `src/consts.ts`.

### Work samples

- **Phingoo** opens [phingoo.app](https://phingoo.app/). “Run coding agents in parallel across projects.
  See who needs you and jump straight into that session.” Show four illustrative sessions across three
  projects. The selected session changes the path and message in place. Use a textual state for each row
  and expose selection to keyboards and assistive technology. No live project data. The founder story is
  about managing agents across several projects in one window.
- **piirax** shows the Mars sunset episode. EN and VI change the episode language and title. Pressing
  Watch or the poster opens the matching video with controls. Switching language during playback starts
  the other version. Closing stops playback and returns focus. The story is about building a library of
  answers his sons could revisit as they grow up. Avoid suggesting the example film was generated by the
  experimental workflow in the article.
- **Developer tools** links to the ai-creed GitHub repositories for ai-cortex and ai-whisper. Explain
  remembering decisions across sessions and having one agent implement while another reviews.
- Use the following copy for the disclosures and About. Preserve the founder’s first-person point of view.

> **Phingoo**
>
> I often work on several projects at once. I built Phingoo so I could manage all my coding agents in one window.

> **piirax**
>
> I wanted to build a library of videos my sons could come back to as they grew up. I had a list of questions like
> “Why does the Moon look different every night?” and wanted to explain each one in a way they could understand.

> **About me**
>
> I wanted to build something cool, so I started with a few tools I could use in my day job at Favro.
>
> Then I figured if they made my work easier, they’d probably help other developers too.
>
> The name ai-creed was inspired by my favorite game, _Assassin’s Creed_. I guess helping people do their work
> better with AI is a creed of my own, too.

### Demo states and destinations

Use static examples. Start on the first row, update only the selection and detail text and keep keyboard
focus in the list. Keep status text visible independently of color.

| Project / session        | Agent  | Status    | Detail                                    |
| ------------------------ | ------ | --------- | ----------------------------------------- |
| ai-creed / homepage      | codex  | Needs you | Use the new portrait or the GitHub photo? |
| piirax / writer-settings | claude | Working   | Running the sign-in tests…                |
| piirax / subtitles       | codex  | Ready     | Both language tracks are ready.           |
| ai-whisper / run-history | claude | Working   | Checking how paused runs appear…          |

Start the film in EN with “Why are sunsets on Mars blue?” and switch VI to “Vì sao hoàng hôn trên Sao Hỏa
lại có màu xanh?” with the matching language attribute. The selected language persists for the current
page visit. Watch and the poster initiate playback with one action. Pause on close, resume the same
clip on reopen and restart a completed clip. A language change in the player starts the new file at
zero. If a browser blocks playback, keep the selected video visible with native play controls.
Use the same behavior in an article when it includes a bilingual clip.

Use these link targets and descriptions.

- [ai-cortex](https://github.com/ai-creed/ai-cortex) — Give your agents the decisions you made in earlier sessions.
- [ai-whisper](https://github.com/ai-creed/ai-whisper) — Have one agent implement a change and another review it.
- [GitHub](https://github.com/vuphanse) for Vu. Use `SITE_CONTACT_EMAIL` for Say hello and the footer,
  and `FOUNDER_EMAIL` for Email me and article replies.

### Assets

The portrait is `vu-phan.JPG` beside the local preview. Use a responsive optimized copy. Preserve the
existing brand mark. The local piirax checkout is `~/Dev/piirax`. Treat it as read-only.

Use episode `118-why-are-sunsets-on-mars-blue` from the local piirax workspace. The English and Vietnamese
MP4s are in `packages/studio/.walkthrough-media/` with `-en` and `-vi` suffixes. The corresponding
`subtitles/en.srt` and `subtitles/vi.srt` are under that episode in `blackroom-data/episodes/`.
The source runtimes are about 55 and 80 seconds. Verify public use with Vu before release. Prepare
optimized web copies and WebVTT tracks, check caption timing against the final encodes and avoid doubling
any captions already present in the picture. Enable the matching track by default unless the picture
already includes subtitles. Use local posters, native controls, inline playback and
`preload="none"`. Never autoplay on page load. Ship the approved media with the site so the public build
does not depend on a second checkout.

Use only the required web assets. If an original is unavailable, identify the missing file and continue
independent work. Never substitute a GitHub avatar, invented footage or an empty demo. The built site
and CI need only the ai-creed checkout and its declared dependencies.

### Journal and publication

Use a separate Markdown/MDX collection in `src/content.config.ts`. Each entry has one stable lowercase,
hyphen-separated URL slug, title, short excerpt, publication timestamp and publication state.
Use `/writing/<slug>/` for canonical URLs. Changing a title leaves the slug intact. Require a unique slug
matching `^[a-z0-9]+(?:-[a-z0-9]+)*$` across all entries. Private drafts may omit other metadata.
Require a nonblank title, excerpt and valid ISO 8601 timestamp with `Z` or a numeric offset on every
explicitly published entry, even if scheduled. Display dates in English as month and year in UTC.

Use one publication predicate everywhere. Default to private. An entry is visible only when explicitly
published with a valid publication timestamp at or before the build instant. Capture that instant once for all routes.
Compare instants in UTC. Future entries become visible on the first eligible rebuild. Sort by descending
publication time, then ascending slug. Reject duplicate slugs and malformed published entries with a
diagnostic naming the entry. Never expose draft or future content through HTML, routes, metadata, sitemap,
client bundles or copied files. Keep private media outside unconditionally copied public directories.

With zero posts omit the entire Writing section and its navigation link. With one post use the featured
link alone. With more, each older post appears once in the compact list. Use synthetic fixtures in an
isolated test build to exercise all states. The real initial build has no posts. The preferred first article,
**55 hours without steering**, stays in private local notes. The sample video illustrates piirax and makes
no claim about the recorded run shipping a working feature unattended.

### Article experience

- Give Back to Writing, title, byline and body the same centered column, up to 824px. Repeat the return
  link at the end. Underline the first exact occurrence of an optional author-selected phrase in red.
  Leave the title plain if the phrase is absent or unmatched.
- At 1280px and above, put section links in a sticky right margin, independent of the text width. Highlight
  the current heading. Below 1280px, use a Contents disclosure opposite the return link. Close on selection,
  Escape or outside interaction. Generate links from rendered H2 headings with unique IDs, support deep links and browser
  history, and omit the index when there are no sections. With enhancements enabled, mark the last H2
  above 36% of viewport height as current, none before the first, and the last at the end of the article.
  Explicit jumps update history. Scrolling alone never does.
- Support paragraphs, inline code, selectable code blocks and ordinary tables. Use a semantic ordered
  timeline for dated events when helpful. Stack timestamps over descriptions on phones. Keep long code
  and identifiers within the reading area.
- Allow optional captioned figures wherever they help. A portrait video can sit beside the text and stack
  below its introduction at 680px or less. A wide image, screenshot or diagram can extend into available
  margin without touching the index. For these still figures offer zoom with an accessible name, explicit close,
  Escape and focus return. The example diagram reflows vertically at 800px or less. Provide meaningful
  alternatives for images and text equivalents for diagrams. Use captions for spoken content.
  Use the player and native fullscreen for video. Text-only posts reserve no media space.

Use the same site header and footer on articles. Both return links go to `/#writing`. Show Vu’s thumbnail,
name and publication date. Preserve readable heading anchors even for repeated headings. With JavaScript
disabled, the text, links, figure alternatives, native media and section links must remain usable.

At the end, align **Reply by email** opposite the return link. Use `FOUNDER_EMAIL` and a single
URL-encoded subject of `Re: <article title>`. Replace line breaks with spaces before encoding.
A mailto link delegates to the reader’s email client. Do not send mail on the reader’s behalf.

### Visual and interaction rules

- Graphite `#101012`, primary text `#f7f6f6`, secondary text `#b7b7bf`, dividers `#303034` and deep red
  `#761919`. Use red for the mark, decorative details, emphasis behind light text and filled actions with
  white labels. Keep link text light. No coral. Product demos may retain their own colors.
- Use Geist for the page and a system monospace for technical labels, code and timestamps. Limit the
  desktop wrapper to 1220px. Use generous section spacing and fine rules. At 720px or less stack the
  introduction, product examples, Writing and About. Preserve direct navigation on small screens.
- Make controls at least 44px square on phones. Provide visible keyboard focus, meaningful headings and
  accessible media controls. Honor reduced motion. Keep the page readable with scripts disabled.

### Homepage script exception for Vu’s review

For the local implementation, allow exactly one homepage script, `/piirax-player.js`. Limit it to the
piirax dialog, focus, language selection, captions and playback. Keep Phingoo and the rest of the
homepage script-free. With scripts disabled, offer labeled EN and VI links to the local films for
native playback. Keep external fonts, video hosts and embeds off the initial load.

Narrow the script check in `scripts/check-homepage-budget.mjs` to require one tag with that exact
local source. Reject duplicate, inline and other scripts. No inline event handlers or additional
script loads. Count the file’s gzip size in the existing 262,144-byte initial transfer limit. Preserve
the external and missing resource checks and all media rules. Scoped article enhancements may use JavaScript.

## Decision log

| Decision           | Options considered                                              | Choice and reason                                                                                                               |
| ------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Positioning        | Product catalog, founder introduction, journal, combined        | Vu chose A + C. Lead with the person, demonstrate the products and show judgment in longer writing.                             |
| Art direction      | Light theme, graphite with coral, graphite with deep red        | Vu selected graphite and #761919 for a distinct identity, plus the supplied portrait.                                           |
| Product stories    | Feature walkthroughs or origin stories                          | Vu chose the problems he wanted to solve. Phingoo covers parallel projects, piirax grew out of questions for his sons.          |
| Homepage player    | Native videos or one local player script                        | I chose one script for one-action playback, pause on dialog close and restart on language change. Vu will review the exception. |
| Reading area       | Index occupying one third of the grid or an independent sidebar | Keep text centered and wide. My call was a compact Contents menu when the outer margin is too small.                            |
| Launch             | Publish a sample, wait for copy or support zero posts           | Vu parked the post. Build the journal now and hide it until a real article is published.                                        |
| Feedback           | Reactions, comments or private replies                          | Vu approved email for v1. It invites specific feedback without a moderation queue or public counters.                           |
| Publishing details | Separate archive or home list, title-derived or stable URLs     | My call is a home list and stable URLs, with UTC eligibility and deterministic ties. This keeps launch small and links durable. |

**Implementation defaults I chose.** The legacy fragment alias keeps inbound links working. The metadata,
caption and replay defaults follow the local preview and existing assets. Slug grammar, draft validation,
UTC display, title emphasis, section tracking and zoom behavior above settle details for consistent tests.
The workflow should follow these defaults unless Vu revises them.

## Acceptance criteria

1. **Home.** A clean build presents Vu and ai-creed in the order above. The title, description, canonical
   and social image represent the portfolio. Work and About links land on the right sections. Both email
   destinations, GitHub, developer tools and the footer resolve to their specified targets.
2. **Design.** Desktop and phone match the reference layout, colors, portrait and content hierarchy.
   Both work headings and disclosure controls align at desktop width. Both stories can be opened together
   or separately. No clipping, overlapping controls or page-wide horizontal scroll from 320px upward.
3. **Phingoo.** Four keyboard-selectable sessions span three projects. Exactly one is selected. Changing
   the selection updates the path, message and accessible state together. The product name opens
   `https://phingoo.app/`. Selection works with scripts disabled and never connects to a live agent.
4. **piirax.** Watch and the poster each open the dialog and start the selected film in one action
   with the correct localized title, audio and captions. Switching languages in the dialog stops the
   old track and starts the new file at zero. Close and Escape pause playback, return focus and preserve
   scroll position. Verify same-language resume, completed replay and native controls after blocked playback.
   With scripts disabled, verify both language links. No audio or video payload is requested before interaction.
5. **Publication.** Empty, private-only, future-only, single and multi-post builds match the visibility
   rules. Published pages, navigation, canonical URLs and sitemap agree. Verify incomplete private drafts,
   the exact timestamp boundary, equivalent offsets, tied dates, invalid or duplicate slugs and malformed
   published metadata. Search final output for private fixture markers and verify that private assets and
   the parked draft are absent.
6. **Reading.** At 1280px and above the text stays centered at up to 824px with the index in the right
   margin. Below 1280px the menu opens and dismisses as specified. Verify no headings, repeated headings,
   long headings, direct fragment loads, refresh, section jumps, browser history and both return links.
7. **Figures.** Test a text-only article and one with a timeline, wide table, long code, captioned
   portrait video and expandable diagram. No unused media gaps. Captions, focus, Escape, scrolling,
   zoom dismissal and playback work on desktop and phone without covering the index.
8. **Email.** Each published post has one reply link. Decode its URI and verify the founder address and
   exact subject with spaces, ampersands, punctuation and Vietnamese characters. No tracking, public
   reactions, comments, form submission or network request is involved.
9. **Compatibility.** Preserve `/bio/`, all seven existing project detail pages, the
   `/projects/ai-14all` redirect to Phingoo and the 404 page. Follow both existing `/#products` return
   links and verify Selected work comes into view. No project availability, install or download changes.
   Existing project validation still fails on invalid flagship data.
10. **Quality.** Retain the repository transfer, accessibility, media, download and Lighthouse thresholds.
    The only homepage script is `/piirax-player.js`. Its gzip bytes count toward the 262,144-byte limit.
    No serious or critical accessibility violations. Keyboard operation, visible focus, reduced motion,
    mobile targets and disabled-script fallbacks pass. The final build contains no test posts.

## Verification

- Read `AGENTS.md` and the current `.github/workflows/deploy.yml` in the implementation checkout.
  Use failing tests first for the criteria above. Cover publication rules with a fixed clock and controlled
  fixtures. Keep all temporary test data under one short run directory and remove it on teardown.
- Update `scripts/check-homepage-copy.mjs` and the obsolete homepage-specific assertions in
  `scripts/check-a11y.mjs`. Replace three-download, coral and former anchor checks with rendered assertions
  for the new copy, sections, routes and actions. Retain mobile target checks, accessibility scans,
  link provenance, no automatic media transfers and existing project coverage. Include an article
  from the isolated fixture build in browser and accessibility checks.
- Test the budget guard with the allowed player and verify its size appears once in the total. Use
  separate failing fixtures for an absent tag, missing file, duplicate tag, inline script, different
  local script, external script and a page that exceeds the limit only when the player is counted.
- Use Playwright’s bundled headless Chromium on the built site. Check 320, 390, 680, 720, 721, 800,
  1279, 1280 and 1440px widths. Compare a single synthetic post at 390×844 and 1440×900 against the local prototype.
  Inspect typography, alignment, media and hierarchy manually, allowing different fixture text. Check
  the empty production homepage separately. Exercise both pointer and keyboard, plus disabled scripts
  and reduced motion. Inspect mailto values without sending.
- Run the CI build checks with the pinned pnpm version and Node 22. The current sequence is
  `pnpm install --frozen-lockfile`, `pnpm run check`, `pnpm run lint`, `pnpm run format:check`,
  `pnpm run build`, `pnpm run check:media`, `pnpm run check:budget`, `pnpm run check:downloads`,
  `pnpm exec playwright install --with-deps chromium` in CI, `pnpm run check:a11y`,
  `pnpm run check:copy` and `pnpm run lighthouse`. Use the workflow’s environment for the downloads
  check. Use a supported headless browser for local Lighthouse runs, never the installed macOS Chrome app.
  Current three-run median thresholds are performance ≥ 0.95, LCP ≤ 2246 ms and CLS ≤ 0.019.
- Hand back evidence mapped to criteria 1–10 with test results, measured transfer size, screenshots or
  comparison notes and any blocked checks. Flag the homepage script exception for Vu’s review with the
  guard change, player gzip size and AC 4 results. Stop before deployment. Never run the deploy job for verification.

## Left to the builder

Choose component boundaries, scoped styling, asset encoding, field names, fixture harness and test layout
within these requirements. Keep the site static and builds reproducible. The player exception above
is authorized for this local build. Escalate any other conflict between required behavior and an
existing guard with a reproduction and the smallest proposed change.
Do not silently change the public copy, publication policy, visual direction or quality thresholds.
