"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type {
  MatchDoc,
  TurnDoc,
  TurnResolution,
  TurnSubmissionDoc,
} from "@dragonball/shared-types";
import { submitTurnAction, subscribeMatch, subscribeSubmissions, subscribeTurn } from "../../../../lib/rooms";
import { useGameStore, type ActionLabel } from "../../../../store/useGameStore";
import { DebugPanel } from "../../../../components/DebugPanel";

const actionLeft: ActionLabel[] = ["기", "공격", "에네르기파"];
const actionRight: ActionLabel[] = ["막기", "순간이동"];

const LABEL_TO_ACTION = {
  기: "ki",
  공격: "attack",
  에네르기파: "energy_blast",
  막기: "block",
  순간이동: "teleport",
} as const;

const ACTION_TO_LABEL = {
  ki: "기",
  attack: "공격",
  energy_blast: "에네르기파",
  block: "막기",
  teleport: "순간이동",
} as const;

const resolutionToText = (resolution?: TurnResolution) => {
  if (!resolution) {
    return { title: "판정 대기", subtitle: "입력 수집 중" };
  }
  if (resolution.status === "invalid_input") {
    return { title: "무효", subtitle: "입력 오류" };
  }
  if (resolution.status === "draw") {
    return { title: "무승부", subtitle: "동일/상쇄" };
  }
  if (resolution.status === "win") {
    return { title: "승부", subtitle: "승자 결정" };
  }
  return { title: "판정", subtitle: "처리 중" };
};

export default function RoomMatchPage() {
  const params = useParams<{ code: string; matchId: string }>();
  const router = useRouter();
  const { profile } = useGameStore();
  const [match, setMatch] = useState<MatchDoc | null>(null);
  const [turn, setTurn] = useState<TurnDoc | null>(null);
  const [submissions, setSubmissions] = useState<TurnSubmissionDoc[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ActionLabel | null>(null);
  const resolution = turn?.resolution;

  const code = useMemo(() => params.code, [params.code]);
  const matchId = useMemo(() => params.matchId, [params.matchId]);

  useEffect(() => {
    if (!code || !matchId) return undefined;
    const unsubMatch = subscribeMatch(code, matchId, setMatch);
    return () => unsubMatch();
  }, [code, matchId]);

  useEffect(() => {
    if (!code || !matchId || !match?.currentTurnId) return undefined;
    const unsubTurn = subscribeTurn(code, matchId, match.currentTurnId, setTurn);
    const unsubSub = subscribeSubmissions(code, matchId, match.currentTurnId, setSubmissions);
    return () => {
      unsubTurn();
      unsubSub();
    };
  }, [code, matchId, match?.currentTurnId]);

  const handleSubmit = async (label: ActionLabel) => {
    if (!profile || !code || !matchId || !match?.currentTurnId) {
      setError("입력 제출에 필요한 정보가 부족합니다.");
      return;
    }
    setError(null);
    setSelected(label);
    try {
      await submitTurnAction(code, matchId, match.currentTurnId, {
        playerId: profile.uid,
        action: LABEL_TO_ACTION[label],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "입력 제출 실패");
    }
  };

  return (
    <div className="page-shell px-6 py-10 md:px-12">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Match Sync
          </p>
          <h1 className="display-font text-3xl">턴 입력 동기화</h1>
        </div>
        <button
          className="button-ghost rounded-full px-4 py-2 text-sm"
          onClick={() => router.push(`/room/${code}`)}
        >
          대기방
        </button>
      </header>

      <main className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="glow-card p-6">
          <p className="text-xs text-[var(--muted)]">Match</p>
          <p className="text-lg font-semibold">{match?.id ?? "로딩 중..."}</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            상태: {match?.status ?? "알 수 없음"}
          </p>
          <p className="text-sm text-[var(--muted)]">
            현재 턴: {match?.currentTurnId ?? "-"}
          </p>
          <div className="mt-4 rounded-2xl border border-[var(--stroke)] p-4">
            <p className="text-xs text-[var(--muted)]">판정 결과</p>
            <p className="display-font text-2xl">
              {resolutionToText(resolution).title}
            </p>
            <p className="text-sm text-[var(--muted)]">
              {resolutionToText(resolution).subtitle}
            </p>
          </div>

          <div className="mt-6">
            <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
              Action
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              선택: {selected ?? "미선택"}
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {actionLeft.map((action) => (
                <button
                  key={action}
                  className="button-primary rounded-2xl px-4 py-4 text-left"
                  onClick={() => handleSubmit(action)}
                >
                  <p className="text-lg font-semibold">{action}</p>
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {actionRight.map((action) => (
                <button
                  key={action}
                  className="button-ghost rounded-2xl px-4 py-4 text-left"
                  onClick={() => handleSubmit(action)}
                >
                  <p className="text-lg font-semibold">{action}</p>
                </button>
              ))}
            </div>
            {error ? (
              <p className="mt-4 text-sm text-[var(--ember)]">{error}</p>
            ) : null}
          </div>
        </section>

        <section className="glow-card p-6">
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Submissions
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            턴 상태: {turn?.status ?? "로딩 중"}
          </p>
          <div className="mt-4 rounded-2xl border border-[var(--stroke)] p-4">
            <ul className="grid gap-2 text-sm">
              {submissions.length === 0 ? (
                <li className="text-[var(--muted)]">아직 제출 없음</li>
              ) : (
                submissions.map((submission) => (
                  <li key={submission.playerId} className="flex justify-between">
                    <span>{submission.playerId}</span>
                    <span className="text-[var(--sun)]">
                      {ACTION_TO_LABEL[submission.action]}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
          <div className="mt-6 rounded-2xl border border-[var(--stroke)] p-4">
            <p className="text-xs text-[var(--muted)]">에너지/승수</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {match?.playerIds.map((playerId) => {
                const state = match.playerStates[playerId];
                return (
                  <li key={playerId} className="flex justify-between">
                    <span>{playerId}</span>
                    <span className="text-[var(--muted)]">
                      에너지 {state?.energy ?? "-"} / 승수 {state?.roundWins ?? "-"}
                    </span>
                  </li>
                );
              }) ?? <li className="text-[var(--muted)]">대기 중...</li>}
            </ul>
          </div>
          <DebugPanel
            title="room/match sync"
            payload={{
              code,
              matchId,
              profileUid: profile?.uid ?? null,
              matchStatus: match?.status ?? null,
              currentTurnId: match?.currentTurnId ?? null,
              turnStatus: turn?.status ?? null,
              selected,
              submissionsCount: submissions.length,
              submissions,
              resolution,
              error,
            }}
          />
        </section>
      </main>
    </div>
  );
}
