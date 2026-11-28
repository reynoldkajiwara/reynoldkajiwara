import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ConceptVideoProps} from '../types';
import {color, font, layout, size} from '../theme';
import {BEAT, clamp, easeOut, read, splitTarget} from '../timing';
import {Highlighted} from '../components/Highlighted';
import {Kicker} from '../components/Kicker';
import {Reveal} from '../components/Reveal';

// Geometry (canvas 1080 x 1350)
const CX = layout.width / 2;
const HEAD_Y = 470;
const BAND_Y = 680; // top of the sentence line
const BOX = {x: CX - 210, y: 870, w: 420, h: 190};
const TRAVEL = 125; // frames for one sentence to cross
const GAP = 42; // frames between sentence starts
const START_X = 1300;
const END_X = -640;
const FIRST = 40;

const crossAt = (i: number) =>
  FIRST + i * GAP + Math.round((TRAVEL * (START_X - CX)) / (START_X - END_X));

const plan = (p: ConceptVideoProps) => {
  const n = p.demo.sentences.length;
  const noticedIndex = Math.max(0, p.demo.sentences.findIndex((s) => s.noticed));
  const notice = crossAt(noticedIndex);
  const land = notice + 40;
  const tally = land + 16;
  const streamEnd = FIRST + (n - 1) * GAP + TRAVEL;
  const d = Math.max(streamEnd, tally + read(p.demo.tally.join(' ')) + BEAT * 2);
  return {noticedIndex, notice, land, tally, d};
};
export const demoDuration = (p: ConceptVideoProps) => plan(p).d;

const Learner: React.FC<{glow: number}> = ({glow}) => (
  <svg width={1080} height={300} style={{position: 'absolute', left: 0, top: HEAD_Y - 70}}>
    {/* attention cone from the learner down to the stream */}
    <polygon
      points={`${CX - 22},120 ${CX + 22},120 ${CX + 100},${BAND_Y - HEAD_Y + 60} ${CX - 100},${BAND_Y - HEAD_Y + 60}`}
      fill={color.accentWash}
      opacity={0.55 + glow * 0.45}
    />
    <circle cx={CX} cy={58} r={34} fill={color.inkMuted} />
    <path
      d={`M ${CX - 62} 140 Q ${CX - 60} 98 ${CX} 98 Q ${CX + 60} 98 ${CX + 62} 140 Z`}
      fill={color.inkMuted}
    />
  </svg>
);

