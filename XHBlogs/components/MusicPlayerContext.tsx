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
