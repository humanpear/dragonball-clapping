"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRoom } from "../../lib/rooms";
import { useGameStore } from "../../store/useGameStore";
import { signInWithGoogle } from "../../providers";
import { DebugPanel } from "../../components/DebugPanel";

export default function RoomCreatePage() {
  const router = useRouter();
  const { isLoggedIn, profile } = useGameStore();
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!profile) {
      setError("로그인이 필요합니다.");
      return;
    }
    setIsCreating(true);
    setError(null);
    try {
      const room = await createRoom(profile.uid);
      router.push(`/room/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "방 생성 실패");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="page-shell px-6 py-10 md:px-12">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Room
          </p>
          <h1 className="display-font text-3xl">방 코드 만들기</h1>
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
          <p className="text-sm text-[var(--muted)]">
            6자리 방 코드를 생성하고 대기합니다.
          </p>
          <div className="mt-6 flex items-center gap-3">
            {isLoggedIn ? (
              <button
                className="button-primary rounded-full px-6 py-3 text-sm"
                onClick={handleCreate}
                disabled={isCreating}
              >
                {isCreating ? "생성 중..." : "방 코드 생성"}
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
            title="room/create state"
            payload={{
              isLoggedIn,
              profileUid: profile?.uid ?? null,
              isCreating,
              error,
            }}
          />
        </div>
      </main>
    </div>
  );
}
