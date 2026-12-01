import { SLS_ADVISING } from '../lib/official';
import { Icon } from './Icon';

export interface AudienceNoteProps {
  class?: string;
}

/**
 * Who the guide is for. The link is public, so a student could take the advising desk for a way to ask the
 * department something. This one line says it is an advisor's study tool, where a student should go instead,
 * and that nothing typed here reaches the department.
 */
export function AudienceNote({ class: cls }: AudienceNoteProps) {
  return (
    <p class={cls ? `ui-audience ${cls}` : 'ui-audience'}>
      <Icon name="info" size={16} />
      <span>
        This is an advisor’s study tool. If you are a student with a question about your own plan, contact{' '}
        <a href={SLS_ADVISING.url} target="_blank" rel="noopener">
          Second Language Studies (SLS) advising
          <span class="u-visually-hidden"> (opens in a new tab)</span>
        </a>
        . Nothing you type here is sent to the department.
      </span>
    </p>
  );
}
