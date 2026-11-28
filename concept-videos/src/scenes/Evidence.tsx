import React from 'react';
import type {ConceptVideoProps} from '../types';
import {color, font, size} from '../theme';
import {BEAT, read} from '../timing';
import {Highlighted} from '../components/Highlighted';
import {Kicker} from '../components/Kicker';
import {Reveal} from '../components/Reveal';
import {SceneFrame} from '../components/SceneFrame';

const plan = (p: ConceptVideoProps) => {
  const e = p.evidence;
  const setup = 14;
  const finding = setup + read(e.setup) + BEAT;
  const before = e.finding.slice(0, Math.max(0, e.finding.indexOf(e.findingHighlight)));
  const mark = finding + read(before) + 4;
  return {setup, finding, mark, d: finding + read(e.finding) + BEAT * 2};
};
export const evidenceDuration = (p: ConceptVideoProps) => plan(p).d;

const body: React.CSSProperties = {
  fontFamily: font.read,
  fontSize: size.body,
  lineHeight: 1.32,
  color: color.inkBody,
};

export const Evidence: React.FC<{p: ConceptVideoProps}> = ({p}) => {
  const t = plan(p);
  const e = p.evidence;
  return (
    <SceneFrame d={t.d} justify="flex-start">
      <Kicker text={e.kicker} />
      <Reveal at={4}>
        <div
          style={{
            fontFamily: font.ui,
            fontSize: size.label,
            color: color.inkMuted,
            marginBottom: 44,
          }}
        >
          {e.byline}
        </div>
      </Reveal>
      <Reveal at={t.setup} dimAt={t.finding} dimTo={0.78}>
        <div style={body}>{e.setup}</div>
      </Reveal>
      <Reveal at={t.finding} style={{marginTop: 40}}>
        <div style={{...body, color: color.inkStrong}}>
          <Highlighted text={e.finding} phrase={e.findingHighlight} at={t.mark} />
        </div>
      </Reveal>
      <div style={{flex: 1}} />
      <Reveal at={t.setup}>
        <div
          style={{
            fontFamily: font.ui,
            fontSize: size.meta,
            color: color.inkFaint,
            borderTop: `2px solid ${color.line}`,
            paddingTop: 20,
          }}
        >
          Source: {e.source}
        </div>
      </Reveal>
    </SceneFrame>
  );
};
