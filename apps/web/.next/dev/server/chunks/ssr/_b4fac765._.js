module.exports = [
"[project]/packages/game-engine/src/index.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/apps/web/app/battle/page.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BattlePage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$store$2f$useGameStore$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/app/store/useGameStore.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/game-engine/src/index.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
const actionLeft = [
    {
        label: "기",
        key: "D"
    },
    {
        label: "공격",
        key: "F"
    },
    {
        label: "에네르기파",
        key: "Space"
    }
];
const actionRight = [
    {
        label: "막기",
        key: "J"
    },
    {
        label: "순간이동",
        key: "K"
    }
];
const LOCK_AFTER_BEATS = 3;
const TICK_MS = 80;
const INPUT_DEBOUNCE_MS = 120;
const PLAYER_ID = "player";
const ENEMY_ID = "cpu";
const KEY_ACTION_MAP = {
    d: "기",
    f: "공격",
    " ": "에네르기파",
    j: "막기",
    k: "순간이동"
};
const LABEL_TO_ACTION = {
    기: "ki",
    공격: "attack",
    에네르기파: "energy_blast",
    막기: "block",
    순간이동: "teleport"
};
const ACTION_TO_LABEL = {
    ki: "기",
    attack: "공격",
    energy_blast: "에네르기파",
    block: "막기",
    teleport: "순간이동"
};
const formatTimeLeft = (ms)=>{
    const clamped = Math.max(0, ms);
    const seconds = Math.floor(clamped / 1000);
    const tenths = Math.floor(clamped % 1000 / 100);
    return `${String(seconds).padStart(2, "0")}:${tenths}.0`;
};
const pickCpuAction = (cpuEnergy, playerEnergy)=>{
    let pool = [
        "ki"
    ];
    if (cpuEnergy >= 2 && playerEnergy >= 2) {
        pool = [
            "ki",
            "block",
            "attack",
            "energy_blast",
            "teleport"
        ];
    } else if (cpuEnergy >= 2 && playerEnergy >= 1) {
        pool = [
            "ki",
            "block",
            "attack",
            "energy_blast"
        ];
    } else if (cpuEnergy >= 2 && playerEnergy === 0) {
        pool = [
            "ki",
            "attack"
        ];
    } else if (cpuEnergy >= 1 && playerEnergy >= 1) {
        pool = [
            "ki",
            "block",
            "attack"
        ];
    } else if (cpuEnergy >= 1 && playerEnergy === 0) {
        pool = [
            "ki",
            "attack"
        ];
    } else if (cpuEnergy === 0 && playerEnergy >= 1) {
        pool = [
            "ki",
            "block"
        ];
    }
    return pool[Math.floor(Math.random() * pool.length)];
};
const getResolutionText = (playerAction, enemyAction, outcome, winnerId)=>{
    if (outcome === "win") {
        return winnerId === PLAYER_ID ? {
            title: "히트",
            subtitle: "공격 성공"
        } : {
            title: "피격",
            subtitle: "상대 공격 성공"
        };
    }
    if (playerAction === enemyAction) {
        return {
            title: "무효",
            subtitle: "동일 행동"
        };
    }
    if (playerAction === "block" || enemyAction === "block") {
        return {
            title: "가드",
            subtitle: "공격 방어"
        };
    }
    if (playerAction === "teleport" || enemyAction === "teleport") {
        return {
            title: "회피",
            subtitle: "순간이동 회피"
        };
    }
    return {
        title: "무효",
        subtitle: "판정 없음"
    };
};
function BattlePage() {
    const { player, enemy, match, beat, setPlayer, setEnemy, setBeat, setMatch } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$app$2f$store$2f$useGameStore$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useGameStore"])();
    const roundScore = (wins)=>"●".repeat(wins).padEnd(3, "○");
    const [selectedAction, setSelectedAction] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [isLocked, setIsLocked] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const startAtRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(Date.now());
    const lastInputAtRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(0);
    const selectedActionRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const isLockedRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(false);
    const hasResolvedRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(false);
    const turnIndexRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(0);
    const beatLengthRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["computeBeatLengthMs"])(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["defaultTimingPolicy"]));
    const playerRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(player);
    const enemyRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(enemy);
    const matchRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(match);
    const matchOverRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(false);
    const isDisabled = (label, energy)=>{
        if (label === "에네르기파") return energy < 2;
        if (label === "공격" || label === "순간이동") return energy < 1;
        return false;
    };
    const handleAction = (label)=>{
        if (isLockedRef.current) return;
        if (isDisabled(label, playerRef.current.energy)) return;
        const now = Date.now();
        if (now - lastInputAtRef.current < INPUT_DEBOUNCE_MS) {
            return;
        }
        lastInputAtRef.current = now;
        if (!selectedActionRef.current) {
            selectedActionRef.current = label;
            setSelectedAction(label);
            setIsLocked(true);
            isLockedRef.current = true;
        }
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        playerRef.current = player;
    }, [
        player
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        enemyRef.current = enemy;
    }, [
        enemy
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        matchRef.current = match;
    }, [
        match
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const interval = window.setInterval(()=>{
            if (matchOverRef.current) {
                return;
            }
            const now = Date.now();
            const beatLength = beatLengthRef.current;
            const elapsed = now - startAtRef.current;
            const lockAtMs = beatLength * LOCK_AFTER_BEATS;
            const resolveAtMs = beatLength * 4;
            const remainingToLock = Math.max(0, lockAtMs - elapsed);
            const remainingToResolve = Math.max(0, resolveAtMs - elapsed);
            const nextProgress = Math.max(0, Math.min(1, remainingToLock / lockAtMs));
            const beatIndex = Math.min(4, Math.max(1, Math.floor(elapsed / beatLength) + 1));
            const phaseLabel = `Beat ${beatIndex}`;
            setBeat({
                phaseLabel,
                timeLeft: formatTimeLeft(isLockedRef.current ? remainingToResolve : remainingToLock),
                progress: nextProgress,
                statusLabel: isLockedRef.current ? "판정 중" : "입력 가능"
            });
            if (!isLockedRef.current && remainingToLock === 0) {
                isLockedRef.current = true;
                setIsLocked(true);
                if (!selectedActionRef.current) {
                    selectedActionRef.current = "기";
                    setSelectedAction("기");
                }
            }
            if (isLockedRef.current && !hasResolvedRef.current && remainingToLock === 0) {
                hasResolvedRef.current = true;
                const playerActionLabel = selectedActionRef.current ?? "기";
                const playerAction = LABEL_TO_ACTION[playerActionLabel];
                const cpuAction = pickCpuAction(enemyRef.current.energy, playerRef.current.energy);
                const playerState = {
                    playerId: PLAYER_ID,
                    energy: playerRef.current.energy,
                    roundWins: matchRef.current.playerRoundWins,
                    lastAction: playerAction
                };
                const enemyState = {
                    playerId: ENEMY_ID,
                    energy: enemyRef.current.energy,
                    roundWins: matchRef.current.enemyRoundWins,
                    lastAction: cpuAction
                };
                const { resolution, nextStates } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["resolveTurn"])({
                    playerA: {
                        id: PLAYER_ID,
                        state: playerState,
                        action: playerAction
                    },
                    playerB: {
                        id: ENEMY_ID,
                        state: enemyState,
                        action: cpuAction
                    },
                    invalidActionPolicy: "reject"
                });
                const outcome = resolution.status === "win" ? "win" : "draw";
                const { title, subtitle } = getResolutionText(playerAction, cpuAction, outcome, resolution.winnerId);
                let nextPlayerWins = matchRef.current.playerRoundWins;
                let nextEnemyWins = matchRef.current.enemyRoundWins;
                if (resolution.status === "win") {
                    if (resolution.winnerId === PLAYER_ID) {
                        nextPlayerWins += 1;
                    } else {
                        nextEnemyWins += 1;
                    }
                }
                const roundWon = resolution.status === "win";
                const nextPlayerEnergy = roundWon ? 0 : nextStates[PLAYER_ID].energy;
                const nextEnemyEnergy = roundWon ? 0 : nextStates[ENEMY_ID].energy;
                setPlayer({
                    energy: nextPlayerEnergy,
                    lastAction: ACTION_TO_LABEL[playerAction]
                });
                setEnemy({
                    energy: nextEnemyEnergy,
                    lastAction: ACTION_TO_LABEL[cpuAction]
                });
                setMatch({
                    playerRoundWins: nextPlayerWins,
                    enemyRoundWins: nextEnemyWins
                });
                setBeat({
                    resultTitle: title,
                    resultSubtitle: subtitle
                });
                if (nextPlayerWins >= 3 || nextEnemyWins >= 3) {
                    matchOverRef.current = true;
                    setMatch({
                        resultLabel: nextPlayerWins >= 3 ? "승리" : "패배"
                    });
                }
            }
            if (remainingToResolve === 0) {
                if (matchOverRef.current) {
                    return;
                }
                turnIndexRef.current += 1;
                beatLengthRef.current = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["computeBeatLengthMs"])(turnIndexRef.current, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$game$2d$engine$2f$src$2f$index$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["defaultTimingPolicy"]);
                startAtRef.current = Date.now();
                isLockedRef.current = false;
                hasResolvedRef.current = false;
                selectedActionRef.current = null;
                setSelectedAction(null);
                setIsLocked(false);
                setBeat({
                    resultTitle: "판정 대기",
                    resultSubtitle: "히트 / 가드 / 회피"
                });
            }
        }, TICK_MS);
        return ()=>window.clearInterval(interval);
    }, [
        setBeat,
        setEnemy,
        setMatch,
        setPlayer
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const onKeyDown = (event)=>{
            const key = event.key.toLowerCase();
            const action = KEY_ACTION_MAP[key];
            if (!action) return;
            event.preventDefault();
            handleAction(action);
        };
        window.addEventListener("keydown", onKeyDown);
        return ()=>window.removeEventListener("keydown", onKeyDown);
    }, []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "page-shell px-6 py-8 md:px-12",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "flex items-center justify-between",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs uppercase tracking-[0.4em] text-[var(--muted)]",
                                children: "Match"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 333,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                className: "display-font text-3xl",
                                children: "배틀"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 336,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 332,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "text-right",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs text-[var(--muted)]",
                                children: "Round Score"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 339,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "display-font text-2xl",
                                children: [
                                    roundScore(match.playerRoundWins),
                                    " / ",
                                    roundScore(match.enemyRoundWins)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 340,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 338,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/app/battle/page.tsx",
                lineNumber: 331,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 flex gap-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                        href: "/",
                        className: "button-ghost rounded-full px-4 py-2 text-sm",
                        children: "로비"
                    }, void 0, false, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 347,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                        href: "/result",
                        className: "button-primary rounded-full px-4 py-2 text-sm",
                        children: "결과 화면"
                    }, void 0, false, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 350,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/app/battle/page.tsx",
                lineNumber: 346,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr_1fr]",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "glow-card p-5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-sm text-[var(--muted)]",
                                children: "Player"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 360,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "display-font text-2xl",
                                children: player.nickname
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 361,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-2 flex items-center gap-3 text-xs text-[var(--muted)]",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: [
                                            "에너지 ",
                                            player.energy
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 363,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "rounded-full border border-[var(--stroke)] px-2 py-1 opacity-60",
                                        children: player.lastAction
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 364,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 362,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 rounded-2xl border border-[var(--stroke)] p-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-xs text-[var(--muted)]",
                                        children: "에너지"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 369,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "display-font text-3xl",
                                        children: player.energy
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 370,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 368,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 rounded-2xl border border-[var(--stroke)] p-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-xs text-[var(--muted)]",
                                        children: "최근 행동"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 373,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-lg font-semibold",
                                        children: player.lastAction
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 374,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 372,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 359,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "glow-card p-6 flex flex-col items-center justify-between text-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "w-full",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "flex items-center justify-between text-xs text-[var(--muted)]",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: beat.statusLabel
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                                lineNumber: 381,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: beat.timeLeft
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                                lineNumber: 382,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 380,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mt-3 h-2 w-full rounded-full bg-[var(--panel-strong)]",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "h-2 rounded-full bg-[var(--sun)]",
                                            style: {
                                                width: `${Math.round(beat.progress * 100)}%`
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/app/battle/page.tsx",
                                            lineNumber: 385,
                                            columnNumber: 15
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 384,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 379,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-8 flex flex-col items-center",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "h-40 w-40 rounded-full bg-[radial-gradient(circle_at_top,_#ffb44d,_#ff6b3d_60%,_#20161a_100%)] shadow-2xl"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 393,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "mt-4 text-sm text-[var(--muted)]",
                                        children: "적 캐릭터"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 394,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 392,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-6",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "display-font text-3xl",
                                        children: beat.resultTitle
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 398,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-sm text-[var(--muted)]",
                                        children: beat.resultSubtitle
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 399,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 397,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 378,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "glow-card p-5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-sm text-[var(--muted)]",
                                children: "Enemy"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 404,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "display-font text-2xl",
                                children: enemy.nickname
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 405,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-2 flex items-center gap-3 text-xs text-[var(--muted)]",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: [
                                            "에너지 ",
                                            enemy.energy
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 407,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "rounded-full border border-[var(--stroke)] px-2 py-1 opacity-60",
                                        children: enemy.lastAction
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 408,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 406,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 rounded-2xl border border-[var(--stroke)] p-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-xs text-[var(--muted)]",
                                        children: "에너지"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 413,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "display-font text-3xl",
                                        children: enemy.energy
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 414,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 412,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 rounded-2xl border border-[var(--stroke)] p-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-xs text-[var(--muted)]",
                                        children: "최근 행동"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 417,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-lg font-semibold",
                                        children: enemy.lastAction
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 418,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 416,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 403,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/app/battle/page.tsx",
                lineNumber: 358,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "glow-card p-5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs uppercase tracking-[0.4em] text-[var(--muted)]",
                                children: "Action Bar"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 425,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-3 flex items-center justify-between text-xs text-[var(--muted)]",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: [
                                            "입력: ",
                                            selectedAction ? selectedAction : "미선택"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 429,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: isLocked ? "입력 고정" : "입력 가능"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 430,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 428,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 grid gap-3 md:grid-cols-3",
                                children: actionLeft.map((action)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: `rounded-2xl px-4 py-4 text-left ${isDisabled(action.label, player.energy) || isLocked ? "button-disabled button-ghost" : "button-primary"}`,
                                        disabled: isDisabled(action.label, player.energy) || isLocked,
                                        onClick: ()=>handleAction(action.label),
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-lg font-semibold",
                                                children: action.label
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                                lineNumber: 444,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-xs text-[#1d1f2c]",
                                                children: action.key
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                                lineNumber: 445,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, action.label, true, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 434,
                                        columnNumber: 15
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 432,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 424,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "glow-card p-5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs uppercase tracking-[0.4em] text-[var(--muted)]",
                                children: "Defense"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 452,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 grid gap-3 md:grid-cols-2",
                                children: actionRight.map((action)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: `rounded-2xl px-4 py-4 text-left ${isDisabled(action.label, player.energy) || isLocked ? "button-disabled button-ghost" : "button-ghost"}`,
                                        disabled: isDisabled(action.label, player.energy) || isLocked,
                                        onClick: ()=>handleAction(action.label),
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-lg font-semibold",
                                                children: action.label
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                                lineNumber: 467,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-xs text-[var(--muted)]",
                                                children: action.key
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                                lineNumber: 468,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, action.label, true, {
                                        fileName: "[project]/apps/web/app/battle/page.tsx",
                                        lineNumber: 457,
                                        columnNumber: 15
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/apps/web/app/battle/page.tsx",
                                lineNumber: 455,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/app/battle/page.tsx",
                        lineNumber: 451,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/app/battle/page.tsx",
                lineNumber: 423,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/app/battle/page.tsx",
        lineNumber: 330,
        columnNumber: 5
    }, this);
}
}),
];

//# sourceMappingURL=_b4fac765._.js.map