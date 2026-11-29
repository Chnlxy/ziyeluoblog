import type { MusicSource } from "../lib/music";

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  coverUrl: string;
  lyricsUrl?: string;
  audioSources: MusicSource[];
}

// 音源按播放器支持情况依次选择；推荐 FLAC 在前，M4A/MP3 作为兼容后备。
// 本地资源可放在 public/music、public/lyrics、public/images/music。
// 大体积 FLAC 建议使用 Cloudflare R2 等对象存储的完整 URL。
export const musicTracks: MusicTrack[] = [
  {
    id: "mist-in-the-fog",
    title: "霧の中をかきわけて",
    artist: "Foxtail-Grass Studio",
    coverUrl: "/images/music/mist-in-the-fog.webp",
    lyricsUrl: "/lyrics/mist-in-the-fog.lrc",
    audioSources: [
      {
        src: "/music/mist-in-the-fog.flac",
        type: "audio/flac",
      },
      {
        src: "/music/mist-in-the-fog.m4a",
        type: "audio/mp4",
      },
    ],
  },
];
