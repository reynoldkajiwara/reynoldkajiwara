/** Preferences: what the guide aims at, how much it asks each day, how it looks, and the learner's data. */
import { useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { content } from '../../lib/content';
import { isoDay } from '../../lib/dates';
import { isSiteApp, isStandalone } from '../../lib/install';
import { can, saveFile } from '../../lib/platform';
import { go, href } from '../../lib/router';
import { deviceStorage, exportState, importState, resetAll, setPrefs, state } from '../../lib/store';
import type { Goal, Prefs as PrefsState } from '../../lib/types';
import {
  Button, Cluster, Icon, InlineConfirm, Page, PageHeader, RadioCards, SaveStatus, Section, Segmented, Stack, Toggle, toast,
} from '../../ui';
import { FocusPicker, GOAL_OPTIONS, plural } from './shared';

type PerDay = '1' | '2' | '3';
const MAX_BACKUP_BYTES = 8 * 1024 * 1024;

/** A labelled setting whose control has no visible label of its own (a Segmented). */
function Setting({ label, hint, children }: { label: string; hint?: string; children: ComponentChildren }) {
  return (
    <div class="today-setting">
      <p class="today-setting__label">{label}</p>
      {hint ? <p class="today-setting__hint">{hint}</p> : null}
      <div class="today-setting__control">{children}</div>
    </div>
  );
}

export function Prefs() {
  const ix = content.value;
  const prefs = state.value.prefs;
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState<{ ok: boolean; text: string } | null>(null);

  if (!ix) return null;

  const perDay = String(Math.min(3, Math.max(1, Math.round(prefs.newPerDay) || 1))) as PerDay;
  const cloud = can.value.cloud;

  const where = cloud
    ? 'Your progress, notes and settings are kept in your Claude account and on this device. Only you can see them.'
    : deviceStorage.value && isSiteApp() && isStandalone()
      ? 'Your progress, notes and settings are kept on this iPhone, inside this app, and nowhere else. Nothing is sent anywhere. Use “Save a backup file” now and then: that file is what protects your progress if the app is removed or the iPhone is replaced.'
      : deviceStorage.value
      ? 'Your progress, notes and settings are kept on this device, in this browser. Nothing is sent anywhere. A backup file is the way to move them or keep a spare copy.'
      : 'This browser is not letting the guide keep data, so progress lasts for this visit only. Save a backup file before you leave to keep it.';

  const saveBackup = async () => {
    setBusy(true);
    try {
      const ok = await saveFile(`ao-backup-${isoDay()}.json`, exportState());
      if (ok) toast('Backup file saved', { kind: 'done' });
      else toast('The backup file was not saved. Try again, and allow the download if you are asked.', { kind: 'caution' });
    } catch {
      toast('The backup file was not saved. Try again, and allow the download if you are asked.', { kind: 'caution' });
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      setRestored({ ok: false, text: 'That file is too large to be a backup from this app. Choose a file made with "Save a backup file".' });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setRestored({ ok: false, text: 'The file could not be read. Choose it again, or pick another backup file.' });
      return;
    }
    try {
      const r = importState(text);
      setRestored({
        ok: true,
        text: `The backup held ${plural(r.cards, 'question card', 'question cards')}, ${plural(r.concepts, 'concept record', 'concept records')} and ${plural(r.notes, 'field note', 'field notes')}. They were merged with what is here. Where both had the same record, the newer one was kept.`,
      });
      toast('Backup restored', { kind: 'done' });
    } catch {
      setRestored({ ok: false, text: 'That file is not a backup from this app. Choose a file made with "Save a backup file".' });
    }
  };

  return (
    <Page>
      <PageHeader title="Preferences" back={{ href: href('today'), label: 'Today' }} lede="What the guide aims at, how much it asks of you each day, and where your work is kept. Changes take effect at once." />

      <Section title="Your study">
        <Stack gap={6}>
          <RadioCards<Goal>
            legend="What do you want from this?"
            hint="Choose any that fit."
            multiple
            columns={2}
            options={GOAL_OPTIONS}
            value={prefs.goals}
            onChange={(goals) => setPrefs({ goals })}
          />
          <FocusPicker
            ix={ix}
            legend="Focus strands"
            hint="New ideas come from these first, up to three. The rest of the field stays open."
            value={prefs.focus}
            onChange={(focus) => setPrefs({ focus })}
          />
        </Stack>
      </Section>

      <Section title="Each day">
        <Stack gap={5}>
          <RadioCards<PrefsState['minutes']>
            legend="Minutes a day"
            hint="Sets how long the daily review runs."
            compact
            options={[
              { value: 5, label: '5 min' },
              { value: 10, label: '10 min' },
              { value: 20, label: '20 min' },
            ]}
            value={prefs.minutes}
            onChange={(minutes) => setPrefs({ minutes })}
          />
          <Setting label="New concepts a day" hint="How many new ideas the plan offers. Each lesson takes about four minutes, and each adds a few review questions later.">
            <Segmented<PerDay>
              label="New concepts a day"
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3', label: '3' },
              ]}
              value={perDay}
              onChange={(v) => setPrefs({ newPerDay: Number(v) })}
            />
          </Setting>
          <Toggle
            label="Ask how sure I am"
            hint="Before each answer is revealed. Comparing how sure you felt with how it went shows which ideas only feel familiar, and it times the next review better."
            checked={prefs.confidenceChecks}
            onChange={(confidenceChecks) => setPrefs({ confidenceChecks })}
          />
        </Stack>
      </Section>

      <Section title="Appearance">
        <Stack gap={5}>
          <Setting label="Theme">
            <Segmented<PrefsState['theme']>
              label="Theme"
              options={[
                { value: 'system', label: 'Match device' },
                { value: 'light', label: 'Light', icon: 'sun' },
                { value: 'dark', label: 'Dark', icon: 'moon' },
              ]}
              value={prefs.theme}
              onChange={(theme) => setPrefs({ theme })}
            />
          </Setting>
          <Toggle label="Calm motion" hint="Turns off movement, whatever your device setting." checked={prefs.calm} onChange={(calm) => setPrefs({ calm })} />
        </Stack>
      </Section>

      <Section title="Your data">
        <Stack gap={5}>
          <div class="today-data">
            <SaveStatus />
            <p class="today-data__text">{where}</p>
          </div>

          <div class="today-data">
            <h3 class="today-data__title">Backup</h3>
            <p class="today-data__text">
              A backup file holds everything you have made here: review history, notes, written answers and settings.
              Restoring merges a backup into what is here. It never removes anything.
            </p>
            <Cluster>
              <Button icon="download" disabled={busy} onClick={() => void saveBackup()}>
                Save a backup file
              </Button>
              <Button icon="upload" onClick={() => fileRef.current?.click()}>
                Restore from a backup
              </Button>
            </Cluster>
            <input
              ref={fileRef}
              class="today-data__file"
              type="file"
              accept="application/json,.json"
              aria-label="Backup file to restore"
              tabIndex={-1}
              hidden
              onChange={(e) => void onFile(e)}
            />
            <p class={`today-data__result${restored ? (restored.ok ? ' is-ok' : ' has-error') : ''}`} role="status">
              {restored ? (
                <>
                  <Icon name={restored.ok ? 'check' : 'warning'} size={16} />
                  <span>{restored.text}</span>
                </>
              ) : null}
            </p>
          </div>

          <div class="today-data">
            <h3 class="today-data__title">Start over</h3>
            <p class="today-data__text">
              Erasing clears every review, note, written answer and setting{cloud ? ', here and in your Claude account' : ' on this device'}.
              It cannot be undone, so save a backup file first if you might want any of it back.
            </p>
            <div>
              <InlineConfirm
                label="Erase everything"
                icon="trash"
                variant="danger"
                question="Erase all progress, notes and settings?"
                confirmLabel="Yes, erase"
                cancelLabel="No, keep it"
                onConfirm={() => {
                  resetAll();
                  toast('Everything erased', { kind: 'done' });
                  go('today');
                }}
              />
            </div>
          </div>
        </Stack>
      </Section>

      <p class="today-prefs__about">
        <a href={href('about')}>About this guide: how the content was made and checked</a>
      </p>
    </Page>
  );
}
