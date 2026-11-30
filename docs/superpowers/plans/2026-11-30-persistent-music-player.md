# Persistent Site Music Player Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the current track playing across page navigation and show a rotating album-cover floating control outside the homepage.

**Architecture:** Move the existing audio engine and playback state from `HomeMusicPlayer` into a root-level `MusicProvider`. Homepage and expanded-player controls consume the same context, while a route-aware `FloatingMusicPlayer` provides play/pause, reopen and stop-and-remove actions on non-home pages.

**Tech Stack:** Next.js App Router, React context, TypeScript, HTMLAudioElement, Tailwind CSS, Framer Motion, Node tests, Playwright Core

**Spec:** `docs/superpowers/specs/2026-11-30-persistent-music-player-design.md`

## Global Constraints

- Keep playback across Next.js client navigation.
- Keep exactly one persistent `<audio>` element.
- Hide the floating control on `/`.
- Show the floating control on other routes only after playback has started.
- The floating visual is a circular, rotating album cover inspired by NetEase Cloud Music.
- Clicking the album artwork opens the existing expanded player.
- Play/pause from the floating control controls the same audio engine.
- Stop-and-close pauses audio, resets time to zero, hides the control and clears started state.
- Keep FLAC-first and M4A fallback behavior.
- Keep existing lyrics, source error, cover fallback and keyboard accessibility behavior.
- Disable album rotation under `prefers-reduced-motion: reduce`.
- Avoid overlapping the fixed mobile back button at `bottom-24 right-4`.
- Do not add persistence after the browser tab is closed.

---

## File Structure

- `components/MusicPlayerContext.tsx`: Defines the typed context and `useMusicPlayer` hook without importing UI components.
- `components/MusicProvider.tsx`: Owns the single audio element, playback state, global expanded player and stop behavior.
- `components/HomeMusicPlayer.tsx`: Homepage presentation only; consumes provider state and actions.
- `components/FloatingMusicPlayer.tsx`: Route-aware rotating album control with play/pause, reopen and stop actions.
- `components/ExpandedMusicPlayer.tsx`: Existing full player; remains presentation-only and continues receiving provider state.
- `app/layout.tsx`: Mounts `MusicProvider` around all route children.
- `app/globals.css`: Adds floating album rotation and reduced-motion behavior.
- `tests/ziyeluo-config.test.mjs`: Source-contract tests for the provider/consumer split, floating control, route awareness and accessibility.

---

### Task 1: Move playback ownership into a root-level provider

**Files:**
- Create: `XHBlogs/components/MusicPlayerContext.tsx`
- Create: `XHBlogs/components/MusicProvider.tsx`
- Modify: `XHBlogs/components/HomeMusicPlayer.tsx`
- Modify: `XHBlogs/app/layout.tsx`
- Test: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Produces: `MusicProvider({ children }: { children: React.ReactNode })`
- Produces: `MusicPlayerContext` and `useMusicPlayer(): MusicPlayerContextValue` from `MusicPlayerContext.tsx`
- Produces actions: `togglePlayback()`, `switchTrack(direction: -1 | 1)`, `seekTo(time: number)`, `setVolume(volume: number)`, `openExpanded(trigger?: HTMLElement | null)`, `closeExpanded()`, `stopAndClose()`
- Produces state: `currentTrack`, `trackIndex`, `totalTracks`, `isPlaying`, `hasSource`, `sourceReady`, `audioError`, `currentTime`, `duration`, `volume`, `lyrics`, `lyricsStatus`, `activeIndex`, `isExpanded`, `hasStarted`
- Consumes: existing `musicTracks`, source fallback helpers, LRC parsing helpers and `ExpandedMusicPlayer`

- [x] **Step 1: Write the failing provider/consumer test**

Add this test after the existing homepage player test in
`XHBlogs/tests/ziyeluo-config.test.mjs`:

