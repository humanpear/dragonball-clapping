"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useGameStore, type ActionLabel } from "../store/useGameStore";
import {
  computeBeatLengthMs,
  defaultTimingPolicy,
  resolveTurn,
} from "@dragonball/game-engine";
import type { ActionType, PlayerState } from "@dragonball/shared-types";

const actionLeft: Array<{ label: ActionLabel; key: string }> = [
  { label: "기", key: "D" },
  { label: "공격", key: "F" },
  { label: "에네르기파", key: "Space" },
];

const actionRight: Array<{ label: ActionLabel; key: string }> = [
  { label: "막기", key: "J" },
  { label: "순간이동", key: "K" },
];

const LOCK_AFTER_BEATS = 3;
const TICK_MS = 80;
const INPUT_DEBOUNCE_MS = 120;
const PLAYER_ID = "player";
const ENEMY_ID = "cpu";

const KEY_ACTION_MAP: Record<string, ActionLabel> = {
  d: "기",
  f: "공격",
  " ": "에네르기파",
  j: "막기",
  k: "순간이동",
};

const LABEL_TO_ACTION: Record<ActionLabel, ActionType> = {
  기: "ki",
  공격: "attack",
  에네르기파: "energy_blast",
  막기: "block",
  순간이동: "teleport",
};

const ACTION_TO_LABEL: Record<ActionType, ActionLabel> = {
  ki: "기",
  attack: "공격",
  energy_blast: "에네르기파",
  block: "막기",
  teleport: "순간이동",
};

const formatTimeLeft = (ms: number) => {
  const clamped = Math.max(0, ms);
  const seconds = Math.floor(clamped / 1000);
  const tenths = Math.floor((clamped % 1000) / 100);
  return `${String(seconds).padStart(2, "0")}:${tenths}.0`;
};

const pickCpuAction = (cpuEnergy: number, playerEnergy: number): ActionType => {
  let pool: ActionType[] = ["ki"];

  if (cpuEnergy >= 2 && playerEnergy >= 2) {
    pool = ["ki", "block", "attack", "energy_blast", "teleport"];
  } else if (cpuEnergy >= 2 && playerEnergy >= 1) {
    pool = ["ki", "block", "attack", "energy_blast"];
  } else if (cpuEnergy >= 2 && playerEnergy === 0) {
    pool = ["ki", "attack"];
  } else if (cpuEnergy >= 1 && playerEnergy >= 1) {
    pool = ["ki", "block", "attack"];
  } else if (cpuEnergy >= 1 && playerEnergy === 0) {
    pool = ["ki", "attack"];
  } else if (cpuEnergy === 0 && playerEnergy >= 1) {
    pool = ["ki", "block"];
  }

  return pool[Math.floor(Math.random() * pool.length)];
};

const getResolutionText = (
  playerAction: ActionType,
  enemyAction: ActionType,
  outcome: "win" | "draw",
  winnerId?: string
) => {
  if (outcome === "win") {
    return winnerId === PLAYER_ID
      ? { title: "히트", subtitle: "공격 성공" }
      : { title: "피격", subtitle: "상대 공격 성공" };
  }

  if (playerAction === enemyAction) {
    return { title: "무효", subtitle: "동일 행동" };
  }

  if (playerAction === "block" || enemyAction === "block") {
    return { title: "가드", subtitle: "공격 방어" };
  }

  if (playerAction === "teleport" || enemyAction === "teleport") {
    return { title: "회피", subtitle: "순간이동 회피" };
  }

  return { title: "무효", subtitle: "판정 없음" };
};

