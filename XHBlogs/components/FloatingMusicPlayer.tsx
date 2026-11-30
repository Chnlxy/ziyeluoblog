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
    isExpanded,
    hasStarted,
    audioError,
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

  if (!currentTrack || !hasStarted || isExpanded || pathname === "/") {
    return null;
  }

  return (
    <div
      role="group"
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
      {audioError && (
        <span
          role="status"
          aria-label="音频播放失败"
          title="音频播放失败"
          className="absolute left-0 top-0 flex h-5 w-5 items-center justify-center rounded-full border border-black/40 bg-rose-500 text-[10px] font-black text-white shadow-lg"
        >
          !
        </span>
      )}
    </div>
  );
}
