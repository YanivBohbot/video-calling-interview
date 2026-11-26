import { appendFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

// In the page: every remote audio track found on <video>/<audio> elements (the avatar's
// voice, attached by LiveKit) is mixed into one MediaRecorder; 1 s chunks go to Node.
const RECORDER_JS = `(() => {
  const ctx = new AudioContext();
  const dest = ctx.createMediaStreamDestination();
  const seen = new Set();
  const scan = setInterval(() => {
    document.querySelectorAll('video,audio').forEach((el) => {
      const s = el.srcObject;
      if (!s || !s.getAudioTracks) return;
      s.getAudioTracks().forEach((t) => {
        if (seen.has(t.id)) return;
        seen.add(t.id);
        ctx.createMediaStreamSource(new MediaStream([t])).connect(dest);
      });
    });
  }, 250);
  const rec = new MediaRecorder(dest.stream, { mimeType: 'audio/webm;codecs=opus' });
  rec.ondataavailable = async (e) => {
    if (!e.data.size) return;
    const bytes = new Uint8Array(await e.data.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    await window.__videoAudioChunk(btoa(bin));
  };
  window.__videoAudioStop = () => new Promise((resolve) => {
    clearInterval(scan);
    rec.onstop = () => setTimeout(resolve, 300);
    rec.stop();
  });
  return ctx.resume().then(() => rec.start(1000));
})()`;

/**
 * Records the avatar's voice of this take into <outDir>/<name>.audio.m4a (the browser's webm
 * has no duration in its header, so it is converted on stop). Marks `audioStart` on the clip's
 * clock when the recorder starts.
 */
export const startAvatarAudio = async (clip, outDir, name, extras) => {
  const webm = join(outDir, `${name}.audio.webm`);
  const m4a = `${name}.audio.m4a`;
  writeFileSync(webm, Buffer.alloc(0));
  await clip.page.exposeBinding("__videoAudioChunk", (_source, b64) => appendFileSync(webm, Buffer.from(b64, "base64")));
  await clip.page.evaluate(RECORDER_JS);
  clip.mark("audioStart");
  extras.audio = m4a;
  let stopped = false;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    await clip.page.evaluate("window.__videoAudioStop()").catch(() => {});
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", webm, "-c:a", "aac", "-b:a", "160k", join(outDir, m4a)]);
    rmSync(webm, { force: true });
  };
  // record() calls it too, so a failed take still keeps its audio.
  Object.defineProperty(extras, "stopAudio", { value: stop, enumerable: false });
  return { stop };
};
