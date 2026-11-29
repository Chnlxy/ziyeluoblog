export interface LyricLine {
  time: number;
  text: string;
}

const timestampPattern =
  /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

function timestampToSeconds(
  minutes: string,
  seconds: string,
  fraction?: string,
) {
  const minuteValue = Number.parseInt(minutes, 10);
  const secondValue = Number.parseInt(seconds, 10);
  if (secondValue >= 60) return null;
  const fractionValue = fraction
    ? Number.parseInt(fraction.padEnd(3, "0"), 10) / 1000
    : 0;
  return minuteValue * 60 + secondValue + fractionValue;
}

export function parseLrc(source: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const rawLine of source.split(/\r?\n/)) {
    const timestamps = [
      ...rawLine.matchAll(timestampPattern),
    ].flatMap((match) => {
      const time = timestampToSeconds(match[1], match[2], match[3]);
      return time === null ? [] : [time];
    });
    if (timestamps.length === 0) continue;

    const text = rawLine.replace(timestampPattern, "").trim();
    if (!text) continue;
    for (const time of timestamps) lines.push({ time, text });
  }

  return lines.sort((left, right) => left.time - right.time);
}

export function activeLyricIndex(
  lines: LyricLine[],
  currentTime: number,
) {
  if (!Number.isFinite(currentTime) || currentTime < lines[0]?.time) {
    return -1;
  }

  let low = 0;
  let high = lines.length - 1;
  let result = -1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (lines[middle].time <= currentTime) {
      result = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return result;
}