```js
test("keeps the audio engine outside route children", () => {
  const layout = fs.readFileSync(path.join(root, "app", "layout.tsx"), "utf8");
  const contextPath = path.join(
    root,
    "components",
    "MusicPlayerContext.tsx",
  );
  const providerPath = path.join(root, "components", "MusicProvider.tsx");

  assert.ok(fs.existsSync(contextPath));
  assert.ok(fs.existsSync(providerPath));
  const context = fs.readFileSync(contextPath, "utf8");
  const provider = fs.readFileSync(providerPath, "utf8");
  const player = fs.readFileSync(
    path.join(root, "components", "HomeMusicPlayer.tsx"),
    "utf8",
  );

  assert.match(layout, /import MusicProvider/);
  assert.match(layout, /<MusicProvider>[\s\S]*\{children\}[\s\S]*<\/MusicProvider>/);
  assert.match(context, /createContext/);
  assert.match(context, /useMusicPlayer/);
  assert.match(provider, /MusicPlayerContext\.Provider/);
  assert.match(provider, /<audio/);
  assert.match(provider, /ExpandedMusicPlayer/);
  assert.match(provider, /stopAndClose/);
  assert.match(player, /useMusicPlayer/);
  assert.doesNotMatch(player, /<audio/);
  assert.doesNotMatch(player, /setTrackIndex/);
});
```

Update `mounts the focused site shell without deferred services` by removing
`"MusicProvider"` and `"FloatingPlayer"` from its deferred list. The provider
is now an intentional global service.

- [x] **Step 2: Run the focused test and verify failure**

Run:

```powershell
node --test tests/ziyeluo-config.test.mjs
```

Expected: FAIL because `MusicProvider.tsx` does not exist and layout does not
import it.

- [x] **Step 3: Define the provider context contract**

Create `XHBlogs/components/MusicPlayerContext.tsx` with this exported
contract:

```tsx
"use client";

import { createContext, useContext } from "react";

import type { MusicTrack } from "../data/music";
import type { LyricLine } from "../lib/lyrics";

export type LyricsStatus = "loading" | "ready" | "empty" | "error";

export interface MusicPlayerContextValue {
  currentTrack: MusicTrack | undefined;
  trackIndex: number;
  totalTracks: number;
  isPlaying: boolean;
  hasSource: boolean;
  sourceReady: boolean;
  audioError: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  lyrics: LyricLine[];
  lyricsStatus: LyricsStatus;
  activeIndex: number;
  isExpanded: boolean;
  hasStarted: boolean;
  togglePlayback: () => void;
  switchTrack: (direction: -1 | 1) => void;
  seekTo: (time: number) => void;
  setVolume: (volume: number) => void;
  openExpanded: (trigger?: HTMLElement | null) => void;
  closeExpanded: () => void;
  stopAndClose: () => void;
}

export const MusicPlayerContext =
  createContext<MusicPlayerContextValue | null>(null);

export function useMusicPlayer() {
  const context = useContext(MusicPlayerContext);
  if (!context) {
    throw new Error("useMusicPlayer must be used within MusicProvider");
  }
  return context;
}
```

- [x] **Step 4: Move the current playback implementation into the provider**

Create `MusicProvider.tsx`, import the typed context from
`./MusicPlayerContext`, and implement the provider there:

```tsx
import {
  MusicPlayerContext,
  type MusicPlayerContextValue,
} from "./MusicPlayerContext";
```

Move the existing audio/state code from `HomeMusicPlayer` into
`MusicProvider`, preserving these exact behaviors:

```tsx
const [hasStarted, setHasStarted] = useState(false);
const expandedTriggerRef = useRef<HTMLElement | null>(null);

const openExpanded = useCallback((trigger?: HTMLElement | null) => {
  expandedTriggerRef.current = trigger ?? null;
  setIsExpanded(true);
}, []);

const closeExpanded = useCallback(() => {
  setIsExpanded(false);
  window.requestAnimationFrame(() => {
    if (expandedTriggerRef.current?.isConnected) {
      expandedTriggerRef.current.focus();
    }
  });
}, []);

const stopAndClose = useCallback(() => {
  wantsPlayback.current = false;
  const audio = audioRef.current;
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
  setIsPlaying(false);
  setCurrentTime(0);
  setIsExpanded(false);
  setHasStarted(false);
}, []);

const togglePlayback = () => {
  const audio = audioRef.current;
  if (!audio || !selectedSource) return;
  if (audio.paused) {
    wantsPlayback.current = true;
    setHasStarted(true);
    void audio.play().catch(handleAudioError);
  } else {
    wantsPlayback.current = false;
    audio.pause();
  }
};
```

Keep the existing source fallback, audio loading, lyrics fetching, body
scroll lock and Escape handling inside this provider. Render the single audio
element and the global expanded player here:

