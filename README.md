# 드래곤볼 쎄쎄쎄 웹게임 (MVP)

## 구조
- `apps/web`: Next.js 프론트엔드
- `packages/shared-types`: 공용 타입
- `packages/game-engine`: 순수 TS 게임 엔진
- `supabase/functions`: Supabase Edge Functions
- `docs`: 문서

## 개발 서버 실행
```bash
cd apps/web
npm run dev
```

## Supabase 클라이언트 설정
`apps/web/.env.local.example`를 참고해 `apps/web/.env.local`에 Supabase 환경변수를 설정하세요.

필수 값:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` (로컬: `http://localhost:3000`)

## Google 로그인 Provider 설정
Supabase Dashboard에서 아래를 확인하세요.

1. `Authentication > Providers > Google` 활성화
2. Google Cloud Console OAuth 클라이언트 생성 (Web application)
3. Google OAuth Authorized redirect URI에 Supabase 콜백 추가
   - `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
4. Supabase Google Provider에 Client ID / Client Secret 입력
5. `Authentication > URL Configuration`의 Site URL 설정
   - 로컬 개발: `http://localhost:3000`
6. Additional Redirect URLs에 콜백 페이지 추가
   - `http://localhost:3000/auth/callback`
   - 배포 URL 사용 시: `https://<YOUR_DOMAIN>/auth/callback`

## Supabase 스키마
- SQL 스키마: `supabase/schema.sql`
- Supabase SQL Editor에서 실행하여 테이블/정책/RPC를 생성합니다.
- 기존 프로젝트에 이미 스키마가 있다면 `rooms.rematch` 컬럼이 추가되었는지 확인하세요.
- `room_presence` 테이블과 `request_rematch(...)` RPC가 생성되었는지도 확인하세요.

## Supabase Edge Functions (Milestone 7)
- 함수: `supabase/functions/resolve-turn`, `supabase/functions/sweep-timeouts`, `supabase/functions/match-control`, `supabase/functions/sweep-disconnects`
- 환경 변수(Functions):
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `SUPABASE_CRON_SECRET` (sweep 호출용)
  - `TURN_GRACE_WINDOW_MS` (기본 150)
  - `DISCONNECT_TIMEOUT_MS` (기본 15000, 현재 monitor-only)
- 배포 예시:
  - `supabase functions deploy resolve-turn`
  - `supabase functions deploy sweep-timeouts`
  - `supabase functions deploy match-control`
  - `supabase functions deploy sweep-disconnects`
- 크론 설정:
  - Supabase Dashboard에서 `sweep-timeouts`를 1분 주기로 스케줄 등록
  - Supabase Dashboard에서 `sweep-disconnects`를 1분 주기로 스케줄 등록 (현재는 상태 변경 없이 모니터링만 수행)

## 프론트 배포 (Vercel)
1. Vercel에서 레포를 Import
2. Root Directory를 `apps/web`로 지정
3. Environment Variables 설정
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` = 배포 도메인 (`https://<your-app>.vercel.app`)
4. 배포 후 Supabase `Authentication > URL Configuration` 업데이트
   - Site URL: `https://<your-app>.vercel.app`
   - Additional Redirect URLs:
     - `https://<your-app>.vercel.app/auth/callback`
     - `http://localhost:3000/auth/callback` (로컬 유지 시)

## 문서
- 룰 명세: `docs/rule-spec.md`
- 멀티플레이 점검: `docs/multiplayer-smoke-test.md`
- 작업 지시서: `AGENTS.md`
