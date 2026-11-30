import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import '../styles/ui-film.css';
import { attachCues, captionsFromCues, filmLength } from '../lib/films';
import type { Film } from '../lib/types';
import { Icon } from './Icon';

export interface FilmPlayerProps {
  film: Film;
  class?: string;
}

/**
 * Whether the person left the sound off, kept while the app is open so the next film starts the same
 * way. Never stored anywhere else. Nothing ever plays without a press, so sound never starts by itself.
 */
const keepMuted = signal(false);

type Stage = 'poster' | 'loading' | 'playing' | 'paused' | 'ended' | 'error' | 'offline';

const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;

function fullscreenAvailable(): boolean {
  try {
    return document.fullscreenEnabled === true && typeof HTMLVideoElement.prototype.requestFullscreen === 'function';
  } catch {
    return false;
  }
}

/**
 * A short vertical film, poster first. Nothing loads until the person presses play; then it plays inline
 * with the native controls and English captions on. It pauses when the page is left or the tab is hidden.
 * A missing file, an unsupported one or no connection shows one line and "Try again", never a broken player.
 */
export function FilmPlayer({ film, class: cls }: FilmPlayerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState<Stage>(() => (isOnline() ? 'poster' : 'offline'));
  const [started, setStarted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [posterOk, setPosterOk] = useState(true);
  const [canFull, setCanFull] = useState(false);
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const captionsRef = useRef(captions);
  captionsRef.current = captions;
  const length = filmLength(film.seconds);
  /** The artifact page builds its captions track from the bundle's cues instead of a <track> file. */
  const [fromCues] = useState(captionsFromCues);
  const cuesAdded = useRef(false);

  useEffect(() => {
    setCanFull(fullscreenAvailable());
    const onOffline = () => {
      if (stageRef.current === 'poster') setStage('offline');
    };
    const onOnline = () => {
      if (stageRef.current === 'offline') setStage('poster');
    };
    const onHidden = () => {
      if (document.hidden) video.current?.pause();
    };
    addEventListener('offline', onOffline);
    addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      removeEventListener('offline', onOffline);
      removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onHidden);
      // Leaving the page stops the film. (Removing the element pauses it too; this says so.)
      video.current?.pause();
    };
  }, []);

  /** Show or hide the caption track; the native player's own captions menu stays in step through 'change'. */
  const applyCaptions = (on: boolean) => {
    const v = video.current;
    if (!v) return;
    for (const t of Array.from(v.textTracks)) {
      if (t.kind === 'captions' || t.kind === 'subtitles') t.mode = on ? 'showing' : 'hidden';
    }
  };

  // The track is added once the film starts, so captions load with it and not before.
  useEffect(() => {
    if (!started) return;
    const v = video.current;
    if (!v) return;
    if (fromCues && !cuesAdded.current) {
      cuesAdded.current = true;
      attachCues(v, film.cues);
    }
    applyCaptions(captionsRef.current);
    const onChange = () => {
      const t = Array.from(v.textTracks).find((x) => x.kind === 'captions');
      if (t && t.mode !== 'disabled') setCaptions(t.mode === 'showing');
    };
    v.textTracks.addEventListener('change', onChange);
    return () => v.textTracks.removeEventListener('change', onChange);
  }, [started]);

  const fail = () => setStage(isOnline() ? 'error' : 'offline');

  /** Called from the press itself, so iOS lets the film play. */
  const play = () => {
    if (!isOnline()) {
      setStage('offline');
      return;
    }
    const v = video.current;
    if (!v) {
      setStage('poster');
      return;
    }
    const again = stageRef.current === 'error' || stageRef.current === 'offline';
    if (!v.getAttribute('src')) v.src = film.src;
    else if (again) v.load();
    v.preload = 'auto';
    v.muted = keepMuted.value;
    setStarted(true);
    setStage('loading');
    let p: Promise<void> | undefined;
    try {
      p = v.play();
    } catch {
      fail();
      return;
    }
    p?.catch((e: unknown) => {
      const name = (e as { name?: string } | null)?.name;
      // AbortError: a pause or a new load came first. NotAllowedError: the browser wants another press.
      if (name === 'AbortError') return;
      if (name === 'NotAllowedError') setStage('paused');
      else if (v.error) fail();
    });
  };

  const watchFullScreen = () => {
    const v = video.current;
    if (!v) return;
    if (!started || v.paused) play();
    void v.requestFullscreen?.().catch(() => undefined);
  };

  const toggleCaptions = () => {
    const next = !captions;
    setCaptions(next);
    applyCaptions(next);
  };

  const blocked = stage === 'error' || stage === 'offline';
  const titleId = `film-${film.id}-title`;

  return (
    <figure
      class={['ui-film', `is-${stage}`, cls].filter(Boolean).join(' ')}
      data-film={film.id}
      aria-labelledby={titleId}
    >
      <div class="ui-film__frame">
        {stage !== 'offline' || started ? (
          <video
            ref={video}
            class="ui-film__video"
            playsInline
            preload="none"
            poster={started && posterOk ? film.poster : undefined}
            controls={started && !blocked}
            aria-label={film.title}
            onPlaying={() => setStage('playing')}
            onPause={() => {
              const s = stageRef.current;
              if (s === 'playing' || s === 'loading') setStage('paused');
            }}
            onEnded={() => setStage('ended')}
            onError={fail}
            onVolumeChange={(e) => {
              keepMuted.value = (e.currentTarget as HTMLVideoElement).muted;
            }}
          >
            {started && !fromCues ? <track kind="captions" srclang="en" label="English" src={film.captions} default /> : null}
          </video>
        ) : null}

        {!started && stage === 'poster' ? (
          <button type="button" class="ui-film__start" onClick={play} aria-label={`Play the film: ${film.title}, ${length}`}>
            {posterOk ? <img class="ui-film__poster" src={film.poster} alt="" onError={() => setPosterOk(false)} /> : null}
            {!posterOk ? <span class="ui-film__placeholder">{film.title}</span> : null}
            <span class="ui-film__disc" aria-hidden="true">
              <Icon name="play" size={28} />
            </span>
          </button>
        ) : null}

        {blocked ? (
          <div class="ui-film__msg" role="status">
            <p class="ui-film__msg-text">{stage === 'offline' ? 'This film needs a connection.' : 'This film did not load.'}</p>
            <button type="button" class="ui-btn ui-btn--secondary ui-btn--sm" onClick={play}>
              <span class="ui-btn__label">Try again</span>
            </button>
          </div>
        ) : null}
      </div>

      <figcaption class="ui-film__cap">
        <span class="ui-film__title" id={titleId}>
          {film.title}
        </span>
        <span class="ui-film__meta">
          {length}
          {film.look ? `, ${film.look}` : ''}
        </span>
      </figcaption>

      <div class="ui-film__tools">
        <button type="button" class="ui-btn ui-btn--quiet ui-btn--sm ui-film__tool" aria-pressed={captions} onClick={toggleCaptions}>
          <Icon name="captions" size={16} />
          <span class="ui-btn__label">Captions</span>
        </button>
        {canFull && !blocked ? (
          <button type="button" class="ui-btn ui-btn--quiet ui-btn--sm ui-film__tool" onClick={watchFullScreen}>
            <Icon name="expand" size={16} />
            <span class="ui-btn__label">Watch full screen</span>
          </button>
        ) : null}
      </div>
    </figure>
  );
}
