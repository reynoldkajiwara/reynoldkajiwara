import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import type {ConceptVideoProps} from '../types';
import {color, font, size} from '../theme';
import {BEAT, FPS, clamp, easeInOut, read} from '../timing';
import {Kicker} from '../components/Kicker';
import {Reveal} from '../components/Reveal';
import {SceneFrame} from '../components/SceneFrame';

/** The pause before the answer, in frames. */
const PAUSE = 3 * FPS;

const plan = (p: ConceptVideoProps) => {
  const prompt = 8;
  const pause = prompt + read(p.check.prompt) + 6;
  const answer = pause + PAUSE;
  const why = answer + 12;
  const end = p.check.why ? why + read(p.check.why) + BEAT * 2 : answer + 70;
  return {prompt, pause, answer, why, d: end};
};
export const checkDuration = (p: ConceptVideoProps) => plan(p).d;

export const Check: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const frame = useCurrentFrame();
  const t = plan(p);
  const [before, after = ''] = p.check.prompt.split('___');
  const shown = frame >= t.answer;
  const fill = interpolate(frame, [t.answer, t.answer + 18], [0, 100], {...clamp, easing: easeInOut});
  const left = Math.max(1, Math.ceil((t.answer - frame) / FPS));
  const bar = interpolate(frame, [t.pause, t.answer], [1, 0], clamp);
  const timerOpacity = interpolate(frame, [t.pause, t.pause + 8, t.answer - 4, t.answer + 4], [0, 1, 1, 0], clamp);

  return (
    <SceneFrame d={t.d}>
      <Kicker text={p.check.kicker} />
      <Reveal at={t.prompt}>
        <div style={{fontFamily: font.read, fontSize: 60, lineHeight: 1.4, color: color.inkStrong}}>
          {before}
          <span
            style={{
              display: 'inline-block',
              minWidth: shown ? 0 : 230,
              textAlign: 'center',
              borderBottom: `4px solid ${shown ? 'transparent' : color.lineStrong}`,
              lineHeight: 1.1,
            }}
          >
            <span
              style={{
                opacity: shown ? 1 : 0,
                fontWeight: 700,
                backgroundImage: `linear-gradient(${color.hl}, ${color.hl})`,
                backgroundRepeat: 'no-repeat',
                backgroundSize: `${fill}% 80%`,
                backgroundPosition: '0 70%',
                padding: '0 0.1em',
              }}
            >
              {p.check.answer}
            </span>
          </span>
          {after}
        </div>
      </Reveal>

      <div style={{height: 150, marginTop: 56, position: 'relative'}}>
        <div style={{position: 'absolute', inset: 0, opacity: timerOpacity}}>
          <div style={{fontFamily: font.ui, fontSize: 40, color: color.inkMuted, marginBottom: 20}}>
            Answer in {left}
          </div>
          <div style={{height: 8, background: color.sunken, borderRadius: 4, overflow: 'hidden'}}>
            <div style={{height: '100%', width: `${bar * 100}%`, background: color.accent}} />
          </div>
        </div>
        {shown && p.check.why ? (
          <Reveal at={t.why} style={{position: 'absolute', inset: 0}}>
            <div style={{fontFamily: font.read, fontSize: size.body, lineHeight: 1.32, color: color.inkBody}}>
              {p.check.why}
            </div>
          </Reveal>
        ) : null}
      </div>
    </SceneFrame>
  );
};
