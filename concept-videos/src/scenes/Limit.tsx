import React from 'react';
import type {ConceptVideoProps} from '../types';
import {color, font, size} from '../theme';
import {BEAT, read} from '../timing';
import {Highlighted} from '../components/Highlighted';
import {Kicker} from '../components/Kicker';
import {Reveal} from '../components/Reveal';
import {SceneFrame} from '../components/SceneFrame';

const plan = (p: ConceptVideoProps) => {
  const l = p.limit;
  const critics = 8;
  const softer = critics + read(l.critics) + BEAT;
  const before = l.softer.slice(0, Math.max(0, l.softer.indexOf(l.softerHighlight)));
  const mark = softer + read(l.softerLabel) + read(before) + 4;
  const closing = softer + read(l.softerLabel) + read(l.softer) + 8;
  return {critics, softer, mark, closing, d: closing + read(l.closing) + BEAT * 2};
};
export const limitDuration = (p: ConceptVideoProps) => plan(p).d;

const body: React.CSSProperties = {
  fontFamily: font.read,
  fontSize: size.body,
  lineHeight: 1.32,
  color: color.inkBody,
};

export const Limit: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const t = plan(p);
  const l = p.limit;
  return (
    <SceneFrame d={t.d}>
      <Kicker text={l.kicker} />
      <Reveal at={t.critics} dimAt={t.softer} dimTo={0.78}>
        <div style={body}>{l.critics}</div>
      </Reveal>
      <Reveal at={t.softer} style={{marginTop: 52}}>
        <div
          style={{
            borderLeft: `6px solid ${color.lineStrong}`,
            paddingLeft: 32,
          }}
        >
          <div
            style={{
              fontFamily: font.ui,
              fontWeight: 600,
              fontSize: 40,
              color: color.inkMuted,
              marginBottom: 14,
            }}
          >
            {l.softerLabel}
          </div>
          <div style={{...body, color: color.inkStrong}}>
            <Highlighted text={l.softer} phrase={l.softerHighlight} at={t.mark} />
          </div>
        </div>
      </Reveal>
      <Reveal at={t.closing} style={{marginTop: 52}}>
        <div style={{...body, fontWeight: 700, color: color.accentInk}}>{l.closing}</div>
      </Reveal>
    </SceneFrame>
  );
};
