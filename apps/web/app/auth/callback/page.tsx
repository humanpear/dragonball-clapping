"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient, isSupabaseConfigured } from "../../lib/supabaseClient";

export default function AuthCallbackPage() {
  const router = useRouter();
  const configError = !isSupabaseConfigured
    ? "Supabase 환경 변수가 설정되지 않았습니다."
    : null;
  const [error, setError] = useState<string | null>(configError);

  useEffect(() => {
    if (configError) {
      return;
    }

    const supabase = getSupabaseClient();

    supabase.auth.getSession().then(({ error: sessionError }) => {
      if (sessionError) {
        setError(sessionError.message);
        return;
      }
      router.replace("/");
    });
  }, [configError, router]);

  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-6 py-10">
      <div className="glow-card w-full max-w-md p-6 text-center">
        <h1 className="display-font text-3xl">로그인 처리 중</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          잠시만 기다려주세요. 세션을 확인하고 있습니다.
        </p>
        {error ? <p className="mt-4 text-sm text-[var(--ember)]">{error}</p> : null}
      </div>
    </div>
  );
}
