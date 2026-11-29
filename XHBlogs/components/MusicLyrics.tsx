"use client";

import { useEffect, useRef } from "react";

import type { LyricLine } from "../lib/lyrics";

export default function MusicLyrics({
  lines,
  activeIndex,
  status,
  hasSource,
  sourceReady,
  audioError,
  variant = "compact",
}: {
  lines: LyricLine[];
  activeIndex: number;
  status: "loading" | "ready" | "empty" | "error";
  hasSource: boolean;
  sourceReady: boolean;
  audioError: boolean;
  variant?: "compact" | "expanded";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<Array<HTMLParagraphElement | null>>([]);

  useEffect(() => {
    if (activeIndex < 0) return;
    const container = containerRef.current;
    const line = lineRefs.current[activeIndex];
    if (!container || !line) return;
    const containerRect = container.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();
    container.scrollTo({
      top:
        container.scrollTop +
        lineRect.top -
        containerRect.top -
        container.clientHeight / 2 +
        lineRect.height / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
        .matches
        ? "auto"
        : "smooth",
    });
  }, [activeIndex]);

  const messageClass =
    variant === "expanded"
      ? "py-16 text-center text-sm text-slate-500"
      : "py-6 text-center text-xs text-slate-500";

  return (
    <div
      ref={containerRef}
      data-lyrics-scroll
      data-variant={variant}
      role="region"
      aria-label="歌词"
      className={
        variant === "expanded"
          ? "h-full min-h-0 overflow-y-auto px-4 py-16 [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)] md:px-8"
          : "mt-4 min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/8 bg-[#171812]/45 px-4 py-3"
      }
    >
      {audioError && (
        <p className={`${messageClass} text-rose-300`}>
          音频加载失败，请检查音源地址。
        </p>
      )}
      {!audioError && !hasSource && !sourceReady && (
        <p className={messageClass}>正在检查音源……</p>
      )}
      {!audioError && !hasSource && sourceReady && (
        <p className={messageClass}>当前浏览器无法播放此歌曲。</p>
      )}
      {hasSource && status === "loading" && (
        <p className={messageClass}>正在加载歌词……</p>
      )}
      {hasSource && (status === "empty" || status === "error") && (
        <p className={messageClass}>暂无歌词</p>
      )}
      {hasSource && status === "ready" && (
        <div
          className={
            variant === "expanded"
              ? "space-y-5 pb-20"
              : "space-y-2 py-8"
          }
        >
          {lines.map((line, index) => (
            <p
              key={`${line.time}-${index}`}
              ref={(element) => {
                lineRefs.current[index] = element;
              }}
              aria-current={
                index === Math.max(activeIndex, 0) ? "true" : undefined
              }
              className={`text-center transition ${
                variant === "expanded"
                  ? "text-base font-semibold leading-8 md:text-lg md:leading-9"
                  : "text-xs leading-5"
              } ${
                index === Math.max(activeIndex, 0)
                  ? variant === "expanded"
                    ? "scale-[1.02] text-amber-100"
                    : "scale-[1.03] font-bold text-amber-200"
                  : "text-slate-500"
              }`}
            >
              {line.text}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