```tsx
const value: MusicPlayerContextValue = {
  currentTrack,
  trackIndex,
  totalTracks: musicTracks.length,
  isPlaying,
  hasSource: Boolean(selectedSource),
  sourceReady,
  audioError,
  currentTime,
  duration,
  volume,
  lyrics,
  lyricsStatus,
  activeIndex,
  isExpanded,
  hasStarted,
  togglePlayback,
  switchTrack,
  seekTo,
  setVolume,
  openExpanded,
  closeExpanded,
  stopAndClose,
};

return (
  <MusicPlayerContext.Provider value={value}>
    {children}
    <audio
      ref={audioRef}
      preload="metadata"
      onTimeUpdate={(event) =>
        setCurrentTime(event.currentTarget.currentTime)
      }
      onLoadedMetadata={(event) =>
        setDuration(event.currentTarget.duration)
      }
      onPlay={() => {
        setHasStarted(true);
        setIsPlaying(true);
      }}
      onPause={() => setIsPlaying(false)}
      onEnded={handleEnded}
      onError={handleAudioError}
    />
    <AnimatePresence>
      {isExpanded && currentTrack && (
        <ExpandedMusicPlayer
          track={currentTrack}
          lyrics={lyrics}
          activeIndex={activeIndex}
          lyricsStatus={lyricsStatus}
          hasSource={Boolean(selectedSource)}
          sourceReady={sourceReady}
          audioError={audioError}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          volume={volume}
          hasMultipleTracks={musicTracks.length > 1}
          onClose={closeExpanded}
          onTogglePlayback={togglePlayback}
          onPrevious={() => switchTrack(-1)}
          onNext={() => switchTrack(1)}
          onSeek={seekTo}
          onVolume={setVolume}
        />
      )}
    </AnimatePresence>
  </MusicPlayerContext.Provider>
);
```

- [x] **Step 5: Refactor HomeMusicPlayer to consume provider state**

Delete local playback state, audio effects, lyrics effects and the local
expanded-player state from `HomeMusicPlayer`. Start the component with:

```tsx
const {
  currentTrack,
  trackIndex,
  totalTracks,
  isPlaying,
  hasSource,
  sourceReady,
  audioError,
  currentTime,
  duration,
  volume,
  lyrics,
  lyricsStatus,
  activeIndex,
  togglePlayback,
  switchTrack,
  seekTo,
  setVolume,
  openExpanded,
} = useMusicPlayer();
```

Import the hook from `./MusicPlayerContext`.

Every expand button uses:

```tsx
onClick={(event) => openExpanded(event.currentTarget)}
```

Replace `musicTracks.length` with `totalTracks`, `selectedSource` checks with
`hasSource`, and remove the local `<AnimatePresence>` / `<ExpandedMusicPlayer>`
block. Keep the compact homepage card and all visible controls.

- [x] **Step 6: Mount the provider in the root layout**

Wrap the existing site shell in `app/layout.tsx`:

```tsx
<ThemeProvider>
  <MusicProvider>
    <ResponsiveBackground />
    <SplashScreen />
    <div
      id="app-mount-root"
      className="relative z-10 flex min-h-screen flex-col"
    >
      {children}
    </div>
    <div className="desktop:hidden">
      <MobileBackButton />
    </div>
  </MusicProvider>
</ThemeProvider>
```

- [x] **Step 7: Run focused and full checks**

Run:

```powershell
node --test tests/ziyeluo-config.test.mjs tests/music.test.mjs tests/lyrics.test.mjs
$env:CI='true'; pnpm exec tsc --noEmit
```

Expected: all focused tests pass and TypeScript reports no errors.

- [x] **Step 8: Verify audio persistence without the floating UI**

With the dev server running at `http://localhost:3010`:

```powershell
node --input-type=module -e "import { chromium } from 'playwright-core'; const browser=await chromium.launch({channel:'msedge',headless:true}); const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}); await page.goto('http://localhost:3010/',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'播放',exact:true}).click(); await page.waitForTimeout(1800); const before=await page.locator('audio').evaluate(el=>el.currentTime); await page.getByRole('link',{name:'归档',exact:true}).click(); await page.waitForURL('**/timeline/**'); await page.waitForTimeout(1500); const result=await page.locator('audio').evaluate(el=>({count:document.querySelectorAll('audio').length,paused:el.paused,currentTime:el.currentTime})); console.log(JSON.stringify({before,...result})); await browser.close();"
```

Expected: `count` is `1`, `paused` is `false`, and `currentTime` continues
increasing after navigation.

- [x] **Step 9: Commit**

```powershell
git add XHBlogs/app/layout.tsx XHBlogs/components/MusicPlayerContext.tsx XHBlogs/components/MusicProvider.tsx XHBlogs/components/HomeMusicPlayer.tsx XHBlogs/tests/ziyeluo-config.test.mjs
git commit -m "feat: persist music playback across routes"
```

