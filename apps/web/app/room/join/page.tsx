"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { joinRoom } from "../../lib/rooms";
import { useGameStore } from "../../store/useGameStore";
import { signInWithGoogle } from "../../providers";
import { DebugPanel } from "../../components/DebugPanel";

export default function RoomJoinPage() {
  const router = useRouter();
  const { isLoggedIn, profile } = useGameStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const handleJoin = async () => {
    if (!profile) {
      setError("로그인이 필요합니다.");
      return;
    }
    if (code.length !== 6) {
      setError("6자리 코드를 입력하세요.");
      return;
    }
    setIsJoining(true);
    setError(null);
    try {
      const room = await joinRoom(code, profile.uid);
      router.push(`/room/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "방 참여 실패");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="page-shell px-6 py-10 md:px-12">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Room
          </p>
          <h1 className="display-font text-3xl">방 참여</h1>
        </div>
        <button
          className="button-ghost rounded-full px-4 py-2 text-sm"
          onClick={() => router.push("/")}
        >
          로비
        </button>
      </header>

      <main className="mt-10 max-w-xl">
        <div className="glow-card p-6">
          <label className="text-sm text-[var(--muted)]" htmlFor="roomCode">
            6자리 방 코드
          </label>
          <input
            id="roomCode"
            className="mt-3 w-full rounded-2xl border border-[var(--stroke)] bg-transparent px-4 py-3 text-lg tracking-[0.4em] text-center uppercase"
            value={code}
            onChange={(event) => {
              const next = event.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(next);
            }}
            placeholder="000000"
            inputMode="numeric"
            autoComplete="one-time-code"
          />
          <div className="mt-6 flex items-center gap-3">
            {isLoggedIn ? (
              <button
                className="button-primary rounded-full px-6 py-3 text-sm"
                onClick={handleJoin}
                disabled={isJoining}
              >
                {isJoining ? "참여 중..." : "방 참여"}
              </button>
            ) : (
              <button
                className="button-primary rounded-full px-6 py-3 text-sm"
                onClick={() => signInWithGoogle()}
              >
                구글 로그인
              </button>
            )}
          </div>
          {error ? (
            <p className="mt-4 text-sm text-[var(--ember)]">{error}</p>
          ) : null}
          <DebugPanel
            title="room/join state"
            payload={{
              isLoggedIn,
              profileUid: profile?.uid ?? null,
              code,
              isJoining,
              error,
            }}
          />
        </div>
      </main>
    </div>
  );
}
