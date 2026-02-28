# 멀티플레이 스모크 테스트 (MVP)

## 목적
- Supabase 실시간 동기화와 서버 판정 경로가 최소 동작하는지 확인한다.
- 실패 시 어느 계층(UI/DB/RLS/Edge Function)에서 막히는지 빠르게 분리한다.

## 사전 조건
- `apps/web/.env.local` 설정 완료
- Supabase SQL Editor에서 `supabase/schema.sql` 실행 완료
- Supabase Edge Function 배포 완료
  - `resolve-turn`
  - `sweep-timeouts` (선택)
- 테스트 계정 2개 준비 (브라우저 A/B 또는 일반/시크릿 창)

## 테스트 시나리오

### 1) 로그인/프로필
1. 브라우저 A/B에서 각각 구글 로그인
2. 홈 우측 상단에 프로필 이미지 표시 확인
3. Supabase `profiles` 테이블에서 두 계정 row 확인

기대 결과:
- 각 계정 `id`, `nickname`, `avatar_url`, `last_seen_at` 저장

### 2) 방 생성/입장
1. A: `방 코드 만들기`
2. 생성된 6자리 코드 확인
3. B: `방 참여`에서 같은 코드 입력

기대 결과:
- `rooms.status`가 `waiting -> ready -> in_match` 흐름으로 변경
- 두 플레이어가 같은 `room.code`에 연결

### 3) 매치/턴 시작
1. A/B 모두 매치 화면 진입
2. 동일 `match_id`, `turn_id` 표시 확인
3. 입력 버튼 상태(에너지 기반 비활성) 확인

기대 결과:
- `matches.current_turn_id` 존재
- `turns.status`가 `input_open`에서 시작

### 4) 턴 제출/판정
1. A/B 각각 한 번씩 행동 제출
2. 판정 텍스트/에너지/승수 반영 확인
3. 연속 2~3턴 반복
4. (지연 테스트) 한 플레이어는 Beat3 종료 직후 약 100ms 이내 제출
5. (지연 테스트) 한 플레이어는 Beat3 종료 후 200ms 이상 뒤 제출

기대 결과:
- `submissions`에 플레이어별 1건 upsert
- `turns.resolution` 채워짐
- `matches.player_states`와 승수 업데이트
- 100ms 이내 제출은 정상 반영(그레이스 윈도우)
- 200ms 이후 제출은 해당 턴에서 timeout(`ki`) 처리

### 5) 종료/리매치
1. 한 플레이어 3승까지 진행
2. 결과 화면에서 리매치 시도

기대 결과:
- `match_result` 상태 반영
- 리매치 시 상태 초기화 후 새 매치 시작

## 장애 분류 가이드
- 로그인 직후 실패: Provider/Redirect URL 설정 문제 가능성 높음
- 방 생성 실패: `rooms` insert RLS 또는 env 문제
- 입장 실패: `join_room` RPC/room full/코드 불일치
- 턴 제출 실패: `submissions` RLS 또는 `resolve-turn` 함수 오류
- 판정 미반영: Edge Function 배포/권한/함수 env 점검

## 확인용 SQL
```sql
select code, status, player_ids, current_match_id, updated_at_ms
from public.rooms
order by updated_at_ms desc
limit 10;

select id, room_id, status, current_turn_id, current_turn_index, updated_at_ms
from public.matches
order by updated_at_ms desc
limit 10;

select id, match_id, status, lock_at_ms, resolve_at_ms, resolution, updated_at_ms
from public.turns
order by updated_at_ms desc
limit 20;

select room_id, match_id, turn_id, player_id, action, submitted_at_ms
from public.submissions
order by submitted_at_ms desc
limit 20;
```
