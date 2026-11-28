import React from 'react';
import type {ConceptVideoProps} from '../types';
import {color, font, shadow2, size} from '../theme';
import {BEAT, read, splitTarget, stripMarks} from '../timing';
import {Highlighted} from '../components/Highlighted';
import {Kicker} from '../components/Kicker';
import {Reveal} from '../components/Reveal';
import {SceneFrame} from '../components/SceneFrame';

const plan = (p: ConceptVideoProps) => {
  const tt = p.teaching;
  const text = 8;
  const mark = text + Math.round(read(tt.text) * 0.6);
  const card = text + read(tt.text) + 6;
  const sample = card + read(tt.exampleLabel);
  const sampleWords = tt.exampleSentences.map(stripMarks).join(' ');
  return {text, mark, card, sample, d: sample + Math.round(read(sampleWords) * 0.4) + BEAT * 2};
};
export const teachingDuration = (p: ConceptVideoProps) => plan(p).d;

export const Teaching: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const t = plan(p);
  const tt = p.teaching;
  return (
    <SceneFrame d={t.d}>
      <Kicker text={tt.kicker} />
      <Reveal at={t.text}>
        <div
          style={{
            fontFamily: font.read,
            fontSize: 56,
            lineHeight: 1.26,
            color: color.inkStrong,
          }}
        >
          <Highlighted text={tt.text} phrase={tt.textHighlight} at={t.mark} />
        </div>
      </Reveal>
      <Reveal at={t.card} style={{marginTop: 64}}>
        <div
          style={{
            background: color.raised,
            border: `2px solid ${color.line}`,
            borderRadius: 18,
            boxShadow: shadow2,
            padding: '40px 44px',
          }}
        >
          <div
            style={{
              fontFamily: font.ui,
              fontWeight: 700,
              fontSize: 28,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: color.inkFaint,
              marginBottom: 14,
            }}
          >
            Classroom example
          </div>
          <div
            style={{
              fontFamily: font.ui,
              fontSize: 42,
              lineHeight: 1.3,
              color: color.inkBody,
              marginBottom: 32,
            }}
          >
            {tt.exampleLabel}
          </div>
          <Reveal at={t.sample}>
            <div
              style={{
                fontFamily: font.read,
                fontSize: size.body,
                lineHeight: 1.4,
                color: color.inkBody,
                borderLeft: `6px solid ${color.accentWash}`,
                paddingLeft: 28,
              }}
            >
              {tt.exampleSentences.map((s, i) => {
                const {before, target, after} = splitTarget(s);
                return (
                  <span key={i}>
                    {before}
                    <b style={{fontWeight: 700, color: color.accentInk}}>{target}</b>
                    {after}{' '}
                  </span>
                );
              })}
            </div>
          </Reveal>
        </div>
      </Reveal>
    </SceneFrame>
  );
};
