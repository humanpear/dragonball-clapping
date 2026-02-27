(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/apps/web/app/lib/supabaseClient.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getSupabaseClient",
    ()=>getSupabaseClient,
    "isSupabaseConfigured",
    ()=>isSupabaseConfigured
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@supabase/supabase-js/dist/index.mjs [app-client] (ecmascript) <locals>");
"use client";
;
const supabaseUrl = ("TURBOPACK compile-time value", "https://vxeekadmyaibpkznxcpp.supabase.co") ?? "";
const supabaseAnonKey = ("TURBOPACK compile-time value", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ4ZWVrYWRteWFpYnBrem54Y3BwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxODU3MzgsImV4cCI6MjA4Nzc2MTczOH0.lsQ-hSLD5Q7U7NkRFF6SFIDyaFb0GvH3mMXBHCcBeIY") ?? "";
const isSupabaseConfigured = Boolean(supabaseUrl) && Boolean(supabaseAnonKey);
let cachedClient = null;
const getSupabaseClient = ()=>{
    if (cachedClient) return cachedClient;
    if (!isSupabaseConfigured) {
        throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
    }
    cachedClient = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: true,
            autoRefreshToken: true
        }
    });
    return cachedClient;
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/web/app/lib/time.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "formatLastSeen",
    ()=>formatLastSeen
]);
function formatLastSeen(timestampMs) {
    if (!timestampMs) return "미기록";
    const diffMs = Date.now() - timestampMs;
    if (diffMs < 30_000) return "방금 전";
    if (diffMs < 60_000) return "1분 이내";
    const minutes = Math.floor(diffMs / 60_000);
    if (minutes < 60) return `${minutes}분 전`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}시간 전`;
    const days = Math.floor(hours / 24);
    return `${days}일 전`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/web/app/store/useGameStore.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useGameStore",
    ()=>useGameStore
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zustand$2f$esm$2f$react$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/zustand/esm/react.mjs [app-client] (ecmascript)");
"use client";
;
const useGameStore = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zustand$2f$esm$2f$react$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["create"])((set)=>({
        isLoggedIn: false,
        profile: undefined,
        player: {
            nickname: "손오공",
            energy: 0,
            lastAction: "기"
        },
        enemy: {
            nickname: "베지터",
            energy: 0,
            lastAction: "기"
        },
        beat: {
            phaseLabel: "Beat 1",
            timeLeft: "00:00.0",
            progress: 1,
            statusLabel: "입력 가능",
            resultTitle: "판정 대기",
            resultSubtitle: "히트 / 가드 / 회피"
        },
        match: {
            playerRoundWins: 0,
            enemyRoundWins: 0,
            resultLabel: "무승부",
            highlights: [
                "총 라운드 0",
                "최고 연속 무승부 0",
                "최소 Beat 2.0s"
            ]
        },
        setPlayer: (partial)=>set((state)=>({
                    player: {
                        ...state.player,
                        ...partial
                    }
                })),
        setEnemy: (partial)=>set((state)=>({
                    enemy: {
                        ...state.enemy,
                        ...partial
                    }
                })),
        setBeat: (partial)=>set((state)=>({
                    beat: {
                        ...state.beat,
                        ...partial
                    }
                })),
        setMatch: (partial)=>set((state)=>({
                    match: {
                        ...state.match,
                        ...partial
                    }
                })),
        setAuth: (isLoggedIn)=>set(()=>({
                    isLoggedIn
                })),
        setProfile: (profile)=>set(()=>({
                    profile
                }))
    }));
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/web/app/providers.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AuthProvider",
    ()=>AuthProvider,
    "signInWithGoogle",
    ()=>signInWithGoogle,
    "signOutUser",
    ()=>signOutUser
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/app/lib/supabaseClient.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$time$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/app/lib/time.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$store$2f$useGameStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/app/store/useGameStore.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
const ensureNickname = (fallback)=>{
    const input = ("TURBOPACK compile-time truthy", 1) ? window.prompt("닉네임을 입력하세요 (최대 8자)", fallback) : "TURBOPACK unreachable";
    if (!input) return fallback.slice(0, 8);
    return input.trim().slice(0, 8) || fallback.slice(0, 8);
};
function AuthProvider({ children }) {
    _s();
    const { setAuth, setProfile } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$store$2f$useGameStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useGameStore"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "AuthProvider.useEffect": ()=>{
            if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
                setAuth(false);
                setProfile(undefined);
                return;
            }
            const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
            const handleSession = {
                "AuthProvider.useEffect.handleSession": async (user)=>{
                    if (!user) {
                        setAuth(false);
                        setProfile(undefined);
                        return;
                    }
                    setAuth(true);
                    const nowMs = Date.now();
                    const fallbackNickname = (user.user_metadata?.full_name ?? "플레이어").slice(0, 8);
                    const { data: existing, error: selectError } = await supabase.from("profiles").select("id,nickname,avatar_url,last_seen_at,stats_wins,stats_losses").eq("id", user.id).maybeSingle();
                    if (selectError) {
                        console.error("profiles 조회 실패", selectError);
                        setProfile({
                            uid: user.id,
                            nickname: fallbackNickname,
                            avatarUrl: user.user_metadata?.avatar_url ?? undefined,
                            lastSeenText: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$time$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatLastSeen"])(nowMs)
                        });
                        return;
                    }
                    const nicknameToSave = existing?.nickname ?? ensureNickname(user.user_metadata?.full_name ?? "플레이어");
                    const { error: upsertError } = await supabase.from("profiles").upsert({
                        id: user.id,
                        nickname: nicknameToSave,
                        avatar_url: existing?.avatar_url ?? user.user_metadata?.avatar_url ?? null,
                        last_seen_at: new Date(nowMs).toISOString(),
                        stats_wins: existing?.stats_wins ?? 0,
                        stats_losses: existing?.stats_losses ?? 0
                    }, {
                        onConflict: "id"
                    });
                    if (upsertError) {
                        console.error("profiles 업서트 실패", upsertError);
                    }
                    const { data: confirmed, error: confirmError } = await supabase.from("profiles").select("id,nickname,avatar_url,last_seen_at").eq("id", user.id).maybeSingle();
                    if (confirmError) {
                        console.error("profiles 재조회 실패", confirmError);
                    }
                    const resolvedNickname = confirmed?.nickname ?? nicknameToSave ?? fallbackNickname;
                    const parsedLastSeen = confirmed?.last_seen_at ? Date.parse(confirmed.last_seen_at) : nowMs;
                    setProfile({
                        uid: user.id,
                        nickname: resolvedNickname,
                        avatarUrl: confirmed?.avatar_url ?? user.user_metadata?.avatar_url ?? undefined,
                        lastSeenText: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$time$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatLastSeen"])(Number.isNaN(parsedLastSeen) ? nowMs : parsedLastSeen)
                    });
                }
            }["AuthProvider.useEffect.handleSession"];
            supabase.auth.getSession().then({
                "AuthProvider.useEffect": ({ data })=>{
                    handleSession(data.session?.user ?? null);
                }
            }["AuthProvider.useEffect"]);
            const { data: subscription } = supabase.auth.onAuthStateChange({
                "AuthProvider.useEffect": async (_event, session)=>{
                    await handleSession(session?.user ?? null);
                }
            }["AuthProvider.useEffect"]);
            return ({
                "AuthProvider.useEffect": ()=>subscription.subscription.unsubscribe()
            })["AuthProvider.useEffect"];
        }
    }["AuthProvider.useEffect"], [
        setAuth,
        setProfile
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: children
    }, void 0, false);
}
_s(AuthProvider, "exAWuuvEE5kobALoMppnGjcUY/s=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$store$2f$useGameStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useGameStore"]
    ];
});
_c = AuthProvider;
async function signInWithGoogle() {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const siteUrl = ("TURBOPACK compile-time truthy", 1) ? window.location.origin : "TURBOPACK unreachable";
    const redirectTo = siteUrl ? `${siteUrl.replace(/\/$/, "")}/auth/callback` : undefined;
    await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo
        }
    });
}
async function signOutUser() {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        return;
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    await supabase.auth.signOut();
}
var _c;
__turbopack_context__.k.register(_c, "AuthProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=apps_web_app_f452f573._.js.map