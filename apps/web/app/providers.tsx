"use client";

import { useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "./lib/supabaseClient";
import { formatLastSeen } from "./lib/time";
import { useGameStore } from "./store/useGameStore";

const ensureNickname = (fallback: string) => {
  const input = typeof window !== "undefined"
    ? window.prompt("닉네임을 입력하세요 (최대 8자)", fallback)
    : fallback;
  if (!input) return fallback.slice(0, 8);
  return input.trim().slice(0, 8) || fallback.slice(0, 8);
};

const isProfilesMissingError = (error: unknown) => {
  if (!error || typeof error !== "object") return false;
  const maybeCode = (error as { code?: string }).code;
  return maybeCode === "PGRST205";
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setAuth, setProfile } = useGameStore();

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuth(false);
      setProfile(undefined);
      return;
    }

    const supabase = getSupabaseClient();

    const handleSession = async (user: User | null) => {
      if (!user) {
        setAuth(false);
        setProfile(undefined);
        return;
      }

      setAuth(true);
      const nowMs = Date.now();
      const fallbackNickname = (user.user_metadata?.full_name ?? "플레이어").slice(0, 8);

      const { data: existing, error: selectError } = await supabase
        .from("profiles")
        .select("id,nickname,avatar_url,last_seen_at,stats_wins,stats_losses")
        .eq("id", user.id)
        .maybeSingle();

      if (selectError) {
        if (!isProfilesMissingError(selectError)) {
          console.error("profiles 조회 실패", selectError);
        }
        setProfile({
          uid: user.id,
          nickname: fallbackNickname,
          avatarUrl: user.user_metadata?.avatar_url ?? undefined,
          lastSeenText: formatLastSeen(nowMs),
        });
        return;
      }

      const nicknameToSave = existing?.nickname
        ?? ensureNickname(user.user_metadata?.full_name ?? "플레이어");

      const { error: upsertError } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          nickname: nicknameToSave,
          avatar_url: existing?.avatar_url ?? user.user_metadata?.avatar_url ?? null,
          last_seen_at: new Date(nowMs).toISOString(),
          stats_wins: existing?.stats_wins ?? 0,
          stats_losses: existing?.stats_losses ?? 0,
        },
        { onConflict: "id" }
      );
      if (upsertError) {
        console.error("profiles 업서트 실패", upsertError);
      }

      const { data: confirmed, error: confirmError } = await supabase
        .from("profiles")
        .select("id,nickname,avatar_url,last_seen_at")
        .eq("id", user.id)
        .maybeSingle();
      if (confirmError) {
        console.error("profiles 재조회 실패", confirmError);
      }

      const resolvedNickname = confirmed?.nickname ?? nicknameToSave ?? fallbackNickname;
      const parsedLastSeen = confirmed?.last_seen_at
        ? Date.parse(confirmed.last_seen_at)
        : nowMs;

      setProfile({
        uid: user.id,
        nickname: resolvedNickname,
        avatarUrl: confirmed?.avatar_url ?? user.user_metadata?.avatar_url ?? undefined,
        lastSeenText: formatLastSeen(Number.isNaN(parsedLastSeen) ? nowMs : parsedLastSeen),
      });
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setAuth(false);
        setProfile(undefined);
        return;
      }
      handleSession(data.session?.user ?? null);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        await handleSession(session?.user ?? null);
      }
    );

    return () => subscription.subscription.unsubscribe();
  }, [setAuth, setProfile]);

  return <>{children}</>;
}

export async function signInWithGoogle() {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
  }
  const supabase = getSupabaseClient();
  const siteUrl = typeof window !== "undefined"
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_SITE_URL ?? "");
  const redirectTo = siteUrl ? `${siteUrl.replace(/\/$/, "")}/auth/callback` : undefined;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
    },
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function signOutUser() {
  if (!isSupabaseConfigured) {
    return;
  }
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    throw new Error(error.message);
  }
  // Best effort: provider session도 서버에서 종료 시도(실패해도 로컬 로그아웃은 유지).
  void supabase.auth.signOut({ scope: "global" });
}
