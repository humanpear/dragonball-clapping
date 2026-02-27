"use client";

import Link from "next/link";
import { useGameStore } from "../store/useGameStore";

export default function ResultPage() {
  const { match } = useGameStore();

  return (
    <div className="page-shell px-6 py-10 md:px-12">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Result
          </p>
          <h1 className="display-font text-3xl">결과</h1>
        </div>
        <Link href="/" className="button-ghost rounded-full px-4 py-2 text-sm">
          로비 복귀
        </Link>
      </header>

      <div className="mt-4">
        <Link href="/battle" className="button-primary rounded-full px-4 py-2 text-sm">
          리매치 시작
        </Link>
      </div>

      <main className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="glow-card p-8 text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
            Match End
          </p>
          <h2 className="display-font text-5xl md:text-6xl text-[var(--sun)]">
            {match.resultLabel}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            다음 매치에서도 기세를 이어가세요.
          </p>

          <div className="mt-8 grid gap-3 md:grid-cols-2">
            <button className="button-primary rounded-2xl px-5 py-4">
              리매치
            </button>
            <button className="button-ghost rounded-2xl px-5 py-4">
              결과 공유 (준비중)
            </button>
          </div>
        </section>

        <section className="grid gap-6">
          <div className="glow-card p-6">
            <h3 className="display-font text-2xl">스코어 보드</h3>
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-[var(--stroke)] p-4">
              <div>
                <p className="text-sm text-[var(--muted)]">YOU</p>
                <p className="display-font text-3xl">{match.playerRoundWins}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-[var(--muted)]">RIVAL</p>
                <p className="display-font text-3xl">{match.enemyRoundWins}</p>
              </div>
            </div>
          </div>

          <div className="glow-card p-6">
            <h3 className="display-font text-2xl">하이라이트</h3>
            <ul className="mt-4 grid gap-3">
              {match.highlights.map((item) => (
                <li
                  key={item}
                  className="rounded-2xl border border-[var(--stroke)] px-4 py-3 text-sm text-[var(--muted)]"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="glow-card p-6">
            <h3 className="display-font text-2xl">다음 액션</h3>
            <div className="mt-4 grid gap-3">
              <button className="button-primary rounded-2xl px-5 py-4 text-left">
                랭크 모드 오픈 알림 받기
              </button>
              <button className="button-ghost rounded-2xl px-5 py-4 text-left">
                팀 공유용 코드 복사
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
