# Persistent Site Music Player Design

## Goal

Keep music playing while visitors navigate between pages and provide a
compact, album-art floating control outside the homepage.

The floating control should feel related to NetEase Cloud Music: a
rotating circular album cover with simple playback controls and a way
to stop playback and remove the floating control.

## Scope

- Persist playback across client-side route navigation.
- Keep the existing homepage card and expanded player.
- Add a floating album-art control on every non-home page after playback
  has started.
- Preserve track, playback time, play/pause state, volume and lyric state.
- Add an explicit stop-and-close action.
- Keep the feature accessible and responsive.

This change does not add playlists, queue management, persistent storage,
or background playback after the website itself is closed.

## Architecture

### Persistent audio owner

Create `components/MusicProvider.tsx` as a client component mounted near
the root of `app/layout.tsx`. It owns the single `<audio>` element and all
mutable playback state currently held by `HomeMusicPlayer`.

The provider exposes a typed context containing:

- current track and track index
- playable sources and source fallback state
- playing, current time and duration
- volume, lyrics and lyric status
- audio/source errors
- expanded-player visibility
- whether playback has been started
- actions for play/pause, seek, volume, previous/next, expand/close and
  stop-and-close

The provider renders the one persistent `<audio>` element. Page and
overlay components consume context and render controls only.

### UI components

- `HomeMusicPlayer` becomes the homepage presentation of provider state.
- `ExpandedMusicPlayer` remains the full-screen player and is rendered by
  the provider so it also works from non-home routes.
- `FloatingMusicPlayer` is a client component that reads provider state and
  renders the circular album control outside the homepage.
- `app/layout.tsx` mounts `MusicProvider` inside the theme provider and
  outside route children.

### Route awareness

`FloatingMusicPlayer` uses `usePathname()`.

It is hidden on `/` because the homepage already has a full compact card.
It becomes visible on other routes only after playback has started once.
Navigating back to `/` hides the floating control while playback continues.

The provider remains mounted through Next.js client navigation, so changing
routes does not recreate or unmount the audio element.

## Floating Control

The default position is fixed at the lower-right with safe-area spacing.
It must not cover the mobile back button or footer controls.

Visual states:

- paused: static circular album cover with a play affordance
- playing: circular album cover rotates continuously
- source error: album cover remains visible with an error indication

Interactions:

- clicking the album artwork opens the expanded player
- a clearly labeled play/pause button toggles playback
- a clearly labeled close button stops playback, resets the current time,
  marks the player inactive and removes the floating control
- keyboard focus states are visible
- reduced-motion preference disables the continuous rotation

The floating control includes track title and artist in an accessible name,
but the visible presentation stays compact.

## Playback Behavior

- Audio continues during client-side navigation.
- Stop-and-close pauses audio and resets current time to zero.
- After stop-and-close, the floating control does not appear when changing
  routes until playback is started again.
- Closing only the expanded player does not stop playback.
- Existing FLAC-first, M4A fallback behavior remains unchanged.
- If the audio source fails after fallback attempts are exhausted, playback
  stops and the existing error state is shown.
- Volume, current track and seek position update consistently across all UI
  surfaces.

## Accessibility

- Playback controls have explicit Chinese accessible labels.
- The floating album artwork is exposed as a button that opens the player.
- Stop-and-close has an accessible label explaining that it stops playback.
- Focus remains visible and focus order is logical.
- Rotation is disabled when `prefers-reduced-motion: reduce` is active.
- The floating control does not trap focus.
- Existing expanded-player focus trap and focus restoration remain intact.

## Error Handling

- The provider preserves the existing source fallback chain.
- Lyrics load failures continue to be represented by the existing status
  states without interrupting audio.
- Cover-load failure falls back to `siteConfig.defaultPostCover` in both the
  homepage and expanded views.
- The floating control itself uses the same resolved cover fallback.
- Stop-and-close clears pending playback intent so a delayed `canplay`
  event cannot restart music.

## Testing

Automated tests must cover:

- provider-owned persistent audio and context interface
- no duplicate audio element across route changes
- homepage and expanded player consuming shared state
- floating control hidden on `/`, visible after playback on other routes
- play/pause from the floating control
- opening the expanded player from the floating control
- stop-and-close pausing, resetting and removing the floating control
- state restoration when returning to `/`
- reduced-motion CSS behavior
- existing FLAC/M4A source and lyric tests

Browser verification must cover:

- playing from the homepage
- navigating to an article or archive while hearing uninterrupted audio
- pausing and resuming from the floating cover
- reopening the expanded player from the floating control
- closing the floating control and confirming audio stopped
- desktop and mobile layouts
- no duplicate `<audio>` elements and no console errors

## Acceptance Criteria

- Music continues seamlessly when navigating between site pages.
- A rotating album-art floating control appears after playback starts.
- The floating control can pause/resume and reopen the expanded player.
- Stop-and-close stops music and removes the control.
- Playback state remains synchronized across homepage, expanded player and
  floating control.
- Existing playback, fallback, lyrics and accessibility behavior does not
  regress.
