import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {color} from '../theme';
import {clamp, easeInOut} from '../timing';

/**
 * Renders `text` with `phrase` marked by the gold highlighter, which sweeps
 * in from the left starting at frame `at`. One per screen.
 */
export const Highlighted: React.FC<{
  text: string;
  phrase?: string;
  at: number;
  duration?: number;
}> = ({text, phrase, at, duration = 20}) => {
  const frame = useCurrentFrame();
  if (!phrase || !text.includes(phrase)) return <>{text}</>;
  const i = text.indexOf(phrase);
  const p = interpolate(frame, [at, at + duration], [0, 100], {...clamp, easing: easeInOut});
  return (
    <>
      {text.slice(0, i)}
      <span
        style={{
          backgroundImage: `linear-gradient(${color.hl}, ${color.hl})`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: `${p}% 78%`,
          backgroundPosition: '0 70%',
          color: color.onHl,
          padding: '0 0.06em',
          margin: '0 -0.06em',
        }}
      >
        {phrase}
      </span>
      {text.slice(i + phrase.length)}
    </>
  );
};
