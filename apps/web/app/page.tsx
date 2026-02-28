"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useGameStore } from "./store/useGameStore";
import { signInWithGoogle, signOutUser } from "./providers";
import { quickMatch } from "./lib/rooms";

const menuItems = [
  {
    title: "빠른 시작",
    desc: "랜덤 유저와 즉시 매칭",
    status: "active",
    href: "/battle",
  },
  {
    title: "랭크 게임",
    desc: "시즌 랭크 준비중",
    status: "disabled",
  },
  {
    title: "VS CPU",
    desc: "싱글 플레이 모드",
    status: "active",
    href: "/battle",
  },
  {
    title: "튜토리얼",
    desc: "기본 룰 익히기",
    status: "disabled",
  },
];

const roomActions = [
  {
    title: "방 코드 만들기",
    desc: "6자리 코드 생성 후 대기",
    href: "/room/create",
  },
  {
    title: "방 참여",
    desc: "코드 입력 후 매칭",
    href: "/room/join",
  },
];

export default function Home() {
  const router = useRouter();
  const { isLoggedIn, profile, setAuth, setProfile } = useGameStore();
  const [quickStartError, setQuickStartError] = useState<string | null>(null);
  const [isQuickStarting, setIsQuickStarting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthPending, setIsAuthPending] = useState(false);

  const withAuthTimeout = async <T,>(promise: Promise<T>, ms = 8000): Promise<T> => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error("인증 요청 시간 초과입니다. 잠시 후 다시 시도해주세요."));
      }, ms);
    });
    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  };

  const handleQuickStart = async () => {
    if (!profile) {
      setQuickStartError("로그인이 필요합니다.");
      return;
    }
    setIsQuickStarting(true);
    setQuickStartError(null);
    try {
      const room = await quickMatch(profile.uid);
      router.push(`/room/${room.code}`);
    } catch (err) {
      setQuickStartError(err instanceof Error ? err.message : "매칭 실패");
    } finally {
      setIsQuickStarting(false);
    }
  };

  const handleSignIn = async () => {
    setAuthError(null);
    setIsAuthPending(true);
    try {
      await withAuthTimeout(signInWithGoogle(), 8000);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "로그인 실패");
    } finally {
      setIsAuthPending(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setIsAuthPending(true);
    try {
      await withAuthTimeout(signOutUser(), 8000);
      setAuth(false);
      setProfile(undefined);
      router.refresh();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "로그아웃 실패");
    } finally {
      setIsAuthPending(false);
    }
  };

  return (
    <div className="page-shell px-6 py-10 md:px-12">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="badge">MVP</span>
          <div>
            <p className="text-sm text-[var(--muted)]">Dragonball SS</p>
            <h1 className="display-font text-3xl md:text-4xl">쎄쎄쎄 아레나</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isLoggedIn && profile?.avatarUrl ? (
            <Image
              src={profile.avatarUrl}
              alt="프로필"
              width={40}
              height={40}
              unoptimized
              className="h-10 w-10 rounded-full border border-[var(--stroke)] object-cover"
            />
          ) : (
            <div className="h-10 w-10 rounded-full border border-[var(--stroke)] bg-[var(--panel-strong)]" />
          )}
          {isLoggedIn ? (
            <>
              <button
                className="button-ghost rounded-full px-4 py-2 text-sm"
                disabled
              >
                프로필
              </button>
              <button
                className="button-primary rounded-full px-4 py-2 text-sm"
                disabled={isAuthPending}
                onClick={handleSignOut}
              >
                {isAuthPending ? "처리 중..." : "로그아웃"}
              </button>
            </>
          ) : (
            <button
              className="button-primary rounded-full px-4 py-2 text-sm"
              disabled={isAuthPending}
              onClick={handleSignIn}
            >
              {isAuthPending ? "처리 중..." : "구글 로그인"}
            </button>
          )}
        </div>
      </header>
      {authError ? (
        <p className="mt-3 text-sm text-[var(--ember)]">{authError}</p>
      ) : null}

      <main className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="glow-card p-6 md:p-10 enter-rise">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
                Mobile First Battle
              </p>
              <h2 className="display-font text-4xl md:text-5xl">
                4BEAT
                <span className="text-[var(--sun)]"> 결투</span>
              </h2>
              <p className="mt-3 text-sm text-[var(--muted)]">
                서버 기준 타이머, 입력 고정, 단 한 번의 선택.
              </p>
            </div>
            <div className="pulse-ring h-16 w-16 rounded-full bg-[var(--ember)]/20" />
          </div>
          <div className="mt-8 grid gap-4">
            {menuItems.map((item) => {
              if (item.title === "빠른 시작" && item.status === "active") {
                return (
                  <button
                    key={item.title}
                    className="flex items-center justify-between rounded-2xl border border-[var(--stroke)] px-5 py-4 text-left transition-all hover:-translate-y-0.5 button-ghost"
                    onClick={handleQuickStart}
                    disabled={isQuickStarting}
                  >
                    <div>
                      <p className="text-lg font-semibold">{item.title}</p>
                      <p className="text-sm text-[var(--muted)]">{item.desc}</p>
                    </div>
                    <span className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
                      {isQuickStarting ? "..." : "Play"}
                    </span>
                  </button>
                );
              }

              const button = (
                <div
                  className={`flex items-center justify-between rounded-2xl border border-[var(--stroke)] px-5 py-4 text-left transition-all hover:-translate-y-0.5 ${
                    item.status === "disabled" ? "button-disabled" : "button-ghost"
                  }`}
                >
                  <div>
                    <p className="text-lg font-semibold">{item.title}</p>
                    <p className="text-sm text-[var(--muted)]">{item.desc}</p>
                  </div>
                  <span className="text-xs uppercase tracking-[0.4em] text-[var(--muted)]">
                    {item.status === "disabled" ? "Soon" : "Play"}
                  </span>
                </div>
              );

              if (item.status === "disabled" || !item.href) {
                return (
                  <div key={item.title} aria-disabled>
                    {button}
                  </div>
                );
              }

              return (
                <Link key={item.title} href={item.href}>
                  {button}
                </Link>
              );
            })}
            {quickStartError ? (
              <p className="text-sm text-[var(--ember)]">{quickStartError}</p>
            ) : null}
          </div>
        </section>

        <section className="grid gap-6">
          <div className="glow-card p-6 enter-rise">
            <h3 className="display-font text-2xl">방 만들기</h3>
            <div className="mt-4 grid gap-3">
              {roomActions.map((action) => (
                <Link key={action.title} href={action.href}>
                  <div className="button-primary rounded-2xl px-5 py-4 text-left shadow-lg shadow-[var(--ember)]/30">
                    <p className="text-lg font-semibold">{action.title}</p>
                    <p className="text-sm text-[#1d1f2c]">{action.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="glow-card p-6 enter-rise">
            <h3 className="display-font text-2xl">플레이 상태</h3>
            <div className="mt-4 rounded-2xl border border-[var(--stroke)] p-4">
              <p className="text-sm text-[var(--muted)]">
                {isLoggedIn ? "로그인됨" : "로그인 후 표시"}
              </p>
              <div className="mt-3 flex items-center justify-between">
                <div>
                  <p className="text-lg font-semibold">
                    {profile?.nickname ?? "닉네임"}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    최근 접속 {profile?.lastSeenText ?? "미기록"}
                  </p>
                </div>
                {profile?.avatarUrl ? (
                  <Image
                    src={profile.avatarUrl}
                    alt="프로필"
                    width={48}
                    height={48}
                    unoptimized
                    className="h-12 w-12 rounded-full border border-[var(--stroke)] object-cover"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-[var(--panel-strong)]" />
                )}
              </div>
            </div>
          </div>

          <div className="glow-card p-6 enter-rise">
            <h3 className="display-font text-2xl">키 안내</h3>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-[var(--stroke)] p-3">
                <p className="font-semibold">D</p>
                <p className="text-[var(--muted)]">기</p>
              </div>
              <div className="rounded-xl border border-[var(--stroke)] p-3">
                <p className="font-semibold">F</p>
                <p className="text-[var(--muted)]">공격</p>
              </div>
              <div className="rounded-xl border border-[var(--stroke)] p-3">
                <p className="font-semibold">Space</p>
                <p className="text-[var(--muted)]">에네르기파</p>
              </div>
              <div className="rounded-xl border border-[var(--stroke)] p-3">
                <p className="font-semibold">J</p>
                <p className="text-[var(--muted)]">막기</p>
              </div>
              <div className="rounded-xl border border-[var(--stroke)] p-3">
                <p className="font-semibold">K</p>
                <p className="text-[var(--muted)]">순간이동</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <div className="mt-10 neon-line" />
    </div>
  );
}