export default function BattlePage() {
  const {
    player,
    enemy,
    match,
    beat,
    setPlayer,
    setEnemy,
    setBeat,
    setMatch,
  } = useGameStore();
  const roundScore = (wins: number) => "●".repeat(wins).padEnd(3, "○");
  const [selectedAction, setSelectedAction] = useState<ActionLabel | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const startAtRef = useRef<number>(0);
  const lastInputAtRef = useRef<number>(0);
  const selectedActionRef = useRef<ActionLabel | null>(null);
  const isLockedRef = useRef(false);
  const hasResolvedRef = useRef(false);
  const turnIndexRef = useRef(0);
  const beatLengthRef = useRef(
    computeBeatLengthMs(0, defaultTimingPolicy)
  );
  const playerRef = useRef(player);
  const enemyRef = useRef(enemy);
  const matchRef = useRef(match);
  const matchOverRef = useRef(false);

  const isDisabled = useCallback((label: ActionLabel, energy: number) => {
    if (label === "에네르기파") return energy < 2;
    if (label === "공격" || label === "순간이동") return energy < 1;
    return false;
  }, []);

  const handleAction = useCallback((label: ActionLabel) => {
    if (isLockedRef.current) return;
    if (isDisabled(label, playerRef.current.energy)) return;

    const now = Date.now();
    if (now - lastInputAtRef.current < INPUT_DEBOUNCE_MS) {
      return;
    }
    lastInputAtRef.current = now;

    if (!selectedActionRef.current) {
      selectedActionRef.current = label;
      setSelectedAction(label);
      setIsLocked(true);
      isLockedRef.current = true;
    }
  }, [isDisabled]);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    enemyRef.current = enemy;
  }, [enemy]);

  useEffect(() => {
    matchRef.current = match;
  }, [match]);

  useEffect(() => {
    startAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (matchOverRef.current) {
        return;
      }

      const now = Date.now();
      const beatLength = beatLengthRef.current;
      const elapsed = now - startAtRef.current;
      const lockAtMs = beatLength * LOCK_AFTER_BEATS;
      const resolveAtMs = beatLength * 4;

      const remainingToLock = Math.max(0, lockAtMs - elapsed);
      const remainingToResolve = Math.max(0, resolveAtMs - elapsed);
      const nextProgress = Math.max(
        0,
        Math.min(1, remainingToLock / lockAtMs)
      );

      const beatIndex = Math.min(4, Math.max(1, Math.floor(elapsed / beatLength) + 1));
      const phaseLabel = `Beat ${beatIndex}`;

      setBeat({
        phaseLabel,
        timeLeft: formatTimeLeft(
          isLockedRef.current ? remainingToResolve : remainingToLock
        ),
        progress: nextProgress,
        statusLabel: isLockedRef.current ? "판정 중" : "입력 가능",
      });

      if (!isLockedRef.current && remainingToLock === 0) {
        isLockedRef.current = true;
        setIsLocked(true);
        if (!selectedActionRef.current) {
          selectedActionRef.current = "기";
          setSelectedAction("기");
        }
      }

      if (isLockedRef.current && !hasResolvedRef.current && remainingToLock === 0) {
        hasResolvedRef.current = true;

        const playerActionLabel = selectedActionRef.current ?? "기";
        const playerAction = LABEL_TO_ACTION[playerActionLabel];
        const cpuAction = pickCpuAction(
          enemyRef.current.energy,
          playerRef.current.energy
        );

        const playerState: PlayerState = {
          playerId: PLAYER_ID,
          energy: playerRef.current.energy,
          roundWins: matchRef.current.playerRoundWins,
          lastAction: playerAction,
        };

        const enemyState: PlayerState = {
          playerId: ENEMY_ID,
          energy: enemyRef.current.energy,
          roundWins: matchRef.current.enemyRoundWins,
          lastAction: cpuAction,
        };

        const { resolution, nextStates } = resolveTurn({
          playerA: { id: PLAYER_ID, state: playerState, action: playerAction },
          playerB: { id: ENEMY_ID, state: enemyState, action: cpuAction },
          invalidActionPolicy: "reject",
        });

        const outcome = resolution.status === "win" ? "win" : "draw";
        const { title, subtitle } = getResolutionText(
          playerAction,
          cpuAction,
          outcome,
          resolution.winnerId
        );

        let nextPlayerWins = matchRef.current.playerRoundWins;
        let nextEnemyWins = matchRef.current.enemyRoundWins;

        if (resolution.status === "win") {
          if (resolution.winnerId === PLAYER_ID) {
            nextPlayerWins += 1;
          } else {
            nextEnemyWins += 1;
          }
        }

        const roundWon = resolution.status === "win";
        const nextPlayerEnergy = roundWon ? 0 : nextStates[PLAYER_ID].energy;
        const nextEnemyEnergy = roundWon ? 0 : nextStates[ENEMY_ID].energy;

        setPlayer({
          energy: nextPlayerEnergy,
          lastAction: ACTION_TO_LABEL[playerAction],
        });
        setEnemy({
          energy: nextEnemyEnergy,
          lastAction: ACTION_TO_LABEL[cpuAction],
        });
        setMatch({
          playerRoundWins: nextPlayerWins,
          enemyRoundWins: nextEnemyWins,
        });
        setBeat({
          resultTitle: title,
          resultSubtitle: subtitle,
        });

        if (nextPlayerWins >= 3 || nextEnemyWins >= 3) {
          matchOverRef.current = true;
          setMatch({
            resultLabel: nextPlayerWins >= 3 ? "승리" : "패배",
          });
        }
      }

      if (remainingToResolve === 0) {
        if (matchOverRef.current) {
          return;
        }

        turnIndexRef.current += 1;
        beatLengthRef.current = computeBeatLengthMs(
          turnIndexRef.current,
          defaultTimingPolicy
        );
        startAtRef.current = Date.now();
        isLockedRef.current = false;
        hasResolvedRef.current = false;
        selectedActionRef.current = null;
        setSelectedAction(null);
        setIsLocked(false);
        setBeat({
          resultTitle: "판정 대기",
          resultSubtitle: "히트 / 가드 / 회피",
        });
      }
    }, TICK_MS);

    return () => window.clearInterval(interval);
  }, [setBeat, setEnemy, setMatch, setPlayer]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const action = KEY_ACTION_MAP[key];
      if (!action) return;
      event.preventDefault();
      handleAction(action);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleAction]);

  return (
    <div className="page-shell px-6 py-8 md:px-12">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Match
          </p>
          <h1 className="display-font text-3xl">배틀</h1>
        </div>
        <div className="text-right">
          <p className="text-xs text-[var(--muted)]">Round Score</p>
          <p className="display-font text-2xl">
            {roundScore(match.playerRoundWins)} / {roundScore(match.enemyRoundWins)}
          </p>
        </div>
      </header>

      <div className="mt-4 flex gap-3">
        <Link href="/" className="button-ghost rounded-full px-4 py-2 text-sm">
          로비
        </Link>
        <Link
          href="/result"
          className="button-primary rounded-full px-4 py-2 text-sm"
        >
          결과 화면
        </Link>
      </div>

      <main className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr_1fr]">
        <section className="glow-card p-5">
          <p className="text-sm text-[var(--muted)]">Player</p>
          <h2 className="display-font text-2xl">{player.nickname}</h2>
          <div className="mt-2 flex items-center gap-3 text-xs text-[var(--muted)]">
            <span>에너지 {player.energy}</span>
            <span className="rounded-full border border-[var(--stroke)] px-2 py-1 opacity-60">
              {player.lastAction}
            </span>
          </div>
          <div className="mt-4 rounded-2xl border border-[var(--stroke)] p-4">
            <p className="text-xs text-[var(--muted)]">에너지</p>
            <p className="display-font text-3xl">{player.energy}</p>
          </div>
          <div className="mt-4 rounded-2xl border border-[var(--stroke)] p-4">
            <p className="text-xs text-[var(--muted)]">최근 행동</p>
            <p className="text-lg font-semibold">{player.lastAction}</p>
          </div>
        </section>

        <section className="glow-card p-6 flex flex-col items-center justify-between text-center">
          <div className="w-full">
            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
              <span>{beat.statusLabel}</span>
              <span>{beat.timeLeft}</span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-[var(--panel-strong)]">
              <div
                className="h-2 rounded-full bg-[var(--sun)]"
                style={{ width: `${Math.round(beat.progress * 100)}%` }}
              />
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center">
            <div className="h-40 w-40 rounded-full bg-[radial-gradient(circle_at_top,_#ffb44d,_#ff6b3d_60%,_#20161a_100%)] shadow-2xl" />
            <p className="mt-4 text-sm text-[var(--muted)]">적 캐릭터</p>
          </div>

          <div className="mt-6">
            <p className="display-font text-3xl">{beat.resultTitle}</p>
            <p className="text-sm text-[var(--muted)]">{beat.resultSubtitle}</p>
          </div>
        </section>

        <section className="glow-card p-5">
          <p className="text-sm text-[var(--muted)]">Enemy</p>
          <h2 className="display-font text-2xl">{enemy.nickname}</h2>
          <div className="mt-2 flex items-center gap-3 text-xs text-[var(--muted)]">
            <span>에너지 {enemy.energy}</span>
            <span className="rounded-full border border-[var(--stroke)] px-2 py-1 opacity-60">
              {enemy.lastAction}
            </span>
          </div>
          <div className="mt-4 rounded-2xl border border-[var(--stroke)] p-4">
            <p className="text-xs text-[var(--muted)]">에너지</p>
            <p className="display-font text-3xl">{enemy.energy}</p>
          </div>
          <div className="mt-4 rounded-2xl border border-[var(--stroke)] p-4">
            <p className="text-xs text-[var(--muted)]">최근 행동</p>
            <p className="text-lg font-semibold">{enemy.lastAction}</p>
          </div>
        </section>
      </main>

      <section className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="glow-card p-5">
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Action Bar
          </p>
          <div className="mt-3 flex items-center justify-between text-xs text-[var(--muted)]">
            <span>입력: {selectedAction ? selectedAction : "미선택"}</span>
            <span>{isLocked ? "입력 고정" : "입력 가능"}</span>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {actionLeft.map((action) => (
              <button
                key={action.label}
                className={`rounded-2xl px-4 py-4 text-left ${
                  isDisabled(action.label, player.energy) || isLocked
                    ? "button-disabled button-ghost"
                    : "button-primary"
                }`}
                disabled={isDisabled(action.label, player.energy) || isLocked}
                onClick={() => handleAction(action.label)}
              >
                <p className="text-lg font-semibold">{action.label}</p>
                <p className="text-xs text-[#1d1f2c]">{action.key}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="glow-card p-5">
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Defense
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {actionRight.map((action) => (
              <button
                key={action.label}
                className={`rounded-2xl px-4 py-4 text-left ${
                  isDisabled(action.label, player.energy) || isLocked
                    ? "button-disabled button-ghost"
                    : "button-ghost"
                }`}
                disabled={isDisabled(action.label, player.energy) || isLocked}
                onClick={() => handleAction(action.label)}
              >
                <p className="text-lg font-semibold">{action.label}</p>
                <p className="text-xs text-[var(--muted)]">{action.key}</p>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