export const Demo: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = plan(p);
  const dm = p.demo;
  const sceneOpacity = interpolate(frame, [0, 8, t.d - 10, t.d], [0, 1, 1, 0], clamp);
  const glow = interpolate(frame, [t.notice - 4, t.notice + 6, t.notice + 40], [0, 1, 0.2], clamp);
  const lit = interpolate(frame, [t.notice - 3, t.notice + 5], [0, 1], clamp);
  const drop = spring({frame: frame - (t.notice + 6), fps, config: {damping: 200}, durationInFrames: 34});
  const landed = interpolate(frame, [t.land - 6, t.land + 6], [0, 1], clamp);
  const noticed = splitTarget(dm.sentences[t.noticedIndex].text).target;
  const noticedStart = FIRST + t.noticedIndex * GAP;

  const label: React.CSSProperties = {
    fontFamily: font.ui,
    fontWeight: 700,
    fontSize: size.label,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: color.inkFaint,
  };

  return (
    <AbsoluteFill style={{opacity: sceneOpacity}}>
      {/* caption */}
      <div style={{position: 'absolute', left: layout.gutter, right: layout.gutter, top: 170}}>
        <Kicker text={dm.kicker} />
        <Reveal at={6}>
          <div style={{fontFamily: font.read, fontSize: 52, lineHeight: 1.26, color: color.inkStrong}}>
            <Highlighted text={dm.caption} phrase={dm.captionHighlight} at={t.land} />
          </div>
        </Reveal>
      </div>

      <Reveal at={14} style={{position: 'absolute', inset: 0}}>
        <Learner glow={glow} />
        <div style={{...label, position: 'absolute', left: CX + 90, top: HEAD_Y - 10}}>
          {dm.learnerLabel}
        </div>
        <div style={{...label, position: 'absolute', left: layout.gutter, top: BAND_Y - 62}}>
          {dm.inputLabel}
        </div>
        {/* stream rails */}
        <div style={{position: 'absolute', left: 0, right: 0, top: BAND_Y - 16, height: 2, background: color.line}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: BAND_Y + 84, height: 2, background: color.line}} />
      </Reveal>

      {/* the stream of input */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: BAND_Y,
          height: 70,
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0, #000 120px, #000 960px, transparent 1080px)',
        }}
      >
        {dm.sentences.map((s, i) => {
          const start = FIRST + i * GAP;
          const x = interpolate(frame, [start, start + TRAVEL], [START_X, END_X], clamp);
          const {before, target, after} = splitTarget(s.text);
          const isNoticed = i === t.noticedIndex;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: 0,
                whiteSpace: 'nowrap',
                fontFamily: font.read,
                fontSize: 52,
                lineHeight: '70px',
                color: color.inkMuted,
              }}
            >
              <span style={{position: 'absolute', right: '100%', top: 0}}>{before}</span>
              <span
                style={{
                  color: isNoticed && lit > 0.5 ? color.onHl : color.inkMuted,
                  background: isNoticed
                    ? `rgb(255 215 94 / ${lit * (1 - 0.6 * landed)})`
                    : undefined,
                  borderRadius: 6,
                }}
              >
                {target}
              </span>
              {after}
            </div>
          );
        })}
      </div>

      {/* intake container */}
      <Reveal at={18} style={{position: 'absolute', inset: 0}}>
        <div
          style={{
            position: 'absolute',
            left: BOX.x,
            top: BOX.y,
            width: BOX.w,
            height: BOX.h,
            border: `3px solid ${color.accent}`,
            borderTop: 'none',
            borderRadius: '0 0 24px 24px',
            background: `rgb(220 228 248 / ${0.35 + 0.5 * landed})`,
          }}
        />
        <div
          style={{
            ...label,
            color: color.accentInk,
            position: 'absolute',
            left: BOX.x,
            width: BOX.w,
            textAlign: 'center',
            top: BOX.y + BOX.h + 18,
          }}
        >
          {dm.intakeLabel}
        </div>
      </Reveal>
      <div
        style={{
          position: 'absolute',
          left: BOX.x,
          width: BOX.w,
          top: BOX.y + 138,
          textAlign: 'center',
          fontFamily: font.ui,
          fontSize: 30,
          color: color.inkMuted,
          opacity: landed,
        }}
      >
        {dm.formLabel}
      </div>

      {/* the noticed form, dropping into intake */}
      {frame >= t.notice ? (
        <div
          style={{
            position: 'absolute',
            // follows its word in the stream, then lifts out and settles in the box
            left: interpolate(drop, [0, 1], [
              interpolate(frame, [noticedStart, noticedStart + TRAVEL], [START_X, END_X], clamp),
              CX,
            ]),
            top: interpolate(drop, [0, 1], [BAND_Y, BOX.y + 58]),
            translate: `calc(${interpolate(drop, [0, 1], [0, -50])}% - ${interpolate(drop, [0, 1], [0.55, 0])}em) 0px`,
            fontFamily: font.read,
            fontWeight: 700,
            fontSize: interpolate(drop, [0, 1], [52, 64]),
            lineHeight: '70px',
            padding: '0 12px',
            background: color.hl,
            color: color.onHl,
            borderRadius: 8,
          }}
        >
          -{noticed}
        </div>
      ) : null}

      {/* tally */}
      <Reveal at={t.tally} style={{position: 'absolute', left: 0, right: 0, top: 1150}}>
        <div style={{fontFamily: font.ui, fontSize: 40, color: color.inkBody, textAlign: 'center', lineHeight: 1.35}}>
          <div>{dm.tally[0]}</div>
          <div style={{fontWeight: 700, color: color.accentInk}}>{dm.tally[1]}</div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
