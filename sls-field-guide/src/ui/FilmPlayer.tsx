import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import '../styles/ui-film.css';
import { attachCues, captionAt, captionsFromCues, clock, filmLength, fullscreenRoute } from '../lib/films';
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
/** 'element': the Fullscreen API on the player's frame. 'page': the frame fixed over the page's viewport. */
type Full = 'off' | 'element' | 'page';

type VideoX = HTMLVideoElement & { webkitDisplayingFullscreen?: boolean; webkitPresentationMode?: string };
type DocX = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => void;
  pictureInPictureElement?: Element | null;
};
type FrameX = HTMLDivElement & { webkitRequestFullscreen?: () => void };

const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;
const fsElement = (): Element | null => {
  const d = document as DocX;
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
};

/**
 * True while the browser shows the video element itself, in its own full screen or picture in picture.
 * The caption overlay cannot be seen there, so the hidden text track is shown instead.
 */
function presentedNatively(v: VideoX | null): boolean {
  if (!v) return false;
  const d = document as DocX;
  return (
    fsElement() === v ||
    d.pictureInPictureElement === v ||
    v.webkitDisplayingFullscreen === true ||
    (typeof v.webkitPresentationMode === 'string' && v.webkitPresentationMode !== 'inline')
  );
}

const isCaptionTrack = (t: TextTrack) => t.kind === 'captions' || t.kind === 'subtitles';

/**
 * A short vertical film, poster first. Nothing loads until the person presses play; then it plays inline
 * with the player's own controls (play, position, sound) and English captions on. The captions are drawn
 * by the player from the bundle's cues, so they show in its full-screen mode too. It pauses when the page
 * is left or the tab is hidden. A missing file, an unsupported one or no connection shows one line and
 * "Try again", never a broken player.
 */