---

### Task 2: Add the rotating album floating control

**Files:**
- Create: `XHBlogs/components/FloatingMusicPlayer.tsx`
- Modify: `XHBlogs/components/MusicProvider.tsx`
- Modify: `XHBlogs/app/globals.css`
- Test: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Consumes: `useMusicPlayer()` from `./MusicPlayerContext`, created in Task 1
- Consumes: `usePathname()` from `next/navigation`
- Produces: floating album button with accessible name matching `打开播放器`
- Produces: play/pause button named `暂停悬浮播放` or `继续悬浮播放`
- Produces: stop button named `停止播放并关闭悬浮球`
- Produces CSS class: `music-floating-cover`

- [x] **Step 1: Write the failing floating-control test**

Add:

```js
test("adds a rotating album control outside the homepage", () => {
  const floatingPath = path.join(
    root,
    "components",
    "FloatingMusicPlayer.tsx",
  );
  const provider = fs.readFileSync(
    path.join(root, "components", "MusicProvider.tsx"),
    "utf8",
  );
  const styles = fs.readFileSync(
    path.join(root, "app", "globals.css"),
    "utf8",
  );

  assert.ok(fs.existsSync(floatingPath));
  const floating = fs.readFileSync(floatingPath, "utf8");
  assert.match(floating, /usePathname/);
  assert.match(floating, /pathname\s*===\s*["']\/["']/);
  assert.match(floating, /hasStarted/);
  assert.match(floating, /打开播放器/);
  assert.match(floating, /暂停悬浮播放/);
  assert.match(floating, /继续悬浮播放/);
  assert.match(floating, /停止播放并关闭悬浮球/);
  assert.match(floating, /stopAndClose/);
  assert.match(floating, /music-floating-cover/);
  assert.match(provider, /FloatingMusicPlayer/);
  assert.match(styles, /\.music-floating-cover\s*\{/);
  assert.match(styles, /@keyframes music-floating-cover-spin/);
  assert.match(
    styles,
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.music-floating-cover\s*\{[\s\S]*animation:\s*none/,
  );
});
```

- [x] **Step 2: Run the focused test and verify failure**

Run:

```powershell
node --test tests/ziyeluo-config.test.mjs
```

Expected: FAIL because `FloatingMusicPlayer.tsx` does not exist.

- [x] **Step 3: Implement the floating control**

Create `XHBlogs/components/FloatingMusicPlayer.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { Pause, Play, X } from "lucide-react";
import { usePathname } from "next/navigation";

import { siteConfig } from "../siteConfig";
import { useMusicPlayer } from "./MusicPlayerContext";

export default function FloatingMusicPlayer() {
  const pathname = usePathname();
  const {
    currentTrack,
    isPlaying,
    hasStarted,
    openExpanded,
    togglePlayback,
    stopAndClose,
  } = useMusicPlayer();
  const [coverFailed, setCoverFailed] = useState(false);
  const coverUrl = coverFailed
    ? siteConfig.defaultPostCover
    : currentTrack?.coverUrl ?? siteConfig.defaultPostCover;

  useEffect(() => {
    setCoverFailed(false);
  }, [currentTrack?.coverUrl]);

  if (
    !currentTrack ||
    !hasStarted ||
    pathname === "/"
  ) {
    return null;
  }

  return (
    <div
      aria-label="跨页面音乐控制"
      className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+10rem)] z-[180] h-20 w-20 desktop:bottom-8"
    >
      <button
        type="button"
        aria-label={`打开播放器：${currentTrack.title} - ${currentTrack.artist}`}
        onClick={(event) => openExpanded(event.currentTarget)}
        className="group h-16 w-16 overflow-hidden rounded-full border border-white/20 bg-[#151611] shadow-[0_16px_40px_rgba(0,0,0,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200"
      >
        <span
          className={`block h-full w-full overflow-hidden rounded-full ${
            isPlaying ? "music-floating-cover" : ""
          }`}
        >
          <img
            src={coverUrl}
            alt=""
            onError={() => setCoverFailed(true)}
            className="h-full w-full object-cover"
          />
        </span>
      </button>

      <button
        type="button"
        aria-label={isPlaying ? "暂停悬浮播放" : "继续悬浮播放"}
        onClick={togglePlayback}
        className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-black/30 bg-amber-200 text-[#171812] shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {isPlaying ? (
          <Pause aria-hidden="true" className="h-4 w-4 fill-current" />
        ) : (
          <Play aria-hidden="true" className="h-4 w-4 fill-current" />
        )}
      </button>

      <button
        type="button"
        aria-label="停止播放并关闭悬浮球"
        onClick={stopAndClose}
        className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-[#171812]/90 text-slate-200 shadow-lg transition hover:bg-[#8f3434] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <X aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
```

