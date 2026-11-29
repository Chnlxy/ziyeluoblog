"use client";

import { useEffect, useRef, useState } from "react";
import {
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from "lucide-react";
import { motion } from "framer-motion";

import type { MusicTrack } from "../data/music";
import type { LyricLine } from "../lib/lyrics";
import { siteConfig } from "../siteConfig";
import MusicLyrics from "./MusicLyrics";

function formatTime(value: number) {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  return `${Math.floor(value / 60)}:${String(
    Math.floor(value % 60),
  ).padStart(2, "0")}`;
}

export default function ExpandedMusicPlayer({
  track,
  lyrics,
  activeIndex,
  lyricsStatus,
  hasSource,
  sourceReady,
  audioError,
  isPlaying,
  currentTime,
  duration,
  volume,
  hasMultipleTracks,
  onClose,
  onTogglePlayback,
  onPrevious,
  onNext,
  onSeek,
  onVolume,
}: {
  track: MusicTrack;
  lyrics: LyricLine[];
  activeIndex: number;
  lyricsStatus: "loading" | "ready" | "empty" | "error";
  hasSource: boolean;
  sourceReady: boolean;
  audioError: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  hasMultipleTracks: boolean;
  onClose: () => void;
  onTogglePlayback: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolume: (volume: number) => void;
}) {
  const progressMax = Number.isFinite(duration) ? duration : 0;
  const dialogRef = useRef<HTMLElement>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const coverUrl = coverFailed
    ? siteConfig.defaultPostCover
    : track.coverUrl;

  useEffect(() => {
    setCoverFailed(false);
  }, [track.coverUrl]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusableElements.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusableElements[0];
      const last = focusableElements.at(-1);
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        first?.focus();
      }
    };

    dialog.addEventListener("keydown", handleKeyDown);
    return () => dialog.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/78 p-0 backdrop-blur-xl sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="播放器"
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.96, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.25 }}
        className="relative flex h-full w-full flex-col overflow-hidden bg-[#151611]/96 shadow-[0_30px_100px_rgba(0,0,0,0.7)] sm:h-[min(780px,92vh)] sm:w-[min(1120px,94vw)] sm:rounded-[30px] sm:border sm:border-white/10"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={coverUrl}
            alt=""
            onError={() => setCoverFailed(true)}
            className="h-full w-full scale-125 object-cover opacity-[0.14] blur-3xl saturate-75"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#20211a]/75 via-[#141510]/88 to-[#0d0e0b]" />
        </div>

        <button
          type="button"
          autoFocus
          aria-label="关闭播放器"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/25 text-slate-300 backdrop-blur-md transition hover:bg-white/10 hover:text-white sm:right-6 sm:top-5"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>

        <div className="relative z-10 grid min-h-0 flex-1 grid-cols-1 overflow-y-auto px-6 pb-48 pt-14 md:grid-cols-[minmax(300px,0.9fr)_minmax(360px,1.1fr)] md:gap-10 md:px-10 md:pb-36 md:pt-16 lg:gap-16">
          <div className="flex min-h-[290px] items-center justify-center md:min-h-0">
            <div
              data-vinyl
              aria-label="Vinyl artwork"
              className="relative aspect-square w-[min(74vw,390px)] md:w-[min(34vw,430px)]"
            >
              <div className="absolute inset-0 rounded-full border border-white/10 bg-[radial-gradient(circle_at_42%_38%,#33342f_0%,#181915_34%,#070806_72%)] shadow-[0_35px_80px_rgba(0,0,0,0.55),inset_0_0_45px_rgba(255,255,255,0.025)]">
                <div className="absolute inset-[6%] rounded-full border border-white/5 bg-[repeating-radial-gradient(circle_at_center,transparent_0_4px,rgba(255,255,255,0.025)_5px,transparent_6px_9px)]" />
                <div className="absolute inset-[21%] overflow-hidden rounded-full border-4 border-black/70 shadow-[0_0_0_1px_rgba(255,255,255,0.08),inset_0_0_28px_rgba(0,0,0,0.35)]">
                  <img
                    src={coverUrl}
                    alt={`${track.title} 封面`}
                    onError={() => setCoverFailed(true)}
                    className={`h-full w-full object-cover ${
                      isPlaying
                        ? "animate-spin [animation-duration:20s]"
                        : ""
                    }`}
                  />
                  <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black/60 bg-[#d8c96f]" />
                </div>
              </div>

              <div className="absolute right-[1%] top-[-4%] h-[51%] w-3 origin-top rotate-[24deg] rounded-full bg-gradient-to-b from-slate-200 via-slate-400 to-slate-700 shadow-xl">
                <span className="absolute -top-4 left-1/2 h-7 w-7 -translate-x-1/2 rounded-full border-[5px] border-slate-200 bg-[#1b1c17] shadow-lg" />
                <span className="absolute -bottom-2 left-1/2 h-6 w-8 -translate-x-1/2 rotate-[-5deg] rounded bg-slate-300 shadow-lg" />
              </div>
            </div>
          </div>

          <div className="mt-8 flex min-h-[360px] min-w-0 flex-col md:mt-0 md:min-h-0">
            <div className="px-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-amber-200/75">
                Now Playing
              </p>
              <h2 className="mt-3 text-2xl font-black leading-tight text-white md:text-3xl">
                {track.title}
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                歌手：{track.artist}
              </p>
            </div>

            <div className="mt-5 flex items-center gap-2 border-b border-white/8 pb-3 text-xs">
              <span className="rounded-full bg-white/8 px-3 py-1.5 font-bold text-slate-100">
                歌词
              </span>
              <span className="px-3 py-1.5 text-slate-600">纯音乐</span>
            </div>

            <div className="mt-2 min-h-[260px] flex-1 md:min-h-0">
              <MusicLyrics
                variant="expanded"
                lines={lyrics}
                activeIndex={activeIndex}
                status={lyricsStatus}
                hasSource={hasSource}
                sourceReady={sourceReady}
                audioError={audioError}
              />
            </div>
          </div>
        </div>

        <footer className="absolute inset-x-0 bottom-0 z-20 border-t border-white/8 bg-[#0e0f0c]/88 px-5 pb-4 pt-3 backdrop-blur-2xl sm:px-8">
          <input
            aria-label="播放进度"
            type="range"
            min="0"
            max={progressMax || 1}
            step="0.1"
            value={Math.min(currentTime, progressMax || 1)}
            disabled={!hasSource || !duration}
            onChange={(event) => onSeek(Number(event.target.value))}
            className="h-1 w-full accent-amber-200"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>

          <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="hidden min-w-0 items-center gap-3 sm:flex">
              <img
                src={coverUrl}
                alt=""
                onError={() => setCoverFailed(true)}
                className="h-10 w-10 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-100">
                  {track.title}
                </p>
                <p className="truncate text-[10px] text-slate-500">
                  {track.artist}
                </p>
              </div>
            </div>

            <div className="col-start-2 flex items-center gap-2">
              <button
                type="button"
                aria-label="上一首"
                onClick={onPrevious}
                disabled={!hasMultipleTracks}
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/8 disabled:opacity-30"
              >
                <SkipBack aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? "暂停" : "播放"}
                onClick={onTogglePlayback}
                disabled={!hasSource}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-950 shadow-xl transition hover:scale-105 disabled:opacity-40"
              >
                {isPlaying ? (
                  <Pause aria-hidden="true" className="h-5 w-5 fill-current" />
                ) : (
                  <Play aria-hidden="true" className="h-5 w-5 fill-current" />
                )}
              </button>
              <button
                type="button"
                aria-label="下一首"
                onClick={onNext}
                disabled={!hasMultipleTracks}
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/8 disabled:opacity-30"
              >
                <SkipForward aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <div className="col-start-3 flex items-center justify-end gap-3 text-slate-500">
              <ListMusic aria-hidden="true" className="hidden h-5 w-5 sm:block" />
              <Volume2 aria-hidden="true" className="h-4 w-4" />
              <input
                aria-label="音量"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(event) => onVolume(Number(event.target.value))}
                className="hidden h-1 w-24 accent-amber-200 sm:block"
              />
            </div>
          </div>
        </footer>
      </motion.section>
    </motion.div>
  );
}