export function FilmPlayer({ film, class: cls }: FilmPlayerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const fullBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [stage, setStage] = useState<Stage>(() => (isOnline() ? 'poster' : 'offline'));
  const [started, setStarted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [posterOk, setPosterOk] = useState(true);
  const [full, setFull] = useState<Full>('off');
  const [native, setNative] = useState(false);
  const [cue, setCue] = useState('');
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(film.seconds);
  const [muted, setMuted] = useState(keepMuted.value);
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const captionsRef = useRef(captions);
  captionsRef.current = captions;
  const fullRef = useRef<Full>(full);
  const nativeRef = useRef(false);
  const cueRef = useRef('');
  /** The scroll position and overflow styles to put back when full screen closes. */
  const lock = useRef<{ x: number; y: number; html: string; body: string; page: boolean } | null>(null);
  const length = filmLength(film.seconds);
  /** Captions are drawn from the bundle's cues. Only a plain-site film without cues falls back to its .vtt. */
  const hasCues = !!film.cues?.length;
  const [trackFile] = useState(() => !hasCues && !captionsFromCues());
  const cuesAdded = useRef(false);

  const captionTrack = (): TextTrack | null => {
    const v = video.current;
    return v ? Array.from(v.textTracks).find(isCaptionTrack) ?? null : null;
  };

  /**
   * The text track's mode: off is 'disabled'; on is 'hidden' while the overlay draws the captions, and
   * 'showing' only where the overlay cannot (the video presented natively, or no cues): never both at once.
   */
  const applyTrack = (on = captionsRef.current, nat = nativeRef.current) => {
    const v = video.current;
    if (!v) return;
    const mode: TextTrackMode = !on ? 'disabled' : nat || !hasCues ? 'showing' : 'hidden';
    for (const t of Array.from(v.textTracks)) if (isCaptionTrack(t) && t.mode !== mode) t.mode = mode;
  };

  const syncCue = () => {
    const v = video.current;
    const c = v && hasCues ? captionAt(film.cues, v.currentTime) : '';
    if (c !== cueRef.current) {
      cueRef.current = c;
      setCue(c);
    }
  };

  /** Follow the browser's own presentation of the video, and a full screen left with Escape or the browser's own control. */
  const syncPresentation = (begin?: boolean) => {
    const v = video.current as VideoX | null;
    const nat = begin === true ? true : presentedNatively(v);
    if (nat !== nativeRef.current) {
      nativeRef.current = nat;
      setNative(nat);
      applyTrack(captionsRef.current, nat);
    }
    const fe = fsElement();
    if (fullRef.current === 'element' && fe !== frame.current) closeFull();
    else if (fullRef.current !== 'element' && fe && fe === frame.current) {
      fullRef.current = 'element';
      setFull('element');
    }
  };

  const unlock = () => {
    const l = lock.current;
    if (!l) return;
    lock.current = null;
    if (l.page) {
      document.documentElement.style.overflow = l.html;
      document.body.style.overflow = l.body;
    }
    if (scrollX !== l.x || scrollY !== l.y) scrollTo(l.x, l.y);
  };

  const closeFull = () => {
    const was = fullRef.current;
    if (was === 'off') return;
    fullRef.current = 'off';
    setFull('off');
    if (was === 'element' && fsElement() === frame.current) {
      const d = document as DocX;
      try {
        if (d.exitFullscreen) void d.exitFullscreen().catch(() => undefined);
        else d.webkitExitFullscreen?.();
      } catch {
        /* already out */
      }
    }
  };

  useEffect(() => {
    const onOffline = () => {
      if (stageRef.current === 'poster') setStage('offline');
    };
    const onOnline = () => {
      if (stageRef.current === 'offline') setStage('poster');
    };
    const onHidden = () => {
      if (document.hidden) video.current?.pause();
    };
    const onFs = () => syncPresentation();
    addEventListener('offline', onOffline);
    addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onHidden);
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      removeEventListener('offline', onOffline);
      removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onHidden);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      // Leaving the page stops the film and gives the page back. (Removing the element pauses it too.)
      video.current?.pause();
      if (fullRef.current === 'element' && fsElement() === frame.current) closeFull();
      fullRef.current = 'off';
      unlock();
    };
  }, []);

  // The captions track is added once the film starts, so nothing about captions loads before it.
  useEffect(() => {
    if (!started) return;
    const v = video.current as VideoX | null;
    if (!v) return;
    if (hasCues && !cuesAdded.current) {
      cuesAdded.current = true;
      attachCues(v, film.cues);
    }
    applyTrack();
    syncCue();
    // The browser's own captions menu (only reachable in its own presentation) or the system's captions
    // setting may change the track: follow it, and keep the overlay the one that draws.
    const onChange = () => {
      const t = captionTrack();
      if (!t) return;
      if (nativeRef.current || !hasCues) {
        const on = t.mode === 'showing';
        if (on !== captionsRef.current) {
          captionsRef.current = on;
          setCaptions(on);
        }
        return;
      }
      if (t.mode === 'showing') {
        if (!captionsRef.current) {
          captionsRef.current = true;
          setCaptions(true);
        }
        applyTrack(true, false);
      } else if (t.mode === 'disabled' && captionsRef.current) {
        captionsRef.current = false;
        setCaptions(false);
      }
    };
    const begin = () => syncPresentation(true);
    const end = () => syncPresentation();
    v.textTracks.addEventListener('change', onChange);
    const events: [string, () => void][] = [
      ['webkitbeginfullscreen', begin], ['webkitendfullscreen', end], ['webkitpresentationmodechanged', end],
      ['enterpictureinpicture', begin], ['leavepictureinpicture', end],
    ];
    for (const [n, f] of events) v.addEventListener(n, f);
    return () => {
      v.textTracks.removeEventListener('change', onChange);
      for (const [n, f] of events) v.removeEventListener(n, f);
    };
  }, [started]);

  // While playing, the caption follows the picture frame by frame (timeupdate alone comes about 4 times a second).
  useEffect(() => {
    if (stage !== 'playing' || !hasCues) return;
    let id = 0;
    const tick = () => {
      syncCue();
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [stage]);

  // Full screen: the close button takes focus; on the page route Escape closes and Tab stays inside.
  useEffect(() => {
    if (full === 'off') {
      if (lock.current) {
        unlock();
        // While the browser is still leaving its full screen, the page outside it cannot take focus yet.
        const back = () => fullBtn.current?.focus({ preventScroll: true });
        if (fsElement()) document.addEventListener('fullscreenchange', back, { once: true });
        else back();
      }
      return;
    }
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullRef.current === 'page') {
        e.preventDefault();
        closeFull();
        return;
      }
      if (e.key !== 'Tab') return;
      const f = frame.current;
      if (!f) return;
      const items = Array.from(f.querySelectorAll<HTMLElement>('button, input')).filter((x) => !x.hasAttribute('disabled') && x.getClientRects().length > 0);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const a = document.activeElement;
      if (!a || !f.contains(a)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && a === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && a === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [full]);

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

  const playing = stage === 'playing' || stage === 'loading';
  const togglePlay = () => {
    const v = video.current;
    if (!v) return;
    if (!started || v.paused || v.ended) play();
    else v.pause();
  };

  const seek = (e: Event) => {
    const v = video.current;
    const to = Number((e.currentTarget as HTMLInputElement).value);
    if (!v || !Number.isFinite(to)) return;
    v.currentTime = to;
    setTime(to);
    syncCue();
  };

  const toggleMute = () => {
    const v = video.current;
    if (v) v.muted = !v.muted;
  };

  const openPageMode = () => {
    const de = document.documentElement;
    lock.current = { x: scrollX, y: scrollY, html: de.style.overflow, body: document.body.style.overflow, page: true };
    de.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    fullRef.current = 'page';
    setFull('page');
  };

  /** Full screen is ours, with the captions and controls in it: the frame, never the bare <video>. */
  const watchFullScreen = () => {
    if (fullRef.current !== 'off') return;
    const v = video.current;
    if (!started || !v || v.paused) play();
    const f = frame.current as FrameX | null;
    if (!f) return;
    if (fullscreenRoute(document as DocX, f) === 'element') {
      lock.current = { x: scrollX, y: scrollY, html: '', body: '', page: false };
      try {
        const p = f.requestFullscreen ? f.requestFullscreen() : (f.webkitRequestFullscreen?.(), undefined);
        // The state follows 'fullscreenchange'; a refusal (an iframe without permission, say) uses the page route.
        p?.catch(() => {
          if (fullRef.current === 'off') {
            lock.current = null;
            openPageMode();
          }
        });
        return;
      } catch {
        lock.current = null;
      }
    }
    openPageMode();
  };

  const toggleCaptions = () => {
    const next = !captionsRef.current;
    captionsRef.current = next;
    setCaptions(next);
    applyTrack(next);
  };

  const blocked = stage === 'error' || stage === 'offline';
  const titleId = `film-${film.id}-title`;
  const dur = duration > 0 ? duration : film.seconds;
  const showCue = started && !blocked && captions && hasCues && !native && cue !== '';
  const isFull = full !== 'off';

  return (
    <figure
      class={['ui-film', `is-${stage}`, isFull ? 'is-full' : '', cls].filter(Boolean).join(' ')}
      data-film={film.id}
      aria-labelledby={titleId}
    >
      <div
        ref={frame}
        class={['ui-film__frame', isFull ? `ui-film__frame--full ui-film__frame--${full}` : ''].filter(Boolean).join(' ')}
        role={isFull ? 'dialog' : undefined}
        aria-modal={isFull ? 'true' : undefined}
        aria-label={isFull ? `${film.title}, full screen` : undefined}
      >
        {stage !== 'offline' || started ? (
          <video
            ref={video}
            class="ui-film__video"
            playsInline
            preload="none"
            poster={started && posterOk ? film.poster : undefined}
            disableRemotePlayback
            {...{ controlsList: 'nofullscreen', 'webkit-playsinline': '' }}
            aria-label={film.title}
            onClick={started && !blocked ? togglePlay : undefined}
            onPlaying={() => setStage('playing')}
            onPause={() => {
              const s = stageRef.current;
              if (s === 'playing' || s === 'loading') setStage('paused');
            }}
            onEnded={() => setStage('ended')}
            onError={fail}
            onTimeUpdate={(e) => {
              setTime((e.currentTarget as HTMLVideoElement).currentTime);
              syncCue();
            }}
            onSeeked={syncCue}
            onDurationChange={(e) => {
              const d = (e.currentTarget as HTMLVideoElement).duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onVolumeChange={(e) => {
              const m = (e.currentTarget as HTMLVideoElement).muted;
              keepMuted.value = m;
              setMuted(m);
            }}
          >
            {started && trackFile ? <track kind="captions" srclang="en" label="English" src={film.captions} default /> : null}
          </video>
        ) : null}

        {/* The narration is the sound itself; screen readers are not read each line again. */}
        {showCue ? (
          <div class="ui-film__cc" aria-hidden="true">
            <span class="ui-film__cc-text">{cue}</span>
          </div>
        ) : null}

        {started && !blocked ? (
          <div class="ui-film__bar">
            <button type="button" class="ui-film__ctl" aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay}>
              <Icon name={playing ? 'pause' : 'play'} size={20} />
            </button>
            <input
              type="range"
              class="ui-film__seek"
              min="0"
              max={dur}
              step="0.1"
              value={Math.min(time, dur)}
              aria-label="Position in the film"
              aria-valuetext={`${clock(time)} of ${clock(dur)}`}
              onInput={seek}
            />
            <span class="ui-film__time" aria-hidden="true">
              {clock(time)} / {clock(dur)}
            </span>
            <button type="button" class="ui-film__ctl" aria-label="Mute" aria-pressed={muted} onClick={toggleMute}>
              <Icon name={muted ? 'speaker-off' : 'speaker'} size={20} />
            </button>
          </div>
        ) : null}

        {isFull ? (
          <div class="ui-film__top">
            <button type="button" class="ui-film__chip" aria-pressed={captions} onClick={toggleCaptions}>
              <Icon name="captions" size={18} />
              <span>Captions</span>
            </button>
            <button ref={closeBtn} type="button" class="ui-film__chip" aria-label="Close full screen" onClick={closeFull}>
              <Icon name="close" size={18} />
              <span>Close</span>
            </button>
          </div>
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
      {/* Holds the frame's place on the page while it fills the screen, so closing puts everything back. */}
      {isFull ? <div class="ui-film__spacer" aria-hidden="true" /> : null}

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
        {!blocked ? (
          <button ref={fullBtn} type="button" class="ui-btn ui-btn--quiet ui-btn--sm ui-film__tool" onClick={watchFullScreen}>
            <Icon name="expand" size={16} />
            <span class="ui-btn__label">Watch full screen</span>
          </button>
        ) : null}
      </div>
    </figure>
  );
}
