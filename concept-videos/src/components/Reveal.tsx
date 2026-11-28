import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, easeOut} from '../timing';

/** Fades and lifts its children in at frame `at`. Optional fade out from `dimAt`. */
export const Reveal: React.FC<{
  at: number;
  dimAt?: number;
  dimTo?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({at, dimAt, dimTo = 0.45, style, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const lift = spring({frame: frame - at, fps, config: {damping: 200}, durationInFrames: 24});
  const inOpacity = interpolate(frame, [at, at + 14], [0, 1], {...clamp, easing: easeOut});
  const dim =
    dimAt === undefined
      ? 1
      : interpolate(frame, [dimAt, dimAt + 12], [1, dimTo], {...clamp, easing: easeOut});
  return (
    <div style={{opacity: inOpacity * dim, translate: `0px ${(1 - lift) * 28}px`, ...style}}>
      {children}
    </div>
  );
};
