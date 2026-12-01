/** Welcome: three short questions, each skippable, then straight into the first lesson. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { APP_NAME, APP_TAGLINE } from '../../lib/brand';
import { content } from '../../lib/content';
import { todayPlan } from '../../lib/plan';
import { can } from '../../lib/platform';
import { go, route } from '../../lib/router';
import { deviceStorage, setPrefs, state } from '../../lib/store';
import type { Goal, Prefs as PrefsState, StrandId } from '../../lib/types';
import { AudienceNote, Button, Icon, Meter, Page, PageHeader, RadioCards } from '../../ui';
import { FocusPicker, GOAL_OPTIONS, MINUTE_OPTIONS, NEW_FOR_MINUTES, focusForGoals } from './shared';

const STEPS = 3;

export function Welcome() {
  const ix = content.value;
  const prefs = state.value.prefs;
  const [step, setStep] = useState(0);
  const [goals, setGoals] = useState<Goal[]>(prefs.goals);
  const [focus, setFocus] = useState<StrandId[]>(prefs.focus);
  // Once the learner picks strands themselves, their goals no longer pre-select for them.
  const [focusTouched, setFocusTouched] = useState(prefs.focus.length > 0);
  const [minutes, setMinutes] = useState<PrefsState['minutes']>(prefs.minutes);

  // After a step change, put focus at the top of the new step. The first render is left to the shell (it focuses the h1).
  const countRef = useRef<HTMLParagraphElement>(null);
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    countRef.current?.focus();
    countRef.current?.scrollIntoView({ block: 'start' });
  }, [step]);

  if (!ix) return null;

  const finish = (patch: Partial<PrefsState>) => {
    setPrefs({ ...patch, welcomed: true });
    const first = todayPlan(ix, state.value).next[0];
    // From #welcome, replace it so Back does not land on the questions again. From Today, push, so
    // closing the lesson comes back to Today.
    const replace = route.value.name === 'welcome';
    if (first) go('learn', first.id, { replace });
    else go('today', undefined, { replace });
  };

  const leaveGoals = (chosen: Goal[]) => {
    if (!focusTouched) setFocus(focusForGoals(chosen));
    setStep(1);
  };

  const where = can.value.cloud
    ? 'Your progress is kept in your Claude account, so it follows you to other devices.'
    : deviceStorage.value
      ? 'Your progress is kept on this device, in this browser.'
      : 'This browser is not keeping data, so progress lasts for this visit only.';

  return (
    <Page class="today-welcome">
      <PageHeader
        eyebrow={APP_TAGLINE}
        title={<span lang="haw">{APP_NAME}</span>}
        lede={
          step === 0 ? (
            <>
              In Hawaiian, <span lang="haw">aʻo</span> means both to learn and to teach. This is a field guide to Second
              Language Studies, built for a few minutes a day. Three quick questions set it up.
            </>
          ) : undefined
        }
      />

      <AudienceNote class="today-welcome__audience" />

      <div class="today-welcome__progress">
        <p class="today-welcome__count" ref={countRef} tabIndex={-1}>
          Step {step + 1} of {STEPS}
        </p>
        <Meter value={step + 1} max={STEPS} label="Setup" valueText={`Step ${step + 1} of ${STEPS}`} size="sm" tone="ink" />
      </div>

      {step === 0 ? (
        <div class="today-welcome__step">
          <RadioCards<Goal>
            legend="What do you want from this?"
            hint="Choose any that fit. This decides where the guide starts, not what it covers."
            multiple
            columns={2}
            options={GOAL_OPTIONS}
            value={goals}
            onChange={setGoals}
          />
          <div class="today-welcome__actions">
            <Button variant="primary" iconAfter="chevron-right" onClick={() => leaveGoals(goals)}>
              Continue
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                setGoals(prefs.goals);
                leaveGoals(prefs.goals);
              }}
            >
              Skip this step
            </Button>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div class="today-welcome__step">
          <FocusPicker
            ix={ix}
            legend="Where do you want to start?"
            hint="Choose up to three strands. New ideas come from these first. The rest of the field stays open."
            value={focus}
            onChange={(next) => {
              setFocus(next);
              setFocusTouched(true);
            }}
          />
          <div class="today-welcome__actions">
            <Button variant="primary" iconAfter="chevron-right" onClick={() => setStep(2)}>
              Continue
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                setFocus(prefs.focus);
                setFocusTouched(prefs.focus.length > 0);
                setStep(2);
              }}
            >
              Skip this step
            </Button>
            <Button variant="quiet" icon="back" class="today-welcome__back" onClick={() => setStep(0)}>
              Back
            </Button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div class="today-welcome__step">
          <RadioCards<PrefsState['minutes']>
            legend="How much time on a normal day?"
            hint="A lesson takes about four minutes. You can change this at any time in Preferences."
            compact
            options={MINUTE_OPTIONS}
            value={minutes}
            onChange={setMinutes}
          />
          <p class="today-welcome__where">
            <Icon name={can.value.cloud ? 'cloud' : 'device'} size={16} />
            <span>{where}</span>
          </p>
          <div class="today-welcome__actions">
            <Button
              variant="primary"
              iconAfter="chevron-right"
              onClick={() => finish({ goals, focus, minutes, newPerDay: NEW_FOR_MINUTES[minutes] })}
            >
              Start the first lesson
            </Button>
            <Button variant="quiet" onClick={() => finish({ goals, focus })}>
              Skip this step
            </Button>
            <Button variant="quiet" icon="back" class="today-welcome__back" onClick={() => setStep(1)}>
              Back
            </Button>
          </div>
        </div>
      ) : null}
    </Page>
  );
}
