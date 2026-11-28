import React from 'react';
import {color, font, size} from '../theme';
import {Reveal} from './Reveal';

/** Small accent label that names what a scene is for. */
export const Kicker: React.FC<{text: string; at?: number}> = ({text, at = 0}) => (
  <Reveal at={at}>
    <div
      style={{
        fontFamily: font.ui,
        fontWeight: 700,
        fontSize: size.label,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: color.accentInk,
        marginBottom: 28,
      }}
    >
      {text}
    </div>
  </Reveal>
);
