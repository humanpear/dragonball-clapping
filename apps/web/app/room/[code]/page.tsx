"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createMatch, subscribeRoom } from "../../lib/rooms";
import { useGameStore } from "../../store/useGameStore";
import type { Room } from "@dragonball/shared-types";

const statusLabel: Record<Room["status"], string> = {
  idle: "대기",
  waiting: "상대 대기",
  ready: "상대 입장 완료",
  in_match: "매치 진행",
  finished: "완료",
  closed: "종료됨",
};

export default function RoomDetailPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const { profile } = useGameStore();
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const code = useMemo(() => params.code, [params.code]);

  useEffect(() => {
    if (!code) return undefined;
    return subscribeRoom(code, setRoom);
  }, [code]);

  const handleStart = async () => {
    if (!room || !profile) {
      setError("방 정보를 불러오는 중입니다.");
      return;
    }
    if (room.hostId !== profile.uid) {
      setError("방장만 매치를 시작할 수 있습니다.");
      return;
    }
    if (room.playerIds.length < 2) {
      setError("상대가 아직 입장하지 않았습니다.");
      return;
    }
    setIsStarting(true);
    setError(null);
    try {
      const result = await createMatch(room.code, room.playerIds);
      router.push(`/room/${room.code}/match/${result.match.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "매치 시작 실패");
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="page-shell px-6 py-10 md:px-12">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Room
          </p>
          <h1 className="display-font text-3xl">대기방</h1>
        </div>
        <button
          className="button-ghost rounded-full px-4 py-2 text-sm"
          onClick={() => router.push("/")}
        >
          로비
        </button>
      </header>

      <main className="mt-10 max-w-2xl">
        <div className="glow-card p-6">
          <p className="text-xs text-[var(--muted)]">ROOM CODE</p>
          <p className="display-font text-5xl tracking-[0.5em]">{code}</p>
          <p className="mt-3 text-sm text-[var(--muted)]">
            상태: {room ? statusLabel[room.status] : "로드 중..."}
          </p>
          <div className="mt-6 rounded-2xl border border-[var(--stroke)] p-4">
            <p className="text-xs text-[var(--muted)]">참가자</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {room?.playerIds.map((id) => (
                <li key={id} className="flex items-center justify-between">
                  <span>{id === profile?.uid ? "나" : id}</span>
                  {id === room?.hostId ? (
                    <span className="text-[var(--sun)]">HOST</span>
                  ) : null}
                </li>
              )) ?? <li className="text-[var(--muted)]">대기 중...</li>}
            </ul>
          </div>
          <div className="mt-6 flex items-center gap-3">
            <button
              className="button-primary rounded-full px-6 py-3 text-sm"
              disabled={!room || room.status !== "ready" || isStarting}
              onClick={handleStart}
            >
              {isStarting ? "매치 시작 중..." : "매치 시작"}
            </button>
            <button
              className="button-ghost rounded-full px-6 py-3 text-sm"
              onClick={() => router.push("/")}
            >
              로비 복귀
            </button>
          </div>
          {room?.currentMatchId ? (
            <button
              className="mt-3 button-ghost rounded-full px-6 py-3 text-sm"
              onClick={() =>
                router.push(`/room/${room.code}/match/${room.currentMatchId}`)
              }
            >
              기존 매치로 이동
            </button>
          ) : null}
          {error ? (
            <p className="mt-4 text-sm text-[var(--ember)]">{error}</p>
          ) : null}
          <p className="mt-4 text-xs text-[var(--muted)]">
            리매치 상태: {room?.rematch?.status ?? "idle"}
          </p>
        </div>
      </main>
    </div>
  );
}
