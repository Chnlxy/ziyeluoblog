export type MusicSourceType =
  | "audio/flac"
  | "audio/mp4"
  | "audio/mpeg";

export interface MusicSource {
  src: string;
  type: MusicSourceType;
}

export function supportedMusicSources(
  sources: MusicSource[],
  canPlayType: (type: string) => string,
) {
  return sources.filter((source) => Boolean(canPlayType(source.type)));
}

export function selectMusicSource(
  sources: MusicSource[],
  canPlayType: (type: string) => string,
) {
  return supportedMusicSources(sources, canPlayType)[0] ?? null;
}
