# Expanded Music Player Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a NetEase-inspired expanded playback view while keeping a compact homepage player, and publish the supplied FLAC/LRC as the first track.

**Architecture:** Reuse the current audio state owner in `HomeMusicPlayer`. Extract the expanded visual layer into a dedicated dialog component and share the compact player as its entry point. Store the song under `public` for the first release.

**Tech Stack:** Next.js, React, TypeScript, HTMLAudioElement, Framer Motion, Tailwind CSS, Node tests, Playwright Core

**Spec:** `docs/superpowers/specs/2026-11-29-homepage-music-player-design.md`

## Global Constraints

- Keep the compact player and all existing playback behavior.
- Add an expanded dialog inspired by NetEase Cloud Music without copying its branding.
- Expanded desktop layout: vinyl artwork on the left, lyrics on the right, playback controls fixed at the bottom.
- Mobile layout: cover above lyrics, controls remain reachable.
- Clicking the cover/title opens the dialog; close button, backdrop and Escape close it.
- Lock page scrolling while the dialog is open.
- Use the supplied FLAC and LRC as the first track.
- Extract embedded cover art from FLAC if available.
- Keep FLAC-first source fallback and all prior tests.
- Run full tests, TypeScript, production build, real FLAC playback verification, review and deployment.

---

### Task 1: Add first track assets and configuration

**Files:**
- Create: `XHBlogs/public/music/mist-in-the-fog.flac`
- Create: `XHBlogs/public/lyrics/mist-in-the-fog.lrc`
- Create: `XHBlogs/public/images/music/mist-in-the-fog.webp`
- Modify: `XHBlogs/data/music.ts`

**Interfaces:**
- Produces: one configured `MusicTrack` with FLAC source, LRC and embedded artwork.

- [x] Copy the supplied FLAC and LRC into stable ASCII asset paths.
- [x] Extract the FLAC embedded JPEG cover and convert it to WebP.
- [x] Add the track title, artist, cover, lyrics and FLAC source to `musicTracks`.

### Task 2: Add the expanded player dialog

**Files:**
- Create: `XHBlogs/components/ExpandedMusicPlayer.tsx`
- Modify: `XHBlogs/components/HomeMusicPlayer.tsx`
- Modify: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Consumes: track metadata, playback state, lyrics, active lyric line and event handlers.
- Produces: `ExpandedMusicPlayer` dialog with a responsive stage and bottom control bar.

- [x] **Step 1: Write failing source-contract tests**

Assert that:

```js
assert.match(player, /ExpandedMusicPlayer/);
assert.match(expanded, /role="dialog"/);
assert.match(expanded, /aria-modal="true"/);
assert.match(expanded, /aria-label="展开播放器"/);
assert.match(expanded, /aria-label="关闭播放器"/);
assert.match(expanded, /Vinyl/);
assert.match(expanded, /lyrics/);
```

- [x] **Step 2: Run focused tests and verify failure**

```powershell
node --test tests/ziyeluo-config.test.mjs
```

- [x] **Step 3: Implement the dialog component**

Render a fixed full-window backdrop with:

- blurred cover background
- large vinyl disc and tonearm on the left
- title, artist and scrolling lyrics on the right
- fixed bottom bar with progress, playback controls and volume
- accessible close behavior

- [x] **Step 4: Connect the compact card**

Make the compact cover/title an explicit expand button. Own `isExpanded` in `HomeMusicPlayer`, pause only when requested by normal controls, lock body scrolling while open and close on Escape/backdrop.

- [x] **Step 5: Re-run focused tests**

```powershell
node --test tests/ziyeluo-config.test.mjs
```

### Task 3: Verify real behavior and layout

- [x] Run full tests, TypeScript and production build.
- [x] In Chromium, open the expansion, play FLAC, verify `206 Partial Content`, advancing time and lyric highlight.
- [x] Verify desktop and mobile screenshots.
- [x] Verify Escape, close button and backdrop close behavior.
- [x] Run an independent code review and fix blockers.
- [x] Generate and verify a lightweight M4A fallback for browsers that cannot play FLAC.

### Task 4: Deploy

- [x] Commit, merge to `main`, push and confirm GitHub Pages deployment.
- [x] Verify the production homepage with the new player and song.
