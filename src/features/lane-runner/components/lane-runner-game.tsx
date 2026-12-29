"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useLanguage } from "@/src/components/providers/language-provider";
import { laneRunnerContent } from "@/src/i18n/lane-runner-content";
import { markGameAsRecent } from "@/src/storage/recent-games";
import type { StorageLike } from "@/src/storage/safe-storage";
import { getScore } from "../engine/game.ts";
import type { ObstacleKind, RunnerAction, RunnerState } from "../engine/types.ts";
import { getKeyAction, getSwipeAction } from "../input.ts";
import type { RunnerSession } from "../render/session.ts";
import {
  loadBestLaneRunnerScore,
  saveBestLaneRunnerScore,
} from "../storage/index.ts";
import { LaneRunnerGuide } from "./lane-runner-guide.tsx";
import "../lane-runner.css";

type Phase =
  | "loading"
  | "unsupported"
  | "ready"
  | "countdown"
  | "running"
  | "paused"
  | "over";

interface Progress {
  score: number;
  coins: number;
  distance: number;
  crashedInto: ObstacleKind | null;
}

const COUNTDOWN_SECONDS = 3;
const NO_PROGRESS: Progress = { score: 0, coins: 0, distance: 0, crashedInto: null };
const BUTTON_ACTIONS: readonly { action: RunnerAction; icon: string }[] = [
  { action: "left", icon: "←" },
  { action: "right", icon: "→" },
  { action: "slide", icon: "↓" },
  { action: "jump", icon: "↑" },
];

function getBrowserStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function createRandomSeed(): number {
  try {
    return window.crypto.getRandomValues(new Uint32Array(1))[0];
  } catch {
    return Math.floor(Math.random() * 0x1_0000_0000);
  }
}

