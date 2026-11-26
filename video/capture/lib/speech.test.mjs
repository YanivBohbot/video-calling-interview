import { describe, it, expect } from "vitest";
import { speechFromSilences } from "./speech.mjs";

const LOG = `
[silencedetect @ 0x1] silence_start: 0
[silencedetect @ 0x1] silence_end: 4.2 | silence_duration: 4.2
[silencedetect @ 0x1] silence_start: 22.5
[silencedetect @ 0x1] silence_end: 76 | silence_duration: 53.5
[silencedetect @ 0x1] silence_start: 95.1
`;

describe("speechFromSilences", () => {
  it("turns ffmpeg's silences into speech intervals, shifted to the clip's clock", () => {
    expect(speechFromSilences(LOG, 100, 10)).toEqual([
      { from: 14.2, to: 32.5 },
      { from: 86, to: 105.1 },
    ]);
  });

  it("ends a speech that runs to the end of the audio at its duration", () => {
    expect(speechFromSilences("[silencedetect] silence_start: 0\n[silencedetect] silence_end: 2 | x", 9, 0)).toEqual([{ from: 2, to: 9 }]);
  });
});
