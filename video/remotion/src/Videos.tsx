import React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { FPS } from "./theme";
import { Intro, Outro, Purpose } from "./scenes/TitleCards";
import { Architecture } from "./scenes/Architecture";
import { DemoSceneLandscape, DemoScenePortrait, type Shot } from "./components/DemoScene";
import { AVATAR_CODE, AVATAR_DESIGN, CREATE, GIF_SHOTS, HEBREW, OWNER, ROOM, TEXT_AI } from "./shots";
import { segmentsSeconds } from "./lib/timing";

type Item = { name: string; seconds: number; render: () => React.ReactNode };

const T = 12; // fade frames between scenes
const frames = (s: number) => Math.round(s * FPS);
const total = (items: Item[]) => items.reduce((sum, it) => sum + frames(it.seconds), 0) - T * (items.length - 1);

const landscape = (shot: Shot): Item => ({ name: shot.name, seconds: segmentsSeconds(shot.segments), render: () => <DemoSceneLandscape shot={shot} /> });
const portrait = (shot: Shot): Item => ({ name: shot.name, seconds: segmentsSeconds(shot.segments), render: () => <DemoScenePortrait shot={shot} /> });

const INTERVIEW: Item[] = [
  { name: "Intro", seconds: 6, render: () => <Intro /> },
  { name: "Purpose", seconds: 9, render: () => <Purpose /> },
  { name: "Architecture", seconds: 12, render: () => <Architecture /> },
  ...[CREATE, ROOM, TEXT_AI, AVATAR_CODE, AVATAR_DESIGN, HEBREW, OWNER].map(landscape),
  { name: "Outro", seconds: 6, render: () => <Outro /> },
];

// LinkedIn: no room / Hebrew shots; the avatar's speech cannot be sped up.
const LINKEDIN: Item[] = [
  { name: "Intro", seconds: 5, render: () => <Intro portrait /> },
  { name: "Architecture", seconds: 10, render: () => <Architecture portrait /> },
  ...[CREATE, TEXT_AI, AVATAR_CODE, AVATAR_DESIGN, OWNER].map(portrait),
  { name: "Outro", seconds: 5, render: () => <Outro portrait /> },
];

// README GIF: a silent mini-version of the 16:9 cut.
const GIF: Item[] = [
  { name: "Intro", seconds: 4, render: () => <Intro /> },
  ...GIF_SHOTS.map(landscape),
  { name: "Outro", seconds: 3, render: () => <Outro /> },
];

const Sequence: React.FC<{ items: Item[] }> = ({ items }) => (
  <TransitionSeries>
    {items.map((it, i) => (
      <React.Fragment key={it.name + i}>
        {i > 0 ? <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: T })} /> : null}
        <TransitionSeries.Sequence name={it.name} durationInFrames={frames(it.seconds)}>
          {it.render()}
        </TransitionSeries.Sequence>
      </React.Fragment>
    ))}
  </TransitionSeries>
);

export const INTERVIEW_FRAMES = total(INTERVIEW);
export const LINKEDIN_FRAMES = total(LINKEDIN);
export const GIF_FRAMES = total(GIF);
export const InterviewVideo: React.FC = () => <Sequence items={INTERVIEW} />;
export const LinkedInVideo: React.FC = () => <Sequence items={LINKEDIN} />;
export const ReadmeGif: React.FC = () => <Sequence items={GIF} />;