function format(template: string, values: Record<string, number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

function getProgress(state: RunnerState): Progress {
  return {
    score: getScore(state),
    coins: state.coinCount,
    distance: Math.floor(state.distance),
    crashedInto: state.crashedInto,
  };
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function LaneRunnerGame() {
  const { language } = useLanguage();
  const copy = laneRunnerContent[language];
  const [phase, setPhase] = useState<Phase>("loading");
  const [count, setCount] = useState(COUNTDOWN_SECONDS);
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [bestScore, setBestScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [isContextLost, setIsContextLost] = useState(false);
  const [lowGraphics, setLowGraphics] = useState(false);
  const [showButtons, setShowButtons] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const overlayButtonRef = useRef<HTMLButtonElement>(null);
  const sessionRef = useRef<RunnerSession | null>(null);
  // Kept outside state so records survive in this tab when storage is blocked.
  const bestScoreRef = useRef(0);
  const swipeRef = useRef<{ id: number; x: number; y: number } | null>(null);

  const isActive = phase === "running" || phase === "countdown";

  const pause = useCallback(() => {
    setPhase((current) =>
      current === "running" || current === "countdown" ? "paused" : current,
    );
  }, []);

  const finishRun = useCallback((state: RunnerState) => {
    const result = getProgress(state);
    const storage = getBrowserStorage();
    const best = Math.max(
      bestScoreRef.current,
      storage ? loadBestLaneRunnerScore(storage) : 0,
    );
    const isRecord = result.score > best;
    bestScoreRef.current = Math.max(best, result.score);
    if (isRecord && storage) saveBestLaneRunnerScore(storage, result.score);
    setBestScore(bestScoreRef.current);
    setIsNewRecord(isRecord);
    setProgress(result);
    setPhase("over");
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let isCurrent = true;
    import("../render/session.ts")
      .then(({ createRunnerSession }) => {
        if (!isCurrent) return;
        sessionRef.current = createRunnerSession(
          canvas,
          { lowGraphics: false, reducedMotion: prefersReducedMotion() },
          createRandomSeed(),
          {
            onProgress: (state) => {
              const next = getProgress(state);
              // Returning the same object skips a render when nothing changed.
              setProgress((shown) => (shown.score === next.score ? shown : next));
            },
            onCrash: finishRun,
            onContextLost: () => {
              setIsContextLost(true);
              pause();
            },
            onContextRestored: () => setIsContextLost(false),
          },
        );
        const storage = getBrowserStorage();
        if (storage) bestScoreRef.current = loadBestLaneRunnerScore(storage);
        setBestScore(bestScoreRef.current);
        setPhase("ready");
      })
      .catch(() => {
        if (isCurrent) setPhase("unsupported");
      });
    return () => {
      isCurrent = false;
      sessionRef.current?.dispose();
      sessionRef.current = null;
    };
  }, [finishRun, pause]);

  useEffect(() => {
    sessionRef.current?.setRunning(phase === "running");
    if (phase === "running") {
      const storage = getBrowserStorage();
      if (storage) markGameAsRecent(storage, "lane-runner");
    }
    if (phase === "ready" || phase === "paused" || phase === "over") {
      overlayButtonRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () =>
      sessionRef.current?.setOptions({ lowGraphics, reducedMotion: query.matches });
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [lowGraphics]);

  useEffect(() => {
    if (phase !== "countdown") return;
    const timer = window.setTimeout(() => {
      if (count > 1) setCount(count - 1);
      else setPhase("running");
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, count]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [pause]);

  const beginCountdown = useCallback(() => {
    setCount(COUNTDOWN_SECONDS);
    setPhase("countdown");
    stageRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === "KeyP" || event.code === "Escape") {
        if (event.repeat) return;
        if (isActive) pause();
        else if (phase === "paused" && !isContextLost) beginCountdown();
        else return;
        event.preventDefault();
        return;
      }
      const action = getKeyAction(event.code);
      if (!action || !isActive) return;
      // Space must still press a focused button or toggle.
      const isControl =
        event.target instanceof Element && event.target.closest("button, input, a");
      if (event.code === "Space" && isControl) return;
      event.preventDefault();
      if (!event.repeat) sessionRef.current?.act(action);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [beginCountdown, isActive, isContextLost, pause, phase]);

  function startNewRun() {
    sessionRef.current?.startRun(createRandomSeed());
    setProgress(NO_PROGRESS);
    beginCountdown();
  }

  function handleSwipeStart(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    swipeRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function handleSwipeMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const swipe = swipeRef.current;
    if (!swipe || swipe.id !== event.pointerId) return;
    const action = getSwipeAction(event.clientX - swipe.x, event.clientY - swipe.y);
    if (!action) return;
    // One action per touch, sent before the finger is lifted.
    swipeRef.current = null;
    sessionRef.current?.act(action);
  }

  const overlay = getOverlay();

  function getOverlay() {
    if (phase === "unsupported") {
      return { title: copy.unsupportedTitle, body: copy.unsupportedBody };
    }
    if (isContextLost) return { title: copy.lostTitle, body: copy.lostBody };
    if (phase === "ready") {
      return { title: copy.title, body: copy.body, button: copy.start };
    }
    if (phase === "paused") {
      return {
        title: copy.pausedTitle,
        body: copy.pausedBody,
        button: copy.resume,
      };
    }
    if (phase === "over") {
      return {
        title: copy.overTitle,
        body: format(copy.overBody, { distance: progress.distance, coins: progress.coins }),
        tip: progress.crashedInto && copy.crashes[progress.crashedInto],
        score: progress.score,
        button: copy.playAgain,
      };
    }
    return null;
  }

  return (
    <div className="lane-runner-page">
      <header className="shell lane-runner-heading">
        <Link className="back-link" href="/games">← {copy.backToGames}</Link>
        <h1>{copy.title}</h1>
        <p>{copy.body}</p>
      </header>

      <section aria-label={copy.stageLabel} className="shell lane-runner-layout" data-buttons={showButtons}>
        <div className="lane-runner-stage" ref={stageRef} tabIndex={-1}>
          <canvas
            aria-hidden="true"
            onPointerCancel={() => { swipeRef.current = null; }}
            onPointerDown={handleSwipeStart}
            onPointerMove={handleSwipeMove}
            onPointerUp={() => { swipeRef.current = null; }}
            ref={canvasRef}
          />
          <dl className="lane-runner-hud">
            <div><dt>{copy.score}</dt><dd>{progress.score.toLocaleString("en-US")}</dd></div>
            <div><dt>{copy.coins}</dt><dd>{progress.coins}</dd></div>
            <div><dt>{copy.best}</dt><dd>{bestScore.toLocaleString("en-US")}</dd></div>
          </dl>
          {isActive && (
            <button
              aria-label={copy.pause}
              className="lane-runner-pause"
              onClick={pause}
              type="button"
            >
              <span aria-hidden="true" />
            </button>
          )}
          {phase === "countdown" && (
            <p className="lane-runner-count" key={count} role="status">
              <span aria-hidden="true">{count}</span>
              <span className="sr-only">{format(copy.countdown, { count })}</span>
            </p>
          )}
          {phase === "loading" && (
            <p className="lane-runner-loading" role="status">{copy.loading}</p>
          )}
          {overlay && (
            <div className="lane-runner-overlay">
              <div role="status">
                <h2>{overlay.title}</h2>
                {overlay.score !== undefined && (
                  <strong>{copy.score} {overlay.score.toLocaleString("en-US")}</strong>
                )}
                {phase === "over" && isNewRecord && (
                  <p className="lane-runner-record">{copy.newRecord}</p>
                )}
                <p>{overlay.body}</p>
                {overlay.tip && <p>{overlay.tip}</p>}
              </div>
              {overlay.button && (
                <button
                  onClick={phase === "over" ? startNewRun : beginCountdown}
                  ref={overlayButtonRef}
                  type="button"
                >
                  {overlay.button}
                </button>
              )}
            </div>
          )}
        </div>

        {showButtons && (
          <div className="lane-runner-buttons">
            {BUTTON_ACTIONS.map(({ action, icon }) => (
              <button
                aria-label={copy.actions[action]}
                key={action}
                onClick={(event) => {
                  // Pointers already acted on press; this is keyboard activation.
                  if (event.detail === 0) sessionRef.current?.act(action);
                }}
                onPointerDown={() => sessionRef.current?.act(action)}
                type="button"
              >
                <span aria-hidden="true">{icon}</span>
              </button>
            ))}
          </div>
        )}

        <div className="lane-runner-settings">
          <label>
            <input
              checked={showButtons}
              onChange={(event) => setShowButtons(event.target.checked)}
              type="checkbox"
            />
            {copy.showButtons}
          </label>
          <label>
            <input
              checked={lowGraphics}
              onChange={(event) => setLowGraphics(event.target.checked)}
              type="checkbox"
            />
            {copy.lowGraphics}
          </label>
        </div>
        <p className="lane-runner-hint">{copy.hint}</p>
      </section>
      <LaneRunnerGuide />
    </div>
  );
}
