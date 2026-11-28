import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {layout} from '../theme';
import {clamp} from '../timing';

/** Scene body area with a soft fade at both ends. */
export const SceneFrame: React.FC<{
  d: number;
  justify?: 'center' | 'flex-start';
  children: React.ReactNode;
}> = ({d, justify = 'center', children}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 8, d - 10, d], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill
      style={{
        opacity,
        padding: `170px ${layout.gutter}px 150px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: justify,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
