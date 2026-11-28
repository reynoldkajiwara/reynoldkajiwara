import React from 'react';
import {Composition} from 'remotion';
import {ConceptVideo, totalDuration} from './ConceptVideo';
import {layout} from './theme';
import type {ConceptVideoProps} from './types';
import {noticingHypothesis} from './concepts/noticing-hypothesis';

// Add a concept: create src/concepts/<id>.ts and add it here.
const concepts: ConceptVideoProps[] = [noticingHypothesis];

export const RemotionRoot: React.FC = () => (
  <>
    {concepts.map((c) => (
      <Composition
        key={c.id}
        id={c.id}
        component={ConceptVideo}
        width={layout.width}
        height={layout.height}
        fps={layout.fps}
        durationInFrames={totalDuration(c)}
        defaultProps={c}
        calculateMetadata={({props}) => ({durationInFrames: totalDuration(props)})}
      />
    ))}
  </>
);
