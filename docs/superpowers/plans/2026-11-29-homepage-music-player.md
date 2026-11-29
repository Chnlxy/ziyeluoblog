# Homepage Music Player Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage friends card with a responsive local music player framework that supports FLAC-priority playback and synchronized LRC lyrics.

**Architecture:** Keep track configuration declarative, extract LRC parsing and source selection into pure modules, and implement one client component for audio state, controls, and lyric scrolling. The initial playlist is empty until the user supplies songs.

**Tech Stack:** Next.js, React, TypeScript, HTMLAudioElement, Node test runner, Playwright Core

**Spec:** `docs/superpowers/specs/2026-11-29-homepage-music-player-design.md`

## Global Constraints

- Audio sources are checked in configured order; FLAC must win when supported.
- `preload="metadata"` and no autoplay.
- No third-party music API or runtime dependency.
- Initial `musicTracks` is empty and renders a stable placeholder.
- Support local and remote URLs.
- LRC supports millisecond and non-millisecond timestamps, repeated tags, metadata and sorting.
- Current lyric line highlights and scrolls into view.
- Replace only the homepage friends module; keep the About module and its route.
- Remove no unrelated homepage content.
- Verify empty-state layout on desktop and mobile.
- Run full tests, TypeScript, production build, browser verification, review, and deployment.

---

### Task 1: Implement pure music helpers

**Files:**
- Create: `XHBlogs/lib/lyrics.ts`
- Create: `XHBlogs/lib/music.ts`
- Create: `XHBlogs/tests/lyrics.test.mjs`
- Create: `XHBlogs/tests/music.test.mjs`

**Interfaces:**
- Produces: `parseLrc(source): LyricLine[]`
- Produces: `activeLyricIndex(lines, currentTime): number`
- Produces: `selectMusicSource(sources, supports): MusicSource | null`

- [x] **Step 1: Write failing LRC parser tests**

Cover:

```js
assert.deepEqual(parseLrc(`
[ar:Artist]
[00:01.50]First
[00:03]Second
[00:05.25][00:07.00]Repeated
`), [
  { time: 1.5, text: "First" },
  { time: 3, text: "Second" },
  { time: 5.25, text: "Repeated" },
  { time: 7, text: "Repeated" },
]);
```

Also test current line selection before, during and after the timeline.

- [x] **Step 2: Write failing source-selection tests**

Use a fake `canPlayType` implementation to confirm:

- FLAC is selected when supported.
- M4A is selected when FLAC is unsupported.
- MP3 is selected when FLAC and M4A are unsupported.
- `null` is returned when nothing is supported.

- [x] **Step 3: Run focused tests and verify they fail**

```powershell
node --test tests/lyrics.test.mjs tests/music.test.mjs
```

Expected: FAIL because the modules do not exist.

- [x] **Step 4: Implement the pure helpers**

Implement timestamp parsing, sorting, binary/linear current-line lookup, and first-supported source selection.

- [x] **Step 5: Run focused tests and verify they pass**

```powershell
node --test tests/lyrics.test.mjs tests/music.test.mjs
```

### Task 2: Add declarative track configuration

**Files:**
- Create: `XHBlogs/data/music.ts`

**Interfaces:**
- Produces: `MusicSource`
- Produces: `MusicTrack`
- Produces: `musicTracks: MusicTrack[]`

Create the empty track list, typed source URLs and comments showing the expected `public/music`, `public/lyrics`, and optional R2 URLs.

### Task 3: Build the homepage music component

**Files:**
- Create: `XHBlogs/components/HomeMusicPlayer.tsx`
- Modify: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Consumes: `musicTracks`, `selectMusicSource`, `parseLrc`, `activeLyricIndex`
- Produces: accessible playback, seeking, volume, track switching and lyric scrolling

- [x] **Step 1: Write failing source-contract tests**

Assert:

```js
assert.match(home, /HomeMusicPlayer/);
assert.doesNotMatch(home, /朋友们的角落/);
assert.match(player, /preload="metadata"/);
assert.match(player, /selectMusicSource/);
assert.match(player, /parseLrc/);
assert.match(player, /scrollIntoView/);
assert.match(player, /aria-label="播放"/);
assert.match(player, /aria-label="歌词"/);
```

- [x] **Step 2: Run the focused test and verify failure**

```powershell
node --test tests/ziyeluo-config.test.mjs
```

- [x] **Step 3: Implement the player**

Use a hidden `<audio>` element, user-triggered playback, current time and duration state, progress/volume ranges, source fallback, abortable lyric fetching, active line highlighting and smooth scrolling.

Render an intentional empty state when `musicTracks` is empty.

- [x] **Step 4: Run focused tests and verify they pass**

```powershell
node --test tests/ziyeluo-config.test.mjs
```

### Task 4: Replace the homepage module and optimize the layout

**Files:**
- Modify: `XHBlogs/app/page.tsx`

- [x] Replace the Friends card with `HomeMusicPlayer`.
- [x] Make the right column stretch its player and keep the About card compact.
- [x] Preserve mobile full-width layout and `44px` controls.

### Task 5: Verify and deploy

- [x] Run full tests, TypeScript and production build.
- [x] Use a browser with an empty playlist to verify desktop/mobile layout and controls.
- [x] Verify selecting a supported source through unit tests.
- [x] Run a code review, address blockers, merge to `main`, push and verify production.
