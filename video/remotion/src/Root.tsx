import { Composition, Folder } from "remotion";
import { FPS } from "./theme";
import { GIF_FRAMES, INTERVIEW_FRAMES, InterviewVideo, LINKEDIN_FRAMES, LinkedInVideo, ReadmeGif } from "./Videos";

export const RemotionRoot: React.FC = () => (
  <Folder name="TalentIQ">
    <Composition id="Interview" component={InterviewVideo} durationInFrames={INTERVIEW_FRAMES} fps={FPS} width={1920} height={1080} />
    <Composition id="LinkedIn" component={LinkedInVideo} durationInFrames={LINKEDIN_FRAMES} fps={FPS} width={1080} height={1350} />
    <Composition id="ReadmeGif" component={ReadmeGif} durationInFrames={GIF_FRAMES} fps={FPS} width={1920} height={1080} />
  </Folder>
);
