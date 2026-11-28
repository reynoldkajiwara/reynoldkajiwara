import React from 'react';
import type {ConceptVideoProps} from '../types';
import {color, font, size} from '../theme';
import {BEAT, read} from '../timing';
import {Highlighted} from '../components/Highlighted';
import {Kicker} from '../components/Kicker';
import {Reveal} from '../components/Reveal';
import {SceneFrame} from '../components/SceneFrame';

const plan = (p: ConceptVideoProps) => {
  const gist = 22;
  const before = p.gist.slice(0, Math.max(0, p.gist.indexOf(p.highlight)));
  const mark = gist + read(before) + 6;
  return {gist, mark, d: gist + read(p.gist) + BEAT * 2};
};
export const claimDuration = (p: ConceptVideoProps) => plan(p).d;

export const Claim: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const t = plan(p);
  return (
    <SceneFrame d={t.d}>
      <Kicker text="The claim" />
      <Reveal at={0}>
        <div
          style={{
            fontFamily: font.read,
            fontWeight: 700,
            fontSize: size.display,
            lineHeight: 1.06,
            color: color.inkStrong,
            marginBottom: 56,
          }}
        >
          {p.title}
        </div>
      </Reveal>
      <Reveal at={t.gist}>
        <div
          style={{
            fontFamily: font.read,
            fontSize: 58,
            lineHeight: 1.3,
            color: color.inkBody,
          }}
        >
          <Highlighted text={p.gist} phrase={p.highlight} at={t.mark} />
        </div>
      </Reveal>
    </SceneFrame>
  );
};
