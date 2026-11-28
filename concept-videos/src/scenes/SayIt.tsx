import React from 'react';
import type {ConceptVideoProps} from '../types';
import {color, font} from '../theme';
import {BEAT, read} from '../timing';
import {Highlighted} from '../components/Highlighted';
import {Kicker} from '../components/Kicker';
import {Reveal} from '../components/Reveal';
import {SceneFrame} from '../components/SceneFrame';

const plan = (p: ConceptVideoProps) => {
  const s = p.sayIt;
  const text = 10;
  const before = s.text.slice(0, Math.max(0, s.text.indexOf(s.highlight)));
  const mark = text + read(before) + 4;
  return {text, mark, d: text + read(s.text) + BEAT * 2};
};
export const sayItDuration = (p: ConceptVideoProps) => plan(p).d;

export const SayIt: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const t = plan(p);
  return (
    <SceneFrame d={t.d}>
      <Kicker text={p.sayIt.kicker} />
      <Reveal at={t.text}>
        <div
          style={{
            fontFamily: font.read,
            fontSize: 58,
            lineHeight: 1.3,
            color: color.inkStrong,
            borderLeft: `8px solid ${color.accent}`,
            paddingLeft: 40,
          }}
        >
          <Highlighted text={p.sayIt.text} phrase={p.sayIt.highlight} at={t.mark} />
        </div>
      </Reveal>
    </SceneFrame>
  );
};
