(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/packages/game-engine/src/index.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "applyClockOffset",
    ()=>applyClockOffset,
    "applyEnergyChange",
    ()=>applyEnergyChange,
    "computeBeatLengthMs",
    ()=>computeBeatLengthMs,
    "computeTurnTiming",
    ()=>computeTurnTiming,
    "defaultInvalidActionPolicy",
    ()=>defaultInvalidActionPolicy,
    "defaultTimingPolicy",
    ()=>defaultTimingPolicy,
    "isActionAvailable",
    ()=>isActionAvailable,
    "resetMatchForRematch",
    ()=>resetMatchForRematch,
    "resetPlayerStateForRematch",
    ()=>resetPlayerStateForRematch,
    "resolveActionPair",
    ()=>resolveActionPair,
    "resolveTurn",
    ()=>resolveTurn
]);
const defaultTimingPolicy = {
    beatStartMs: 2000,
    beatStepMs: 50,
    beatMinMs: 1000,
    graceWindowMs: 150
};
const defaultInvalidActionPolicy = "reject";
const ACTION_COST = {
    ki: 0,
    attack: 1,
    energy_blast: 2,
    block: 0,
    teleport: 1
};
const ACTION_GAIN = {
    ki: 1,
    attack: 0,
    energy_blast: 0,
    block: 0,
    teleport: 0
};
function computeBeatLengthMs(turnIndex, policy = defaultTimingPolicy) {
    const raw = policy.beatStartMs - policy.beatStepMs * turnIndex;
    return Math.max(policy.beatMinMs, raw);
}
function computeTurnTiming(turnIndex, startsAtMs, policy = defaultTimingPolicy) {
    const beatLengthMs = computeBeatLengthMs(turnIndex, policy);
    const lockAtMs = startsAtMs + beatLengthMs * 3;
    const resolveAtMs = startsAtMs + beatLengthMs * 4;
    return {
        beatLengthMs,
        startsAtMs,
        lockAtMs,
        resolveAtMs
    };
}
function isActionAvailable(state, action) {
    return state.energy >= ACTION_COST[action];
}
function applyEnergyChange(state, action) {
    const nextEnergy = Math.max(0, state.energy - ACTION_COST[action]) + ACTION_GAIN[action];
    return {
        ...state,
        energy: nextEnergy,
        lastAction: action
    };
}
function resolveActionPair(a, b) {
    if (a === b) {
        return {
            outcome: "draw"
        };
    }
    if (a === "ki" && b === "attack") return {
        outcome: "win",
        winner: "B"
    };
    if (a === "ki" && b === "energy_blast") return {
        outcome: "win",
        winner: "B"
    };
    if (a === "ki" && b === "block") return {
        outcome: "draw"
    };
    if (a === "ki" && b === "teleport") return {
        outcome: "draw"
    };
    if (a === "attack" && b === "ki") return {
        outcome: "win",
        winner: "A"
    };
    if (a === "attack" && b === "energy_blast") return {
        outcome: "win",
        winner: "B"
    };
    if (a === "attack" && b === "block") return {
        outcome: "draw"
    };
    if (a === "attack" && b === "teleport") return {
        outcome: "draw"
    };
    if (a === "energy_blast" && b === "ki") return {
        outcome: "win",
        winner: "A"
    };
    if (a === "energy_blast" && b === "attack") return {
        outcome: "win",
        winner: "A"
    };
    if (a === "energy_blast" && b === "block") return {
        outcome: "win",
        winner: "A"
    };
    if (a === "energy_blast" && b === "teleport") return {
        outcome: "draw"
    };
    if (a === "block" && b === "ki") return {
        outcome: "draw"
    };
    if (a === "block" && b === "attack") return {
        outcome: "draw"
    };
    if (a === "block" && b === "energy_blast") return {
        outcome: "win",
        winner: "B"
    };
    if (a === "block" && b === "teleport") return {
        outcome: "draw"
    };
    if (a === "teleport" && b === "ki") return {
        outcome: "draw"
    };
    if (a === "teleport" && b === "attack") return {
        outcome: "draw"
    };
    if (a === "teleport" && b === "energy_blast") return {
        outcome: "draw"
    };
    if (a === "teleport" && b === "block") return {
        outcome: "draw"
    };
    return {
        outcome: "draw"
    };
}
function normalizeAction(state, action, invalidActionPolicy) {
    if (!action) {
        return {
            action: "ki",
            timedOut: true
        };
    }
    if (isActionAvailable(state, action)) {
        return {
            action
        };
    }
    if (invalidActionPolicy === "coerce_to_ki") {
        return {
            action: "ki",
            invalid: action
        };
    }
    return {
        action,
        invalid: action
    };
}
function resolveTurn(input) {
    const a = normalizeAction(input.playerA.state, input.playerA.action, input.invalidActionPolicy);
    const b = normalizeAction(input.playerB.state, input.playerB.action, input.invalidActionPolicy);
    if (input.invalidActionPolicy === "reject" && (a.invalid || b.invalid)) {
        return {
            resolution: {
                status: "invalid_input",
                reason: "invalid_action",
                actions: {
                    [input.playerA.id]: a.action,
                    [input.playerB.id]: b.action
                },
                invalidActionsByPlayerId: {
                    ...a.invalid ? {
                        [input.playerA.id]: a.invalid
                    } : {},
                    ...b.invalid ? {
                        [input.playerB.id]: b.invalid
                    } : {}
                }
            },
            nextStates: {
                [input.playerA.id]: {
                    ...input.playerA.state
                },
                [input.playerB.id]: {
                    ...input.playerB.state
                }
            }
        };
    }
    const pair = resolveActionPair(a.action, b.action);
    const timedOutPlayerIds = [];
    if (a.timedOut) timedOutPlayerIds.push(input.playerA.id);
    if (b.timedOut) timedOutPlayerIds.push(input.playerB.id);
    const actionsById = {
        [input.playerA.id]: a.action,
        [input.playerB.id]: b.action
    };
    let resolution = {
        status: pair.outcome === "draw" ? "draw" : "win",
        reason: timedOutPlayerIds.length > 0 ? "timeout" : "rule",
        actions: actionsById
    };
    if (pair.outcome === "win") {
        const winnerId = pair.winner === "A" ? input.playerA.id : input.playerB.id;
        const loserId = pair.winner === "A" ? input.playerB.id : input.playerA.id;
        resolution = {
            ...resolution,
            winnerId,
            loserId
        };
    }
    if (timedOutPlayerIds.length > 0) {
        resolution.timedOutPlayerIds = timedOutPlayerIds;
    }
    if (a.invalid || b.invalid) {
        resolution.invalidActionsByPlayerId = {
            ...a.invalid ? {
                [input.playerA.id]: a.invalid
            } : {},
            ...b.invalid ? {
                [input.playerB.id]: b.invalid
            } : {}
        };
    }
    const nextStates = {
        [input.playerA.id]: applyEnergyChange(input.playerA.state, a.action),
        [input.playerB.id]: applyEnergyChange(input.playerB.state, b.action)
    };
    return {
        resolution,
        nextStates
    };
}
function applyClockOffset(localTimeMs, sync) {
    return localTimeMs + sync.offsetMs;
}
function resetPlayerStateForRematch(state) {
    return {
        ...state,
        energy: 0,
        roundWins: 0,
        lastAction: undefined
    };
}
function resetMatchForRematch(input) {
    const playerStates = {};
    for (const playerId of input.previousMatch.playerIds){
        const prev = input.previousMatch.playerStates[playerId];
        playerStates[playerId] = resetPlayerStateForRematch(prev ?? {
            playerId,
            energy: 0,
            roundWins: 0
        });
    }
    return {
        ...input.previousMatch,
        id: input.nextMatchId,
        status: "preparing",
        rounds: [],
        currentRoundIndex: 0,
        playerStates,
        createdAtMs: input.nowMs,
        updatedAtMs: input.nowMs
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/web/app/lib/rooms.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createMatch",
    ()=>createMatch,
    "createRoom",
    ()=>createRoom,
    "joinRoom",
    ()=>joinRoom,
    "quickMatch",
    ()=>quickMatch,
    "submitTurnAction",
    ()=>submitTurnAction,
    "subscribeMatch",
    ()=>subscribeMatch,
    "subscribeRoom",
    ()=>subscribeRoom,
    "subscribeSubmissions",
    ()=>subscribeSubmissions,
    "subscribeTurn",
    ()=>subscribeTurn
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/game-engine/src/index.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/app/lib/supabaseClient.ts [app-client] (ecmascript)");
"use client";
;
;
const CODE_LENGTH = 6;
const MAX_ATTEMPTS = 5;
const makeCode = ()=>{
    const max = 10 ** CODE_LENGTH;
    return String(Math.floor(Math.random() * max)).padStart(CODE_LENGTH, "0");
};
const toRoom = (row)=>({
        id: row.id,
        code: row.code,
        status: row.status,
        hostId: row.host_id,
        playerIds: row.player_ids ?? [],
        currentMatchId: row.current_match_id ?? undefined,
        createdAtMs: row.created_at_ms,
        updatedAtMs: row.updated_at_ms
    });
const toMatch = (row)=>({
        id: row.id,
        roomId: row.room_id,
        status: row.status,
        playerIds: row.player_ids ?? [],
        currentTurnId: row.current_turn_id ?? undefined,
        currentTurnIndex: row.current_turn_index ?? 0,
        playerStates: row.player_states ?? {},
        createdAtMs: row.created_at_ms,
        updatedAtMs: row.updated_at_ms
    });
const toTurn = (row)=>({
        id: row.id,
        index: row.index,
        status: row.status,
        beatLengthMs: row.beat_length_ms,
        startsAtMs: row.starts_at_ms,
        lockAtMs: row.lock_at_ms,
        resolveAtMs: row.resolve_at_ms,
        createdAtMs: row.created_at_ms,
        updatedAtMs: row.updated_at_ms,
        resolution: row.resolution ?? undefined
    });
async function createRoom(hostId) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    let attempt = 0;
    while(attempt < MAX_ATTEMPTS){
        const code = makeCode();
        const nowMs = Date.now();
        const { data, error } = await supabase.from("rooms").insert({
            id: code,
            code,
            status: "waiting",
            host_id: hostId,
            player_ids: [
                hostId
            ],
            created_at_ms: nowMs,
            updated_at_ms: nowMs
        }).select("*").single();
        if (!error && data) {
            return toRoom(data);
        }
        attempt += 1;
    }
    throw new Error("방 코드 생성에 실패했습니다. 다시 시도해주세요.");
}
async function quickMatch(playerId) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const { data } = await supabase.from("rooms").select("*").eq("status", "waiting").limit(1);
    if (data && data.length > 0) {
        const room = toRoom(data[0]);
        if (room.playerIds.length < 2) {
            return joinRoom(room.code, playerId);
        }
    }
    return createRoom(playerId);
}
async function joinRoom(code, playerId) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const { data, error } = await supabase.rpc("join_room", {
        room_code: code,
        player_id: playerId
    }).single();
    if (error || !data) {
        throw new Error(error?.message ?? "방 참여 실패");
    }
    return toRoom(data);
}
function subscribeRoom(code, onChange) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        onChange(null);
        return ()=>undefined;
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const channel = supabase.channel(`room-${code}`).on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "rooms",
        filter: `code=eq.${code}`
    }, (payload)=>{
        onChange(payload.new ? toRoom(payload.new) : null);
    }).subscribe();
    return ()=>{
        supabase.removeChannel(channel);
    };
}
async function createMatch(roomCode, playerIds) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const matchId = `match-${Date.now()}`;
    const nowMs = Date.now();
    const timing = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["computeTurnTiming"])(0, nowMs, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["defaultTimingPolicy"]);
    const turnId = "turn-0";
    const matchPayload = {
        id: matchId,
        room_id: roomCode,
        status: "turn_input_open",
        player_ids: playerIds,
        current_turn_id: turnId,
        current_turn_index: 0,
        player_states: Object.fromEntries(playerIds.map((playerId)=>[
                playerId,
                {
                    playerId,
                    energy: 0,
                    roundWins: 0
                }
            ])),
        created_at_ms: nowMs,
        updated_at_ms: nowMs
    };
    const turnPayload = {
        id: turnId,
        room_id: roomCode,
        match_id: matchId,
        index: 0,
        status: "input_open",
        beat_length_ms: timing.beatLengthMs,
        starts_at_ms: timing.startsAtMs,
        lock_at_ms: timing.lockAtMs,
        resolve_at_ms: timing.resolveAtMs,
        created_at_ms: nowMs,
        updated_at_ms: nowMs
    };
    const { data: matchRow, error: matchError } = await supabase.from("matches").insert(matchPayload).select("*").single();
    if (matchError || !matchRow) {
        throw new Error(matchError?.message ?? "매치 생성 실패");
    }
    const { data: turnRow, error: turnError } = await supabase.from("turns").insert(turnPayload).select("*").single();
    if (turnError || !turnRow) {
        throw new Error(turnError?.message ?? "턴 생성 실패");
    }
    await supabase.from("rooms").update({
        status: "in_match",
        current_match_id: matchId,
        updated_at_ms: nowMs
    }).eq("code", roomCode);
    return {
        match: toMatch(matchRow),
        turn: toTurn(turnRow)
    };
}
function subscribeMatch(roomCode, matchId, onChange) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        onChange(null);
        return ()=>undefined;
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const channel = supabase.channel(`match-${matchId}`).on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "matches",
        filter: `id=eq.${matchId}`
    }, (payload)=>{
        onChange(payload.new ? toMatch(payload.new) : null);
    }).subscribe();
    return ()=>{
        supabase.removeChannel(channel);
    };
}
function subscribeTurn(roomCode, matchId, turnId, onChange) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        onChange(null);
        return ()=>undefined;
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const channel = supabase.channel(`turn-${turnId}`).on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "turns",
        filter: `id=eq.${turnId}`
    }, (payload)=>{
        onChange(payload.new ? toTurn(payload.new) : null);
    }).subscribe();
    return ()=>{
        supabase.removeChannel(channel);
    };
}
function subscribeSubmissions(roomCode, matchId, turnId, onChange) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        onChange([]);
        return ()=>undefined;
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const channel = supabase.channel(`submissions-${turnId}`).on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "submissions",
        filter: `turn_id=eq.${turnId}`
    }, async ()=>{
        const { data } = await supabase.from("submissions").select("*").eq("turn_id", turnId);
        onChange(data ?? []);
    }).subscribe();
    return ()=>{
        supabase.removeChannel(channel);
    };
}
async function submitTurnAction(roomCode, matchId, turnId, submission) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSupabaseConfigured"]) {
        throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
    }
    const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$supabaseClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSupabaseClient"])();
    const { error } = await supabase.from("submissions").upsert({
        room_id: roomCode,
        match_id: matchId,
        turn_id: turnId,
        player_id: submission.playerId,
        action: submission.action,
        submitted_at_ms: submission.submittedAtMs,
        client_time_ms: submission.clientTimeMs ?? null
    }, {
        onConflict: "room_id,match_id,turn_id,player_id"
    });
    if (error) {
        throw new Error(error.message);
    }
    const { error: invokeError } = await supabase.functions.invoke("resolve-turn", {
        body: {
            roomId: roomCode,
            matchId,
            turnId
        }
    });
    if (invokeError) {
        throw new Error(invokeError.message);
    }
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/web/app/room/create/page.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>RoomCreatePage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$rooms$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/app/lib/rooms.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$store$2f$useGameStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/app/store/useGameStore.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$providers$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/app/providers.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
function RoomCreatePage() {
    _s();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const { isLoggedIn, profile } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$store$2f$useGameStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useGameStore"])();
    const [isCreating, setIsCreating] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const handleCreate = async ()=>{
        if (!profile) {
            setError("로그인이 필요합니다.");
            return;
        }
        setIsCreating(true);
        setError(null);
        try {
            const room = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$lib$2f$rooms$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createRoom"])(profile.uid);
            router.push(`/room/${room.code}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "방 생성 실패");
        } finally{
            setIsCreating(false);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "page-shell px-6 py-10 md:px-12",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "flex items-center justify-between",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs uppercase tracking-[0.4em] text-[var(--muted)]",
                                children: "Room"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/room/create/page.tsx",
                                lineNumber: 36,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                className: "display-font text-3xl",
                                children: "방 코드 만들기"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/room/create/page.tsx",
                                lineNumber: 39,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/app/room/create/page.tsx",
                        lineNumber: 35,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "button-ghost rounded-full px-4 py-2 text-sm",
                        onClick: ()=>router.push("/"),
                        children: "로비"
                    }, void 0, false, {
                        fileName: "[project]/apps/web/app/room/create/page.tsx",
                        lineNumber: 41,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/app/room/create/page.tsx",
                lineNumber: 34,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "mt-10 max-w-xl",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "glow-card p-6",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "text-sm text-[var(--muted)]",
                            children: "6자리 방 코드를 생성하고 대기합니다."
                        }, void 0, false, {
                            fileName: "[project]/apps/web/app/room/create/page.tsx",
                            lineNumber: 51,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mt-6 flex items-center gap-3",
                            children: isLoggedIn ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "button-primary rounded-full px-6 py-3 text-sm",
                                onClick: handleCreate,
                                disabled: isCreating,
                                children: isCreating ? "생성 중..." : "방 코드 생성"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/room/create/page.tsx",
                                lineNumber: 56,
                                columnNumber: 15
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "button-primary rounded-full px-6 py-3 text-sm",
                                onClick: ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$providers$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["signInWithGoogle"])(),
                                children: "구글 로그인"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/room/create/page.tsx",
                                lineNumber: 64,
                                columnNumber: 15
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/apps/web/app/room/create/page.tsx",
                            lineNumber: 54,
                            columnNumber: 11
                        }, this),
                        error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "mt-4 text-sm text-[var(--ember)]",
                            children: error
                        }, void 0, false, {
                            fileName: "[project]/apps/web/app/room/create/page.tsx",
                            lineNumber: 73,
                            columnNumber: 13
                        }, this) : null
                    ]
                }, void 0, true, {
                    fileName: "[project]/apps/web/app/room/create/page.tsx",
                    lineNumber: 50,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/apps/web/app/room/create/page.tsx",
                lineNumber: 49,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/app/room/create/page.tsx",
        lineNumber: 33,
        columnNumber: 5
    }, this);
}
_s(RoomCreatePage, "PvMrBbYQ43DFOQmCrUFOjFzpXHk=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"],
        __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$store$2f$useGameStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useGameStore"]
    ];
});
_c = RoomCreatePage;
var _c;
__turbopack_context__.k.register(_c, "RoomCreatePage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/node_modules/next/navigation.js [app-client] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = __turbopack_context__.r("[project]/node_modules/next/dist/client/components/navigation.js [app-client] (ecmascript)");
}),
]);

//# sourceMappingURL=_4a07e385._.js.map