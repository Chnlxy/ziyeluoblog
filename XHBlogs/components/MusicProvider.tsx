"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
import ExpandedMusicPlayer from "./ExpandedMusicPlayer";
import FloatingMusicPlayer from "./FloatingMusicPlayer";
import {
  MusicPlayerContext,
  type LyricsStatus,
  type MusicPlayerContextValue,
} from "./MusicPlayerContext";

function canPlayBrowserAudio(type: string) {
  if (typeof document === "undefined") return "";
  return document.createElement("audio").canPlayType(type);
}

export default function MusicProvider({
  children,
}: {
  children: ReactNode;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const expandedTriggerRef = useRef<HTMLElement | null>(null);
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
  const [lyricsStatus, setLyricsStatus] = useState<LyricsStatus>("empty");
  const [audioError, setAudioError] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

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

  const handleAudioError = useCallback(() => {
    if (sourceAttemptIndex + 1 < playableSources.length) {
      setAudioError(false);
      setSourceAttemptIndex((current) => current + 1);
      return;
    }
    wantsPlayback.current = false;
    setAudioError(true);
    setIsPlaying(false);
  }, [playableSources.length, sourceAttemptIndex]);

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
  }, [handleAudioError, selectedSource]);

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
      setHasStarted(true);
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
      <FloatingMusicPlayer />
    </MusicPlayerContext.Provider>
  );
}
