# 실시간 상태 전이 / 이벤트 문서 (구현 기준, Supabase)

본 문서는 현재 코드 기준으로 Room/Match/Turn 전이와 실시간 관측 포인트를 정리한다.
참조 구현:
- `apps/web/app/lib/rooms.ts`
- `supabase/functions/resolve-turn/index.ts`
- `supabase/functions/sweep-timeouts/index.ts`
- `supabase/functions/match-control/index.ts`
- `supabase/functions/sweep-disconnects/index.ts`

## 상태 enum
### RoomStatus
- `idle`
- `waiting`
- `ready`
- `in_match`
- `finished`
- `closed`

### MatchStatus
- `preparing`
- `turn_input_open`
- `turn_locked`
- `resolving`
- `round_result`
- `match_result`
- `rematch_waiting`

### TurnStatus
- `input_open`
- `locked`
- `resolving`
- `resolved`

## 실제 사용 상태 (MVP 현재)
현재 코드에서 실제로 DB에 기록되는 상태는 아래와 같다.
- Room: `waiting`, `ready`, `in_match`, `finished`
- Match: `turn_input_open`, `round_result`, `match_result`
- Turn: `input_open`, `resolved`

`idle`, `closed`, `preparing`, `turn_locked`, `resolving`, `rematch_waiting`, `locked`는 타입에는 있으나 현재 흐름에서 미사용이다.

## Room 전이
1. `room_created`:
- 트리거: `createRoom(hostId)`
- DB: `rooms` insert
- 상태: `waiting`

2. `room_joined`:
- 트리거: `joinRoom(code, playerId)` (RPC `join_room`)
- DB: `rooms.player_ids` append
- 상태: 인원 2명 도달 시 `ready`

3. `match_started`:
- 트리거: `createMatch(roomCode, playerIds)`
- DB:
- `matches` insert (`turn_input_open`)
- `turns` insert (`input_open`)
- `rooms.current_match_id` set
- 상태: `rooms.status = in_match`

## Match/Turn 전이
1. `turn_open`:
- 조건: 매치 생성 또는 이전 턴 정산 완료
- DB:
- `matches.status = turn_input_open`
- `turns.status = input_open`

2. `submission_upsert`:
- 트리거: `submitTurnAction(...)`
- DB: `submissions` upsert (`room_id, match_id, turn_id, player_id` unique)

3. `turn_resolve_attempt`:
- 트리거: `resolve-turn` Edge Function 직접 호출 또는 `sweep-timeouts` 크론
- 분기:
- 제출 2개 미만 + `now < lock_at_ms + TURN_GRACE_WINDOW_MS(기본 150ms)`: 대기
- 그 외: 판정 진행

4. `turn_resolved`:
- DB: `turns.status = resolved`, `turns.resolution` 저장
- 판정 결과:
- `draw`/`invalid_input`: 다음 턴으로 진행
- `win`: 승자 `roundWins + 1`

5. `next_turn_or_match_result`:
- 분기 A: 승자의 `roundWins >= 3`
- `matches.status = match_result`
- `rooms.status = finished`
- `rooms.rematch = { status: idle, acceptedBy: [] }`
- `profiles.stats_wins/stats_losses` 업데이트
- 분기 B: 그 외
- `matches.status = turn_input_open` (중간에 `round_result` 계산 후 다음 턴 생성)
- 라운드 승부가 난 경우 양 플레이어 에너지 0으로 리셋
- `turns`에 다음 턴 row insert

## 매치 제어 이벤트 (Milestone 8)
1. `match_forfeit`:
- 트리거: `match-control` with `{ action: forfeit }`
- 결과:
- `matches.status = match_result`
- 포기한 플레이어 패배, 상대 승리 처리
- `rooms.status = finished`
- 승/패 통계 반영

2. `rematch_requested`:
- 트리거: `match-control` with `{ action: request_rematch }`
- 조건: `matches.status = match_result`
- 결과:
- 1명 수락 시 `rooms.rematch.status = pending`
- 2명 수락 시 새 `matches/turns` 생성 후 `rooms.current_match_id` 교체, `rooms.status = in_match`
- 동시 요청은 DB RPC `request_rematch(...)` 트랜잭션으로 원자 처리

## 연결 상태(중도이탈) 이벤트
1. `presence_heartbeat`:
- 트리거: 현재 프론트에서는 비활성화
- DB: `room_presence(room_id, match_id, player_id, last_seen_at_ms)` (향후 정책 확정 시 사용)

2. `disconnect_monitor`:
- 트리거: `sweep-disconnects` 크론
- 정책: 기본 15초(`DISCONNECT_TIMEOUT_MS`) 미수신 감지만 수행
- 결과: 게임 상태/승패 변경 없음 (monitor-only)
- TODO: 양쪽 동시 끊김 처리 규칙 확정 필요

## 판정 입력 정책
- `turn.lock_at_ms` 전까지 미제출이면 서버에서 `ki`로 보정(`timeout`)
- `turn.lock_at_ms + 150ms` 그레이스 윈도우 내 도착 입력은 유효
- 그레이스 윈도우 이후에는 미제출 플레이어를 `ki(timeout)`으로 처리
- 에너지 부족 액션 제출 시 `invalid_input` 처리
- 동일 턴 재제출은 upsert로 마지막 값 반영

## Realtime 관측 채널
- Room 화면: `rooms` (`code=eq.<roomCode>`)
- Match 화면: `matches` (`id=eq.<matchId>`)
- Turn 화면: `turns` (`id=eq.<turnId>`)
- Submission 화면: `submissions` (`turn_id=eq.<turnId>`)

## 디버그 패널 필드 매핑
### `/room/create`
- `isLoggedIn`
- `profileUid`
- `isCreating`
- `error`

### `/room/join`
- `isLoggedIn`
- `profileUid`
- `code`
- `isJoining`
- `error`

### `/room/[code]/match/[matchId]`
- `code`, `matchId`, `profileUid`
- `matchStatus`, `currentTurnId`, `turnStatus`
- `selected`, `submissionsCount`, `submissions`
- `resolution`, `error`

## TODO (미구현)
- `turn_locked`/`resolving` 세분 상태를 DB에 반영
