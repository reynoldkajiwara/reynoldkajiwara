import React from 'react';
import type {ConceptVideoProps} from '../types';
import {color, font, size} from '../theme';
import {BEAT, read} from '../timing';
import {Kicker} from '../components/Kicker';
import {Reveal} from '../components/Reveal';
import {SceneFrame} from '../components/SceneFrame';

const plan = (p: ConceptVideoProps) => {
  const text = 8;
  const question = text + read(p.hook.text) + 6;
  return {text, question, d: question + read(p.hook.question) + BEAT + 10};
};
export const hookDuration = (p: ConceptVideoProps) => plan(p).d;

export const Hook: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const t = plan(p);
  return (
    <SceneFrame d={t.d}>
      <Kicker text={p.hook.kicker} />
      <Reveal at={t.text}>
        <div
          style={{
            fontFamily: font.read,
            fontSize: 76,
            lineHeight: 1.16,
            color: color.inkStrong,
          }}
        >
          {p.hook.text}
        </div>
      </Reveal>
      <Reveal at={t.question} style={{marginTop: 56}}>
        <div
          style={{
            fontFamily: font.read,
            fontStyle: 'italic',
            fontSize: 76,
            color: color.accentInk,
          }}
        >
          {p.hook.question}
        </div>
      </Reveal>
    </SceneFrame>
  );
};