- [x] **Step 4: Render the floating control from the provider**

Import and render it after the global expanded player:

```tsx
import FloatingMusicPlayer from "./FloatingMusicPlayer";

// Inside MusicPlayerContext.Provider, after AnimatePresence:
<FloatingMusicPlayer />
```

This keeps the component inside the context provider and lets it survive all
route children.

- [x] **Step 5: Add rotation CSS and reduced-motion handling**

Add to `XHBlogs/app/globals.css`:

```css
.music-floating-cover {
  animation: music-floating-cover-spin 16s linear infinite;
  transform-origin: center;
}

@keyframes music-floating-cover-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .music-floating-cover {
    animation: none;
  }
}
```

- [x] **Step 6: Run focused and full checks**

Run:

```powershell
node --test tests/ziyeluo-config.test.mjs
$env:CI='true'; pnpm test
$env:CI='true'; pnpm exec tsc --noEmit
```

Expected: all 139+ tests pass and TypeScript reports no errors.

- [x] **Step 7: Verify floating behavior on desktop**

Run the dev server and then:

```powershell
node --input-type=module -e "import { chromium } from 'playwright-core'; const browser=await chromium.launch({channel:'msedge',headless:true}); const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}); const errors=[]; page.on('pageerror',e=>errors.push(e.message)); await page.goto('http://localhost:3010/',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'播放',exact:true}).click(); await page.waitForTimeout(1500); await page.getByRole('link',{name:'归档',exact:true}).click(); await page.waitForURL('**/timeline/**'); const floating=page.getByRole('button',{name:/打开播放器：/}); await floating.waitFor(); const before=await page.locator('audio').evaluate(el=>({count:document.querySelectorAll('audio').length,paused:el.paused,currentTime:el.currentTime})); await page.getByRole('button',{name:'暂停悬浮播放'}).click(); const paused=await page.locator('audio').evaluate(el=>el.paused); await page.getByRole('button',{name:'继续悬浮播放'}).click(); await floating.click(); const opened=await page.getByRole('dialog',{name:'播放器'}).isVisible(); await page.keyboard.press('Escape'); await page.getByRole('button',{name:'停止播放并关闭悬浮球'}).click(); const stopped=await page.locator('audio').evaluate(el=>({paused:el.paused,currentTime:el.currentTime})); console.log(JSON.stringify({before,paused,opened,stopped,floatingCount:await page.getByRole('button',{name:/打开播放器：/}).count(),errors})); await browser.close();"
```

Expected: exactly one audio element, music continues, pause/resume works,
the dialog opens, stop resets time to zero and the floating control count is
zero.

- [x] **Step 8: Verify mobile navigation and collision avoidance**

Use the mobile navigation overlay so this is a client-side route transition:

```powershell
node --input-type=module -e "import { chromium } from 'playwright-core'; const browser=await chromium.launch({channel:'msedge',headless:true}); const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}); const page=await context.newPage(); await page.goto('http://localhost:3010/',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'播放',exact:true}).click(); await page.waitForTimeout(1200); await page.getByRole('button',{name:'打开导航'}).click(); await page.getByRole('link',{name:'归档',exact:true}).click(); await page.waitForURL('**/timeline/**'); const floating=page.getByRole('button',{name:/打开播放器：/}); await floating.waitFor(); const floatingBox=await floating.locator('..').boundingBox(); const backBox=await page.locator('button[title=\"返回上一页\"]').boundingBox(); const overlaps=Boolean(floatingBox&&backBox&&!(floatingBox.x+floatingBox.width<=backBox.x||backBox.x+backBox.width<=floatingBox.x||floatingBox.y+floatingBox.height<=backBox.y||backBox.y+backBox.height<=floatingBox.y)); await page.screenshot({path:'C:/Users/ABANDON/AppData/Local/Temp/persistent-player-mobile.png'}); console.log(JSON.stringify({floatingBox,backBox,overlaps,paused:await page.locator('audio').evaluate(el=>el.paused)})); await browser.close();"
```

Expected: `overlaps` is `false` and audio remains unpaused.

- [x] **Step 9: Commit**

