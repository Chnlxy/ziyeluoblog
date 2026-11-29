"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Maximize2,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
} from "lucide-react";
import { AnimatePresence } from "framer-motion";

import { musicTracks } from "../data/music";
import {
  activeLyricIndex,
  parseLrc,
  type LyricLine,
} from "../lib/lyrics";
import {
  supportedMusicSources,
  type MusicSource,
} from "../lib/music";
import { siteConfig } from "../siteConfig";
import ExpandedMusicPlayer from "./ExpandedMusicPlayer";
import MusicLyrics from "./MusicLyrics";

function formatTime(value: number) {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function canPlayBrowserAudio(type: string) {
  if (typeof document === "undefined") return "";
  return document.createElement("audio").canPlayType(type);
}

export default function HomeMusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const wantsPlayback = useRef(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [sourceAttemptIndex, setSourceAttemptIndex] = useState(0);
  const [playableSources, setPlayableSources] = useState<MusicSource[]>(
    [],
  );
  const [sourceReady, setSourceReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [lyricsStatus, setLyricsStatus] = useState<
    "loading" | "ready" | "empty" | "error"
  >("empty");
  const [audioError, setAudioError] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const closeExpanded = useCallback(() => {
    setIsExpanded(false);
    window.requestAnimationFrame(() => {
      expandButtonRef.current?.focus();
    });
  }, []);

  const currentTrack = musicTracks[trackIndex];
  const selectedSource =
    playableSources[
      Math.min(sourceAttemptIndex, Math.max(0, playableSources.length - 1))
    ] ?? null;
  const activeIndex = useMemo(
    () => activeLyricIndex(lyrics, currentTime),
    [currentTime, lyrics],
  );

  useEffect(() => {
    setSourceReady(false);
    setSourceAttemptIndex(0);
    setPlayableSources(
      currentTrack
        ? supportedMusicSources(
            currentTrack.audioSources,
            canPlayBrowserAudio,
          )
        : [],
    );
    setSourceReady(true);
  }, [currentTrack]);

  const handleAudioError = () => {
    if (sourceAttemptIndex + 1 < playableSources.length) {
      setAudioError(false);
      setSourceAttemptIndex((current) => current + 1);
      return;
    }
    wantsPlayback.current = false;
    setAudioError(true);
    setIsPlaying(false);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setAudioError(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    if (!selectedSource) {
      audio.removeAttribute("src");
      audio.load();
      return;
    }
    audio.src = selectedSource.src;
    audio.volume = volume;
    audio.load();

    const playWhenReady = () => {
      if (!wantsPlayback.current) return;
      void audio.play().catch(handleAudioError);
    };
    audio.addEventListener("canplay", playWhenReady);
    return () => audio.removeEventListener("canplay", playWhenReady);
  }, [selectedSource]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    setLyrics([]);
    setLyricsStatus(currentTrack?.lyricsUrl ? "loading" : "empty");
    if (!currentTrack?.lyricsUrl) return;

    const controller = new AbortController();
    fetch(currentTrack.lyricsUrl, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("歌词加载失败");
        return response.text();
      })
      .then((source) => {
        const parsed = parseLrc(source);
        setLyrics(parsed);
        setLyricsStatus(parsed.length > 0 ? "ready" : "empty");
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setLyrics([]);
        setLyricsStatus("error");
      });

    return () => controller.abort();
  }, [currentTrack]);

  useEffect(() => {
    if (!isExpanded) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeExpanded();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeExpanded, isExpanded]);

  const togglePlayback = () => {
    const audio = audioRef.current;
    if (!audio || !selectedSource) return;
    if (audio.paused) {
      wantsPlayback.current = true;
      void audio.play().catch(handleAudioError);
    } else {
      wantsPlayback.current = false;
      audio.pause();
    }
  };

  const switchTrack = (direction: -1 | 1) => {
    if (musicTracks.length < 2) return;
    wantsPlayback.current = false;
    setTrackIndex((current) => {
      const next = current + direction;
      if (next < 0) return musicTracks.length - 1;
      if (next >= musicTracks.length) return 0;
      return next;
    });
  };

  const handleEnded = () => {
    if (musicTracks.length > 1 && trackIndex < musicTracks.length - 1) {
      wantsPlayback.current = true;
      setTrackIndex((current) => current + 1);
      return;
    }
    wantsPlayback.current = false;
    setIsPlaying(false);
    setTrackIndex(0);
    setCurrentTime(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
  };

  const seekTo = (time: number) => {
    setCurrentTime(time);
    if (audioRef.current) audioRef.current.currentTime = time;
  };

  if (!currentTrack) {
    return (
      <section
        aria-label="音乐播放器"
        className="glass-card relative flex min-h-56 flex-1 flex-col justify-between overflow-hidden p-6"
      >
        <div className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-amber-300/8 blur-3xl" />
        <div className="relative">
          <p className="text-[10px] font-black uppercase tracking-[0.32em] text-indigo-300">
            Music
          </p>
          <h2 className="mt-3 text-2xl font-black text-white">
            歌曲准备中
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            歌曲和歌词加入后，会在这里安静地播放。
          </p>
        </div>
        <div className="relative mt-6 flex items-center gap-3 text-slate-500">
          <Music2 aria-hidden="true" className="h-5 w-5" />
          <span className="text-xs">暂无曲目</span>
        </div>
      </section>
    );
  }

  const progressMax = Number.isFinite(duration) ? duration : 0;

  return (
    <>
    <section
      aria-label="音乐播放器"
      className="glass-card relative flex min-h-80 flex-1 flex-col overflow-hidden p-5"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime)
        }
        onLoadedMetadata={(event) =>
          setDuration(event.currentTarget.duration)
        }
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
        onError={handleAudioError}
      />

      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          aria-label="展开播放器标题"
          onClick={() => setIsExpanded(true)}
          className="min-w-0 rounded-xl text-left"
        >
          <span className="block text-[10px] font-black uppercase tracking-[0.32em] text-indigo-300">
            Now Playing
          </span>
          <span className="mt-1 line-clamp-1 block text-lg font-black text-white">
            {currentTrack.title}
          </span>
          <span className="mt-0.5 block text-xs text-slate-400">
            {currentTrack.artist}
          </span>
        </button>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/10 px-2 py-1 text-[10px] text-slate-500">
            {trackIndex + 1} / {musicTracks.length}
          </span>
          <button
            ref={expandButtonRef}
            type="button"
            aria-label="展开播放器"
            onClick={() => setIsExpanded(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-slate-400 transition hover:bg-white/8 hover:text-white"
          >
            <Maximize2 aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[76px_1fr] gap-4">
        <button
          type="button"
          aria-label="展开播放器封面"
          onClick={() => setIsExpanded(true)}
          className="h-[76px] w-[76px] rounded-2xl"
        >
          <img
            src={currentTrack.coverUrl}
            alt=""
            onError={(event) => {
              event.currentTarget.src = siteConfig.defaultPostCover;
            }}
            className="h-[76px] w-[76px] rounded-2xl object-cover shadow-lg"
          />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={isPlaying ? "暂停" : "播放"}
              onClick={togglePlayback}
              disabled={!selectedSource}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-400 text-slate-950 shadow-lg transition hover:bg-indigo-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPlaying ? (
                <Pause aria-hidden="true" className="h-5 w-5 fill-current" />
              ) : (
                <Play aria-hidden="true" className="h-5 w-5 fill-current" />
              )}
            </button>
            <button
              type="button"
              aria-label="上一首"
              onClick={() => switchTrack(-1)}
              disabled={musicTracks.length < 2}
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/8 hover:text-white disabled:opacity-30"
            >
              <SkipBack aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="下一首"
              onClick={() => switchTrack(1)}
              disabled={musicTracks.length < 2}
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/8 hover:text-white disabled:opacity-30"
            >
              <SkipForward aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <input
            aria-label="播放进度"
            type="range"
            min="0"
            max={progressMax || 1}
            step="0.1"
            value={Math.min(currentTime, progressMax || 1)}
            disabled={!selectedSource || !duration}
            onChange={(event) => {
              seekTo(Number(event.target.value));
            }}
            className="mt-3 h-1.5 w-full accent-indigo-400"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      <MusicLyrics
        lines={lyrics}
        activeIndex={activeIndex}
        status={lyricsStatus}
        hasSource={Boolean(selectedSource)}
        sourceReady={sourceReady}
        audioError={audioError}
      />

      <label className="mt-3 flex items-center gap-2 text-slate-500">
        <Volume2 aria-hidden="true" className="h-4 w-4" />
        <span className="sr-only">音量</span>
        <input
          aria-label="音量"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={volume}
          onChange={(event) => setVolume(Number(event.target.value))}
          className="h-1 flex-1 accent-indigo-400"
        />
      </label>
    </section>
    <AnimatePresence>
      {isExpanded && (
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
    </>
  );
}
