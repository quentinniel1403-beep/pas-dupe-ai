import React from 'react';
import { Composition } from 'remotion';
import { Episode, EpisodeProps } from './Episode';

const empty: EpisodeProps = { timeline: { scenes: [{ id: 'x', set: 'street', startFrame: 0, endFrame: 90, camera: { pos: [0, 1.5, 3], look: [0, 1.3, 0] }, hero: { pos: [0, 0, 0], rot: 0, pose: 'wave', expr: 'happy' } }], words: [], durationInFrames: 90 }, mouths: {} };
export const Root: React.FC = () => (
  <Composition id="PasDupe" component={Episode as any} width={1080} height={1920} fps={30} durationInFrames={90} defaultProps={empty}
    calculateMetadata={({ props }: any) => ({ durationInFrames: props.timeline.durationInFrames ?? 90 })} />
);
