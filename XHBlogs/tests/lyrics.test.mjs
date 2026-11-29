import assert from "node:assert/strict";
import test from "node:test";

import {
  activeLyricIndex,
  parseLrc,
} from "../lib/lyrics.ts";

test("parses LRC metadata, repeated timestamps and fractional seconds", () => {
  const lines = parseLrc(`
[ar:Artist]
[00:01.50]First
[00:03]Second
[00:05.25][00:07.00]Repeated

[99:99.99]
`);

  assert.deepEqual(lines, [
    { time: 1.5, text: "First" },
    { time: 3, text: "Second" },
    { time: 5.25, text: "Repeated" },
    { time: 7, text: "Repeated" },
  ]);
});

test("finds the lyric active at a playback time", () => {
  const lines = [
    { time: 1, text: "one" },
    { time: 3, text: "three" },
    { time: 5, text: "five" },
  ];

  assert.equal(activeLyricIndex(lines, 0.5), -1);
  assert.equal(activeLyricIndex(lines, 1), 0);
  assert.equal(activeLyricIndex(lines, 2.99), 0);
  assert.equal(activeLyricIndex(lines, 3), 1);
  assert.equal(activeLyricIndex(lines, 20), 2);
});
