import assert from "node:assert/strict";
import test from "node:test";

import {
  selectMusicSource,
  supportedMusicSources,
} from "../lib/music.ts";

const sources = [
  { src: "/song.flac", type: "audio/flac" },
  { src: "/song.m4a", type: "audio/mp4" },
  { src: "/song.mp3", type: "audio/mpeg" },
];

const supports = (supported) => (type) =>
  supported.includes(type) ? "probably" : "";

test("selects FLAC before fallback formats", () => {
  assert.equal(
    selectMusicSource(
      sources,
      supports(["audio/flac", "audio/mp4", "audio/mpeg"]),
    )?.src,
    "/song.flac",
  );
});

test("falls back to M4A and then MP3", () => {
  assert.equal(
    selectMusicSource(
      sources,
      supports(["audio/mp4", "audio/mpeg"]),
    )?.src,
    "/song.m4a",
  );
  assert.equal(
    selectMusicSource(sources, supports(["audio/mpeg"]))?.src,
    "/song.mp3",
  );
});

test("returns null when no source is playable", () => {
  assert.equal(selectMusicSource(sources, supports([])), null);
});

test("returns every supported source in fallback order", () => {
  assert.deepEqual(
    supportedMusicSources(
      sources,
      supports(["audio/flac", "audio/mpeg"]),
    ).map((source) => source.src),
    ["/song.flac", "/song.mp3"],
  );
});
