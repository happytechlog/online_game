"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useLanguage } from "@/src/components/providers/language-provider";
import { blockPuzzleContent } from "@/src/i18n/block-puzzle-content";
import { markGameAsRecent } from "@/src/storage/recent-games";
import type { StorageLike } from "@/src/storage/safe-storage";
import {
  BOARD_SIZE,
  TRAY_SIZE,
  canPlacePiece,
  createEmptyBoard,
  createGame,
  fillCells,
  findFullLines,
  fitsAnywhere,
  getLineCells,
  getPiece,
  getPlacedCells,
  placePiece,
  toCellIndex,
  type BlockPuzzleState,
  type BoardCell,
  type CellPosition,
  type Piece,
} from "../engine/index.ts";
import {
  DRAG_SNAP_DISTANCE,
  TAP_SNAP_DISTANCE,
  centerPieceOn,
  getStartOrigin,
  moveOrigin,
  snapToValidOrigin,
} from "../input.ts";
import {
  deleteBlockPuzzleGame,
  loadBestBlockPuzzleScore,
  loadBlockPuzzleGame,
  saveBestBlockPuzzleScore,
  saveBlockPuzzleGame,
} from "../storage/index.ts";
import { BlockPuzzleGuide } from "./block-puzzle-guide";
import "../block-puzzle.css";

const EMPTY_BOARD = createEmptyBoard();
const INDEXES = Array.from({ length: BOARD_SIZE }, (_, index) => index);
const EMPTY_TRAY: readonly (string | null)[] = Array(TRAY_SIZE).fill(null);
const DRAG_THRESHOLD = 8;
/** Gap between a finger and the bottom edge of the piece it drags. */
const TOUCH_LIFT = 44;
const CLEAR_ANIMATION_MS = 420;

type Copy = (typeof blockPuzzleContent)["ko" | "en"];
type MessageKey =
  | "ready"
  | "restored"
  | "selected"
  | "cursorFits"
  | "cursorBlocked"
  | "doesNotFit"
  | "canceled"
  | "placed"
  | "cleared"
  | "boardCleared";

/** Kept as data so the visible message follows a language change. */
interface Message {
  key: MessageKey;
  values?: Record<string, number>;
  piece?: Piece;
}

interface Drag {
  slot: number;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  isTouch: boolean;
  active: boolean;
  /** Distance between neighboring board cells, in pixels. */
  pitch: number;
}

interface ClearingCells {
  id: number;
  cells: ReadonlyMap<number, BoardCell>;
}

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

