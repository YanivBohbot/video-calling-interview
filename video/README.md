# Presentation video

Three cuts of one edit, built with [Remotion](https://www.remotion.dev) from real recordings of
the running app (design: `docs/superpowers/specs/2026-11-26-demo-video-design.md`):

| Composition | Format | Length | Sound |
|---|---|---|---|
| `Interview` | 1920×1080 | ~3:50 | the avatar's real voice in the avatar scenes |
| `LinkedIn` | 1080×1350 (4:5) | ~3:17 | same, larger subtitles |
| `ReadmeGif` | 800 px GIF (rendered at 1920×1080) | ~58 s | none: a mini-version of `Interview`, same chapters and subtitles |

Everything on screen is the real app: real models, the real LiveAvatar avatar (sandbox), real
code runs on Piston. Subtitles explain each shot; the avatar's subtitles are its real replies.

## 1. Record (`capture/`)

Backend on :3001, frontend on :5174, `docker compose up -d`, `LIVEAVATAR_API_KEY` set. Then:

```bash
cd video/capture
npm i
node record.mjs ../remotion/public/clips create            # interviews + questions + invite links → state.json
node record.mjs ../remotion/public/clips room textAi        # the room, the text AI interviewer
node record.mjs ../remotion/public/clips avatarInterview    # coding + AWS system design with the avatar (+ audio)
node record.mjs ../remotion/public/clips avatarHebrew owner # Hebrew excerpt, the interviewer's report
node -e "import('./lib/speech.mjs').then(m => ['avatarInterview','avatarHebrew'].forEach(n => m.annotateSpeech('../remotion/public/clips', n)))"
```

- Uses the installed Chrome (`playwright-core`, channel `chrome`) with fake camera/mic; the
  candidate's answers to the avatar are typed in "Type instead".
- Capture is a CDP screencast: every frame keeps its real timestamp, so clips play at true speed
  on a busy machine. Each scenario writes `<name>.mp4` + `<name>.json` (marks); avatar takes also
  write `<name>.audio.m4a` (the avatar's voice, recorded in the page) and, after
  `annotateSpeech`, the speech intervals the edit uses for subtitles and cuts.
- One AI session per interview: to re-record an avatar take, reset that interview's session
  (`delete from ai_practice_sessions where "interviewId" = '<id>'`) and its saved code
  (`update interviews set "codeSnapshot" = null where id = '<id>'`).
- The sandbox ends an avatar session after ~60 s; the scenarios reconnect between exchanges.
- The page's recorder writes nothing while no avatar is connected, so the m4a loses those gaps
  and every reply plays early. After `annotateSpeech`, move each reply back to the second its
  text appears in the clip (the panel switches to "The interviewer is speaking…"):
  `node -e "import('./lib/realign.mjs').then(m => m.realignAudio('../remotion/public/clips', 'avatarInterview', [25.75, 96.75, 197.5]))"`
  (one anchor per speech interval; the original audio is kept as `.orig.m4a`, the recorded
  intervals as `speechRecorded`, so it can be run again).
- Clips, audio and `state.json` are gitignored. When done: `node cleanup.mjs ../remotion/public/clips`.

## 2. Edit and render (`remotion/`)

```bash
cd video/remotion
npm i
npx remotion studio                                   # preview
npx remotion render Interview out/talentiq-interview.mp4 --concurrency=1   # low memory: render --frames ranges --muted, the audio with --codec=wav, then join with ffmpeg
npx remotion render LinkedIn  out/talentiq-linkedin.mp4 --concurrency=1
npx remotion render ReadmeGif out/readme.mp4
ffmpeg -i out/readme.mp4 -vf "fps=8,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" out/readme.gif
```

Shot timings live in `src/shots.ts` and are computed from the recordings' marks and speech
intervals, so a re-recorded take re-times itself.