```powershell
git add XHBlogs/components/FloatingMusicPlayer.tsx XHBlogs/components/MusicProvider.tsx XHBlogs/app/globals.css XHBlogs/tests/ziyeluo-config.test.mjs
git commit -m "feat: add floating album player"
```

---

### Task 3: Full regression, review and production rollout

**Files:**
- Verify: `XHBlogs/components/MusicPlayerContext.tsx`
- Verify: `XHBlogs/components/MusicProvider.tsx`
- Verify: `XHBlogs/components/HomeMusicPlayer.tsx`
- Verify: `XHBlogs/components/FloatingMusicPlayer.tsx`
- Verify: `XHBlogs/app/layout.tsx`
- Verify: `XHBlogs/app/globals.css`
- Verify: `XHBlogs/tests/ziyeluo-config.test.mjs`

**Interfaces:**
- Consumes all Task 1 and Task 2 deliverables.
- Produces a production build and verified GitHub Pages deployment.

- [x] **Step 1: Run the full verification suite**

```powershell
$env:CI='true'; pnpm test
$env:CI='true'; pnpm exec tsc --noEmit
$env:CI='true'; pnpm build
```

Expected: all tests pass, TypeScript exits `0`, and Next.js generates all
static routes successfully.

- [x] **Step 2: Verify the stop-and-remove edge case**

After stopping from the floating control, navigate to another page and verify:

```powershell
node --input-type=module -e "import { chromium } from 'playwright-core'; const browser=await chromium.launch({channel:'msedge',headless:true}); const page=await browser.newPage({viewport:{width:1200,height:900}}); await page.goto('http://localhost:3010/',{waitUntil:'networkidle'}); await page.getByRole('button',{name:'播放',exact:true}).click(); await page.waitForTimeout(800); await page.getByRole('link',{name:'归档',exact:true}).click(); await page.waitForURL('**/timeline/**'); await page.getByRole('button',{name:'停止播放并关闭悬浮球'}).click(); await page.getByRole('link',{name:'关于',exact:true}).click(); await page.waitForURL('**/about/**'); console.log(JSON.stringify({floatingCount:await page.getByRole('button',{name:/打开播放器：/}).count(),audio:await page.locator('audio').evaluate(el=>({paused:el.paused,currentTime:el.currentTime}))})); await browser.close();"
```

Expected: floating count is `0`, audio is paused and current time is `0`.

- [x] **Step 3: Request independent code review**

Use the Superpowers code-review template with:

- Base: commit before Task 1
- Head: commit after Task 2
- Requirements: `docs/superpowers/specs/2026-11-30-persistent-music-player-design.md`

Fix every Critical and Important issue before deployment.

- [x] **Step 4: Re-run verification after review fixes**

```powershell
$env:CI='true'; pnpm test
$env:CI='true'; pnpm exec tsc --noEmit
$env:CI='true'; pnpm build
```

Expected: all commands succeed on the exact tree being deployed.

- [x] **Step 5: Deploy**

Merge the feature branch into `main`, run the merged-tree verification, then:

```powershell
$env:HTTP_PROXY='http://127.0.0.1:7897'
$env:HTTPS_PROXY='http://127.0.0.1:7897'
git push origin main
```

Wait for the GitHub Pages workflow for the final `main` SHA to complete with
`conclusion: success`.

- [x] **Step 6: Verify production**

Open `https://wakaba.cc/`, start playback, navigate to the archive, and confirm:

- audio continues without a reload
- exactly one `<audio>` element exists
- rotating album artwork appears
- pause/resume works
- album artwork reopens the full player
- stop-and-close resets and removes the control
- no console errors

Save desktop and mobile production screenshots.

- [x] **Step 7: Commit any final verification documentation**

```powershell
git add docs/superpowers/plans/2026-11-30-persistent-music-player.md
git commit -m "docs: mark persistent player rollout complete"
```

## Verification Results

- `pnpm test`: 140/140 passing.
- `pnpm exec tsc --noEmit`: exit 0.
- `pnpm build`: compiled successfully and generated all 20 static pages.
- `pnpm test:player`: client-side navigation, one persistent audio element,
  pause/resume, expanded-player reopen, hidden floating control under the
  expanded player, stop-and-reset, and M4A fallback all passed.
- GitHub Pages workflow for commit `0ff25ff`: build and deploy succeeded.
- Production `https://wakaba.cc/`: desktop and mobile playback continued
  after navigating to the archive, floating controls worked, and M4A
  fallback played with no browser console errors.
