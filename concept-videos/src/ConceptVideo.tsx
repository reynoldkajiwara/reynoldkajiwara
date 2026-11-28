import React from 'react';
import {AbsoluteFill, Series, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import './fonts';
import type {ConceptVideoProps} from './types';
import {color, font, layout, strands} from './theme';
import {clamp} from './timing';
import {Hook, hookDuration} from './scenes/Hook';
import {Claim, claimDuration} from './scenes/Claim';
import {Demo, demoDuration} from './scenes/Demo';
import {Evidence, evidenceDuration} from './scenes/Evidence';
import {Teaching, teachingDuration} from './scenes/Teaching';
import {Limit, limitDuration} from './scenes/Limit';
import {SayIt, sayItDuration} from './scenes/SayIt';
import {Check, checkDuration} from './scenes/Check';

type SceneDef = {
  name: string;
  duration: (p: ConceptVideoProps) => number;
  Component: React.FC<{p: ConceptVideoProps}>;
};

/** Scene order. Each scene sizes itself from its text at about 3 words per second. */
export const SCENES: SceneDef[] = [
  {name: 'Hook', duration: hookDuration, Component: Hook},
  {name: 'Claim', duration: claimDuration, Component: Claim},
  {name: 'Demo', duration: demoDuration, Component: Demo},
  {name: 'Evidence', duration: evidenceDuration, Component: Evidence},
  {name: 'Teaching', duration: teachingDuration, Component: Teaching},
  {name: 'Limit', duration: limitDuration, Component: Limit},
  {name: 'SayIt', duration: sayItDuration, Component: SayIt},
  {name: 'Check', duration: checkDuration, Component: Check},
];

export const sceneTimeline = (p: ConceptVideoProps) => {
  let from = 0;
  return SCENES.map((s) => {
    const d = s.duration(p);
    const row = {name: s.name, from, duration: d};
    from += d;
    return row;
  });
};

export const totalDuration = (p: ConceptVideoProps) =>
  SCENES.reduce((sum, s) => sum + s.duration(p), 0);

const Header: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const s = strands[p.strand];
  return (
    <div
      style={{
        position: 'absolute',
        left: layout.gutter,
        right: layout.gutter,
        top: 76,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        fontFamily: font.ui,
        fontSize: 30,
        color: color.inkFaint,
      }}
    >
      <div style={{width: 10, height: 34, borderRadius: 3, background: s.hue}} />
      <span style={{fontWeight: 700, color: s.ink, letterSpacing: '0.06em', textTransform: 'uppercase'}}>
        {p.strandLabel}
      </span>
      <span>·</span>
      <span>{p.title}</span>
    </div>
  );
};

const Progress: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const w = interpolate(frame, [0, durationInFrames - 1], [0, 100], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: layout.gutter,
        right: layout.gutter,
        bottom: 64,
        height: 6,
        borderRadius: 3,
        background: color.sunken,
        overflow: 'hidden',
      }}
    >
      <div style={{width: `${w}%`, height: '100%', background: color.lineStrong}} />
    </div>
  );
};

export const ConceptVideo: React.FC<ConceptVideoProps> = (p) => (
  <AbsoluteFill style={{background: color.page}}>
    <Header p={p} />
    <Series>
      {SCENES.map(({name, duration, Component}) => (
        <Series.Sequence key={name} name={name} durationInFrames={duration(p)}>
          <Component p={p} />
        </Series.Sequence>
      ))}
    </Series>
    <Progress />
  </AbsoluteFill>
);