function format(
  template: string,
  values: Record<string, string | number> = {},
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

function formatStatus(copy: Copy, { key, values, piece }: Message): string {
  return format(copy[key], {
    ...values,
    ...(piece ? { name: copy.pieces[piece.family] } : {}),
  });
}

function PieceShape({ piece }: { piece: Piece }) {
  return (
    <span
      aria-hidden="true"
      className="block-puzzle-piece"
      style={{
        gridTemplateColumns: `repeat(${piece.width}, var(--piece-cell))`,
        gridTemplateRows: `repeat(${piece.height}, var(--piece-cell))`,
      }}
    >
      {piece.cells.map(({ row, column }) => (
        <i
          data-family={piece.family}
          key={`${row}-${column}`}
          style={{ gridColumn: column + 1, gridRow: row + 1 }}
        />
      ))}
    </span>
  );
}

export function BlockPuzzleGame() {
  const { language } = useLanguage();
  const copy: Copy = blockPuzzleContent[language];
  const [game, setGame] = useState<BlockPuzzleState | null>(null);
  const [bestScore, setBestScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [origin, setOrigin] = useState<CellPosition | null>(null);
  const [usesKeyboard, setUsesKeyboard] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [clearing, setClearing] = useState<ClearingCells | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [message, setMessage] = useState<Message>({ key: "ready" });
  const boardRef = useRef<HTMLDivElement>(null);
  const overlayButtonRef = useRef<HTMLButtonElement>(null);
  const suppressClickRef = useRef(false);

  const board = game?.board ?? EMPTY_BOARD;
  const tray = game?.tray ?? EMPTY_TRAY;
  const isOver = game?.status === "game-over";
  const canPlay = game !== null && !isOver && !isConfirming;
  const overlay = isConfirming ? "confirm" : isOver ? "over" : null;
  const activeSlot = drag?.active ? drag.slot : selectedSlot;
  const activePiece = getSlotPiece(activeSlot);
  const isPreviewValid =
    activePiece !== null &&
    origin !== null &&
    canPlacePiece(board, activePiece, origin);
  const previewCells = new Set(
    activePiece && origin ? getPlacedCells(activePiece, origin) : [],
  );
  const previewLines = new Set(
    activePiece && origin && isPreviewValid
      ? getLineCells(findFullLines(fillCells(board, activePiece, origin)))
      : [],
  );

  function getSlotPiece(slot: number | null): Piece | null {
    const id = slot === null ? null : tray[slot];
    return (id && getPiece(id)) || null;
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storage = getBrowserStorage();
      const saved = storage && loadBlockPuzzleGame(storage);
      if (storage) setBestScore(loadBestBlockPuzzleScore(storage));
      if (saved) setMessage({ key: "restored" });
      setGame(saved ?? createGame(createRandomSeed()));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!clearing) return;
    const timer = window.setTimeout(() => setClearing(null), CLEAR_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [clearing]);

  useEffect(() => {
    if (overlay) overlayButtonRef.current?.focus({ preventScroll: true });
  }, [overlay]);

  function clearSelection() {
    setSelectedSlot(null);
    setOrigin(null);
    setUsesKeyboard(false);
  }

  function describeOrigin(piece: Piece, next: CellPosition) {
    setMessage({
      key: canPlacePiece(board, piece, next) ? "cursorFits" : "cursorBlocked",
      values: { row: next.row + 1, column: next.column + 1 },
    });
  }

  function startKeyboardPlacement(slot: number) {
    const piece = getSlotPiece(slot);
    if (!canPlay || !piece) return;
    setSelectedSlot(slot);
    setOrigin(getStartOrigin(board, piece));
    setUsesKeyboard(true);
    setMessage({ key: "selected", piece });
    boardRef.current?.focus({ preventScroll: true });
  }

  function commitPlacement(slot: number, target: CellPosition) {
    const result = game && placePiece(game, slot, target);
    if (!result) {
      setMessage({ key: "doesNotFit" });
      return;
    }

    const { state, lines, points } = result;
    setGame(state);
    clearSelection();
    setMessage({
      key: result.boardCleared ? "boardCleared" : lines > 0 ? "cleared" : "placed",
      values: { lines, points, combo: state.combo },
    });
    if (lines > 0) {
      setClearing((previous) => ({
        id: (previous?.id ?? 0) + 1,
        cells: new Map(
          result.clearedCells.map((cell) => [cell, result.filledBoard[cell]]),
        ),
      }));
    }

    const isRecord = state.score > bestScore;
    if (isRecord) {
      setBestScore(state.score);
      setIsNewRecord(true);
    }

    const storage = getBrowserStorage();
    if (!storage) return;
    if (isRecord) saveBestBlockPuzzleScore(storage, state.score);
    if (state.status === "playing") saveBlockPuzzleGame(storage, state);
    else deleteBlockPuzzleGame(storage);
    markGameAsRecent(storage, "block-puzzle");
  }

  function startNewGame() {
    const storage = getBrowserStorage();
    if (storage) deleteBlockPuzzleGame(storage);
    setGame(createGame(createRandomSeed()));
    setIsNewRecord(false);
    setIsConfirming(false);
    setClearing(null);
    clearSelection();
    setMessage({ key: "ready" });
    boardRef.current?.focus({ preventScroll: true });
  }

  function requestNewGame() {
    if (!game) return;
    if (isOver || game.score === 0) {
      startNewGame();
      return;
    }
    clearSelection();
    setIsConfirming(true);
  }

  function keepPlaying() {
    setIsConfirming(false);
    boardRef.current?.focus({ preventScroll: true });
  }

  /** Reads the rendered grid, so gaps and padding need no constants here. */
  function measureBoard() {
    const cells = boardRef.current?.querySelectorAll("[data-cell]");
    if (!cells?.length) return null;
    const first = cells[0].getBoundingClientRect();
    const last = cells[cells.length - 1].getBoundingClientRect();
    return {
      left: first.left,
      top: first.top,
      size: first.width,
      pitch: (last.left - first.left) / (BOARD_SIZE - 1),
    };
  }

  function getCellAt(x: number, y: number): CellPosition | null {
    const metrics = measureBoard();
    if (!metrics) return null;
    const clamp = (value: number) =>
      Math.min(Math.max(Math.floor(value), 0), BOARD_SIZE - 1);
    return {
      row: clamp((y - metrics.top) / metrics.pitch),
      column: clamp((x - metrics.left) / metrics.pitch),
    };
  }

  /** Top-left corner of the floating piece in viewport pixels. */
  function getDragCorner(current: Drag, piece: Piece) {
    const height = piece.height * current.pitch;
    return {
      left: current.x - (piece.width * current.pitch) / 2,
      top: current.isTouch
        ? current.y - TOUCH_LIFT - height
        : current.y - height / 2,
    };
  }

  function getDragOrigin(current: Drag): CellPosition | null {
    const piece = getSlotPiece(current.slot);
    const metrics = measureBoard();
    if (!piece || !metrics) return null;
    const corner = getDragCorner(current, piece);
    return snapToValidOrigin(
      board,
      piece,
      {
        row: (corner.top - metrics.top) / metrics.pitch,
        column: (corner.left - metrics.left) / metrics.pitch,
      },
      DRAG_SNAP_DISTANCE,
    );
  }

  function handlePiecePointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    slot: number,
  ) {
    suppressClickRef.current = false;
    if (!canPlay || drag || event.button !== 0 || !getSlotPiece(slot)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      slot,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      isTouch: event.pointerType === "touch",
      active: false,
      pitch: measureBoard()?.pitch ?? 0,
    });
  }

  function trackDrag(event: ReactPointerEvent): Drag | null {
    if (!drag || drag.pointerId !== event.pointerId) return null;
    const distance = Math.hypot(
      event.clientX - drag.startX,
      event.clientY - drag.startY,
    );
    return {
      ...drag,
      x: event.clientX,
      y: event.clientY,
      active: drag.active || distance >= DRAG_THRESHOLD,
    };
  }

  function handlePiecePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const next = trackDrag(event);
    if (!next?.active) return;
    // Set here so that a drag canceled with Escape ignores its click too.
    suppressClickRef.current = true;
    setDrag(next);
    setSelectedSlot(null);
    setUsesKeyboard(false);
    setOrigin(getDragOrigin(next));
  }

  function handlePiecePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const next = trackDrag(event);
    if (!next) return;
    setDrag(null);
    if (!next.active) return;
    setOrigin(null);
    const target = getDragOrigin(next);
    if (target) commitPlacement(next.slot, target);
  }

  function cancelDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    setDrag(null);
    if (drag.active) setOrigin(null);
  }

  function handlePieceClick(
    event: ReactMouseEvent<HTMLButtonElement>,
    slot: number,
  ) {
    // Keyboard and assistive activation reports no click count.
    if (event.detail === 0) {
      startKeyboardPlacement(slot);
      return;
    }
    const piece = getSlotPiece(slot);
    if (suppressClickRef.current || !canPlay || !piece) return;
    if (selectedSlot === slot) {
      clearSelection();
      setMessage({ key: "canceled" });
      return;
    }
    setSelectedSlot(slot);
    setOrigin(null);
    setUsesKeyboard(false);
    setMessage({ key: "selected", piece });
  }

  function getTapOrigin(x: number, y: number): CellPosition | null {
    const cell = getCellAt(x, y);
    if (!activePiece || !cell) return null;
    return snapToValidOrigin(
      board,
      activePiece,
      centerPieceOn(activePiece, cell),
      TAP_SNAP_DISTANCE,
    );
  }

  function handleBoardClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (!canPlay || selectedSlot === null) return;
    const target = getTapOrigin(event.clientX, event.clientY);
    if (target) commitPlacement(selectedSlot, target);
    else setMessage({ key: "doesNotFit" });
  }

  function handleBoardPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canPlay || selectedSlot === null || event.pointerType !== "mouse") {
      return;
    }
    setUsesKeyboard(false);
    setOrigin(getTapOrigin(event.clientX, event.clientY));
  }

  function handleBoardKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!canPlay || drag || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const steps: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const step = steps[event.key];
    const isPlaceKey = event.key === "Enter" || event.key === " ";
    if (!step && !isPlaceKey) return;
    event.preventDefault();
    if (selectedSlot === null || !activePiece) return;

    if (!origin) {
      const start = getStartOrigin(board, activePiece);
      setOrigin(start);
      setUsesKeyboard(true);
      describeOrigin(activePiece, start);
    } else if (step) {
      const next = moveOrigin(activePiece, origin, step[0], step[1]);
      setOrigin(next);
      setUsesKeyboard(true);
      describeOrigin(activePiece, next);
    } else if (!event.repeat) {
      commitPlacement(selectedSlot, origin);
    }
  }

  // Number keys and Escape work without focusing the board first.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable]")
      ) {
        return;
      }
      const slot = Number(event.key) - 1;
      if (Number.isInteger(slot) && slot >= 0 && slot < TRAY_SIZE) {
        if (!drag) startKeyboardPlacement(slot);
      } else if (event.key === "Escape") {
        if (isConfirming) {
          keepPlaying();
        } else if (drag || selectedSlot !== null) {
          setDrag(null);
          clearSelection();
          setMessage({ key: "canceled" });
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const dragPiece = drag?.active ? getSlotPiece(drag.slot) : null;
  const dragCorner = drag && dragPiece ? getDragCorner(drag, dragPiece) : null;

  return (
    <main className="block-puzzle-page" id="main-content">
      <section className="shell block-puzzle-heading">
        <Link className="back-link" href="/games">
          <span aria-hidden="true">←</span>&nbsp; {copy.backToGames}
        </Link>
        <h1>{copy.title}</h1>
        <p>{copy.body}</p>
      </section>

      <section aria-label={copy.title} className="shell block-puzzle-layout">
        <dl aria-label={copy.hud} className="block-puzzle-hud">
          <div className="block-puzzle-score">
            <dt>{copy.score}</dt>
            <dd>{(game?.score ?? 0).toLocaleString(language)}</dd>
          </div>
          <div>
            <dt>{copy.bestScore}</dt>
            <dd>{bestScore.toLocaleString(language)}</dd>
          </div>
          <div>
            <dt>{copy.combo}</dt>
            <dd>{game?.combo ?? 0}</dd>
          </div>
        </dl>

        <div className="block-puzzle-board-card">
          <div
            aria-activedescendant={
              usesKeyboard && origin
                ? `block-puzzle-cell-${toCellIndex(origin.row, origin.column)}`
                : undefined
            }
            aria-busy={game === null}
            aria-describedby="block-puzzle-keyboard-hint"
            aria-keyshortcuts="1 2 3 ArrowUp ArrowDown ArrowLeft ArrowRight Enter Space Escape"
            aria-label={copy.boardLabel}
            className="block-puzzle-board"
            onClick={handleBoardClick}
            onKeyDown={handleBoardKeyDown}
            onPointerLeave={() => {
              if (!drag && !usesKeyboard) setOrigin(null);
            }}
            onPointerMove={handleBoardPointerMove}
            ref={boardRef}
            role="grid"
            tabIndex={0}
          >
            {INDEXES.map((row) => (
              <div className="block-puzzle-row" key={row} role="row">
                {INDEXES.map((column) => {
                  const index = toCellIndex(row, column);
                  const cell = board[index];
                  const isPreview = previewCells.has(index);
                  const cleared = clearing?.cells.get(index);
                  return (
                    <div
                      aria-label={format(copy.cellLabel, {
                        row: row + 1,
                        column: column + 1,
                        value: cell ? copy.filled : copy.empty,
                      })}
                      className={[
                        "block-puzzle-cell",
                        isPreview && (isPreviewValid ? "preview" : "blocked"),
                        previewLines.has(index) && "will-clear",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      data-cell={index}
                      data-family={
                        cell ??
                        (isPreview && isPreviewValid
                          ? activePiece?.family
                          : undefined)
                      }
                      id={`block-puzzle-cell-${index}`}
                      key={column}
                      role="gridcell"
                    >
                      {cleared && (
                        <span
                          aria-hidden="true"
                          className="block-puzzle-clearing"
                          data-family={cleared}
                          key={clearing?.id}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {game === null && (
            <div className="block-puzzle-overlay">
              <p>{copy.loading}</p>
            </div>
          )}
          {overlay && (
            <div
              aria-describedby="block-puzzle-overlay-body"
              aria-labelledby="block-puzzle-overlay-title"
              className="block-puzzle-overlay"
              role="group"
            >
              <h2 id="block-puzzle-overlay-title">
                {overlay === "over" ? copy.gameOverTitle : copy.confirmTitle}
              </h2>
              <p id="block-puzzle-overlay-body">
                {overlay === "over"
                  ? format(copy.gameOverBody, {
                      score: (game?.score ?? 0).toLocaleString(language),
                    })
                  : copy.confirmBody}
              </p>
              {overlay === "over" && isNewRecord && (
                <strong className="block-puzzle-record">{copy.newRecord}</strong>
              )}
              <button
                className="block-puzzle-primary"
                onClick={overlay === "over" ? startNewGame : keepPlaying}
                onKeyDown={(event) => {
                  // A held Enter key must not skip past the result.
                  if (event.repeat) event.preventDefault();
                }}
                ref={overlayButtonRef}
                type="button"
              >
                {overlay === "over" ? copy.playAgain : copy.keepPlaying}
              </button>
              {overlay === "confirm" && (
                <button
                  className="block-puzzle-secondary"
                  onClick={startNewGame}
                  type="button"
                >
                  {copy.confirmAction}
                </button>
              )}
            </div>
          )}
        </div>

        <div
          aria-label={copy.trayLabel}
          className="block-puzzle-tray"
          role="group"
        >
          {tray.map((id, slot) => {
            const piece = getSlotPiece(slot);
            const isBlocked = piece !== null && !fitsAnywhere(board, piece);
            const isDragged = drag?.active === true && drag.slot === slot;
            const label = piece
              ? format(copy.pieceLabel, {
                  number: slot + 1,
                  name: copy.pieces[piece.family],
                  width: piece.width,
                  height: piece.height,
                })
              : format(copy.pieceUsed, { number: slot + 1 });
            return (
              <button
                aria-label={isBlocked ? `${label}, ${copy.pieceBlocked}` : label}
                aria-pressed={selectedSlot === slot}
                className={[
                  "block-puzzle-slot",
                  isBlocked && "is-blocked",
                  isDragged && "is-dragged",
                ]
                  .filter(Boolean)
                  .join(" ")}
                disabled={!canPlay || !piece}
                key={slot}
                onClick={(event) => handlePieceClick(event, slot)}
                onLostPointerCapture={cancelDrag}
                onPointerCancel={cancelDrag}
                onPointerDown={(event) => handlePiecePointerDown(event, slot)}
                onPointerMove={handlePiecePointerMove}
                onPointerUp={handlePiecePointerUp}
                type="button"
              >
                {piece && <PieceShape piece={piece} />}
              </button>
            );
          })}
        </div>

        <div className="block-puzzle-actions">
          <p aria-atomic="true" aria-live="polite" className="block-puzzle-status">
            {isOver
              ? `${copy.gameOverTitle} · ${copy.score} ${game.score.toLocaleString(language)}`
              : formatStatus(copy, message)}
          </p>
          <button
            className="block-puzzle-new-game"
            disabled={!canPlay}
            onClick={requestNewGame}
            type="button"
          >
            <span aria-hidden="true">↻</span> {copy.newGame}
          </button>
          <p className="block-puzzle-keyboard-hint" id="block-puzzle-keyboard-hint">
            {copy.keyboardHint}
          </p>
        </div>
      </section>

      {drag && dragPiece && dragCorner && (
        <div
          aria-hidden="true"
          className="block-puzzle-floating"
          style={{
            transform: `translate(${dragCorner.left}px, ${dragCorner.top}px)`,
            ["--piece-cell" as string]: `${drag.pitch - 2}px`,
          }}
        >
          <PieceShape piece={dragPiece} />
        </div>
      )}

      <BlockPuzzleGuide />
    </main>
  );
}
