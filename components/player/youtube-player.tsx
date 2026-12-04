"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Gauge, Maximize, Minimize, Pause, Play, RotateCcw, SkipForward, Volume1, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

// ── Minimal YouTube IFrame API types ──────────────────────────────────
type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  setVolume(v: number): void;
  getVolume(): number;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  setPlaybackRate(r: number): void;
  destroy(): void;
};
type YTNamespace = {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
  PlayerState: { ENDED: 0; PLAYING: 1; PAUSED: 2; BUFFERING: 3; CUED: 5 };
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT!);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      reject(new Error("Couldn't load the video player"));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const REPORT_EVERY_MS = 15_000;

function fmt(t: number) {
  if (!Number.isFinite(t) || t < 0) t = 0;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export type WatchReport = { positionSeconds: number; durationSeconds: number; watchedDelta: number };

/** Imperative handle so other UI (e.g. timestamped notes) can read and set the playhead. */
export type PlayerControl = { getTime: () => number; seekTo: (seconds: number) => void };

type Props = {
  videoId: string;
  title: string;
  startAt?: number;
  onReport?: (report: WatchReport) => void;
  onEnded?: () => void;
  onNext?: () => void;
  controlRef?: React.MutableRefObject<PlayerControl | null>;
};

/**
 * Distraction-free YouTube player: youtube-nocookie + IFrame API with native
 * controls disabled, custom controls, and a transparent overlay that swallows
 * clicks on YouTube's title, logo and "Watch on YouTube" link, plus the context menu.
 */
export function YouTubePlayer({ videoId, title, startAt = 0, onReport, onEnded, onNext, controlRef }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [current, setCurrent] = useState(startAt);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  // Watch tracking (excludes seeks: only small forward steps count as watched).
  const lastTime = useRef(startAt);
  const watched = useRef(0);
  const lastReport = useRef(Date.now());
  const reportRef = useRef(onReport);
  reportRef.current = onReport;
  const endedRef = useRef(onEnded);
  endedRef.current = onEnded;
  const rateRef = useRef(1);

  const flush = useCallback(() => {
    const p = playerRef.current;
    if (!p || !reportRef.current) return;
    const delta = watched.current;
    watched.current = 0;
    lastReport.current = Date.now();
    const position = p.getCurrentTime?.() ?? 0;
    const dur = p.getDuration?.() ?? 0;
    if (delta < 1 && position < 1) return;
    reportRef.current({ positionSeconds: position, durationSeconds: dur, watchedDelta: delta });
  }, []);

  // Create the player.
  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;
    // YouTube replaces this element with an iframe; keep it out of React's tree.
    const mount = document.createElement("div");
    mount.className = "size-full";
    host.appendChild(mount);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        playerRef.current = new YT.Player(mount, {
          host: "https://www.youtube-nocookie.com",
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            controls: 0,
            modestbranding: 1,
            rel: 0,
            disablekb: 1,
            iv_load_policy: 3,
            playsinline: 1,
            fs: 0,
            enablejsapi: 1,
            origin: window.location.origin,
            start: Math.floor(startAt),
          },
          events: {
            onReady: (e: { target: YTPlayer }) => {
              setReady(true);
              setDuration(e.target.getDuration());
              setVolume(e.target.getVolume());
              setMuted(e.target.isMuted());
            },
            onStateChange: (e: { data: number }) => {
              const S = YT.PlayerState;
              setBuffering(e.data === S.BUFFERING);
              if (e.data === S.PLAYING) {
                setPlaying(true);
                setStarted(true);
                setEnded(false);
                setDuration(playerRef.current?.getDuration() ?? 0);
                lastTime.current = playerRef.current?.getCurrentTime() ?? 0;
              } else if (e.data === S.PAUSED) {
                setPlaying(false);
                flush();
              } else if (e.data === S.ENDED) {
                setPlaying(false);
                setEnded(true);
                flush();
                endedRef.current?.();
              }
            },
            onError: () => setError("This video can't be played right now."),
          },
        });
      })
      .catch((err: Error) => !cancelled && setError(err.message));

    return () => {
      cancelled = true;
      flush();
      playerRef.current?.destroy();
      playerRef.current = null;
      host.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  // Poll time while playing.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      const t = p.getCurrentTime();
      const delta = t - lastTime.current;
      if (delta > 0 && delta < 1.5 * rateRef.current + 0.75) watched.current += delta;
      lastTime.current = t;
      setCurrent(t);
      if (Date.now() - lastReport.current > REPORT_EVERY_MS) flush();
    }, 500);
    return () => window.clearInterval(id);
  }, [playing, flush]);

  // Report when the tab is hidden; track fullscreen changes.
  useEffect(() => {
    const onVis = () => document.visibilityState === "hidden" && flush();
    const onFs = () => setFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [flush]);

  // Auto-hide controls while playing.
  useEffect(() => {
    if (!playing || speedOpen) {
      setControlsVisible(true);
      return;
    }
    const t = window.setTimeout(() => setControlsVisible(false), 2500);
    return () => window.clearTimeout(t);
  }, [playing, controlsVisible, speedOpen]);

  const p = () => playerRef.current;
  const toggle = () => {
    if (!ready) return;
    if (ended) {
      p()?.seekTo(0, true);
      p()?.playVideo();
      return;
    }
    if (playing) p()?.pauseVideo();
    else p()?.playVideo();
  };
  const seek = (t: number) => {
    const clamped = Math.max(0, Math.min(duration || t, t));
    p()?.seekTo(clamped, true);
    lastTime.current = clamped;
    setCurrent(clamped);
  };
  const changeVolume = (v: number) => {
    p()?.setVolume(v);
    setVolume(v);
    if (v > 0 && muted) {
      p()?.unMute();
      setMuted(false);
    }
  };
  const toggleMute = () => {
    if (muted) p()?.unMute();
    else p()?.mute();
    setMuted(!muted);
  };
  const changeRate = (r: number) => {
    p()?.setPlaybackRate(r);
    rateRef.current = r;
    setRate(r);
    setSpeedOpen(false);
  };
  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => undefined);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    const keys: Record<string, () => void> = {
      " ": toggle,
      k: toggle,
      ArrowRight: () => seek(current + 5),
      ArrowLeft: () => seek(current - 5),
      l: () => seek(current + 10),
      j: () => seek(current - 10),
      f: toggleFullscreen,
      m: toggleMute,
    };
    const fn = keys[e.key];
    if (fn) {
      e.preventDefault();
      fn();
      setControlsVisible(true);
    }
  };

  useEffect(() => {
    if (!controlRef) return;
    controlRef.current = {
      getTime: () => playerRef.current?.getCurrentTime?.() ?? 0,
      seekTo: (t: number) => {
        seek(t);
        playerRef.current?.playVideo();
      },
    };
    return () => {
      controlRef.current = null;
    };
  });

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;
  const pct = duration ? (current / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseMove={() => setControlsVisible(true)}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        "group/player relative aspect-video w-full overflow-hidden rounded-2xl bg-[#0B0B0C] shadow-lift outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
        fullscreen && "rounded-none",
        playing && !controlsVisible && "cursor-none",
      )}
      role="region"
      aria-label={`Video: ${title}`}
    >
      <div ref={hostRef} className="absolute inset-0 [&_iframe]:size-full" />

      {/* Click shield: blocks YouTube's title, logo, "Watch on YouTube" and end-screen links. */}
      <div
        className="absolute inset-0 z-10"
        onClick={toggle}
        onDoubleClick={toggleFullscreen}
        aria-hidden
      />

      {/* Poster before first play */}
      {!started && !error && (
        <button
          type="button"
          onClick={toggle}
          className="absolute inset-0 z-20 flex items-center justify-center bg-cover bg-center"
          style={{ backgroundImage: `url(https://i.ytimg.com/vi/${videoId}/hqdefault.jpg)` }}
          aria-label={`Play ${title}`}
        >
          <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/50" />
          <span className="relative flex size-20 items-center justify-center rounded-full bg-white/95 text-[#1C1917] shadow-lift transition-transform duration-200 hover:scale-105">
            {ready ? <Play className="ml-1 size-8 fill-current" /> : <span className="size-6 animate-spin rounded-full border-2 border-[#1C1917]/20 border-t-[#1C1917]" />}
          </span>
        </button>
      )}

      {/* Scrim while paused hides YouTube's pause overlays */}
      {started && !playing && !ended && (
        <div className="pointer-events-none absolute inset-0 z-[15] bg-gradient-to-b from-black/80 via-black/20 to-black/60" />
      )}

      {buffering && playing && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <span className="size-10 animate-spin rounded-full border-2 border-white/25 border-t-white" />
        </div>
      )}

      {/* End screen (covers YouTube's suggestions) */}
      {ended && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#0B0B0C]/95 text-white">
          <p className="text-xl font-semibold">Nice work!</p>
          <div className="flex gap-3">
            <button type="button" onClick={toggle} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm hover:bg-white/10">
              <RotateCcw className="size-4" /> Replay
            </button>
            {onNext && (
              <button type="button" onClick={onNext} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-white/90">
                Next lesson <SkipForward className="size-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B0B0C] p-6 text-center text-sm text-white/80">{error}</div>
      )}

      {/* Custom controls */}
      {started && !ended && !error && (
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-3 pt-10 text-white transition-opacity duration-300 sm:px-4",
            controlsVisible || !playing ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={current}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek"
            aria-valuetext={`${fmt(current)} of ${fmt(duration)}`}
            className="player-range mb-2 w-full"
            style={{ ["--pct" as string]: `${pct}%` }}
          />
          <div className="flex items-center gap-1 sm:gap-2">
            <button type="button" onClick={toggle} className="player-btn" aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause className="fill-current" /> : <Play className="fill-current" />}
            </button>
            <div className="group/vol flex items-center">
              <button type="button" onClick={toggleMute} className="player-btn" aria-label={muted ? "Unmute" : "Mute"}>
                <VolumeIcon />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                aria-label="Volume"
                className="player-range hidden w-0 transition-all duration-200 group-hover/vol:w-20 focus:w-20 sm:block"
                style={{ ["--pct" as string]: `${muted ? 0 : volume}%` }}
              />
            </div>
            <span className="ml-1 text-xs tabular-nums text-white/80">
              {fmt(current)} / {fmt(duration)}
            </span>
            <div className="ml-auto flex items-center gap-1">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSpeedOpen((o) => !o)}
                  className="player-btn w-auto gap-1 px-2 text-xs font-medium"
                  aria-label="Playback speed"
                  aria-expanded={speedOpen}
                >
                  <Gauge /> {rate}×
                </button>
                {speedOpen && (
                  <ul role="menu" className="absolute bottom-11 right-0 w-28 overflow-hidden rounded-xl bg-[#1C1C1F] p-1 shadow-lift">
                    {SPEEDS.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={s === rate}
                          onClick={() => changeRate(s)}
                          className={cn("w-full rounded-lg px-3 py-1.5 text-left text-sm hover:bg-white/10", s === rate && "bg-white/10 font-medium")}
                        >
                          {s === 1 ? "Normal" : `${s}×`}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button type="button" onClick={toggleFullscreen} className="player-btn" aria-label={fullscreen ? "Exit full screen" : "Full screen"}>
                {fullscreen ? <Minimize /> : <Maximize />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
