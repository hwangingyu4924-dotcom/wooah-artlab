# SINGLE PERFORMANCE BOOKING 분석 및 개발 계획서

> 작성일: 2026-12-10  
> 기준 프로젝트: `AI_PBL_OCC` 복제본 (`single-performance-booking`)  
> 목적: 다중 공연 피드형 플랫폼을 **단일 공연 전용 독립 예매 웹사이트**로 전환하기 위한 기존 코드 분석, 회차별 정원 관리 구조 분석, 예매 폼 명세, 테마 교체 가능한 컴포넌트 구조 및 DB 비연결 UI 미리보기 계획 정리

---

## 1. 전환 개요 및 개발 원칙

### 1.1 프로젝트 배경
기존 `AI_PBL_OCC`는 여러 공연 기획자가 회원가입해 다수의 공연을 등록하고 통합 피드(`feed_posts`)로 관객에게 홍보·예매를 연결하는 종합 플랫폼이었다.  
신규 프로젝트 **SINGLE PERFORMANCE BOOKING**은 **단 하나의 공연**을 위한 독립 예매 웹사이트로, 기존 예매·입금 승인·QR 티켓·체크인 서버 로직은 최대한 재활용하고 관객 및 운영자 UI/UX는 단일 공연 목적에 맞게 처음부터 재설계한다.

### 1.2 준수 원칙
- **기술 스택 유지**: Next.js(App Router), TypeScript, Tailwind CSS v4, Neon DB(`@neondatabase/serverless`) 아키텍처 유지
- **운영 DB 및 원본 저장소 격리**: 기존 운영 DB에 연결하거나 변경하지 않으며, 원본 저장소에 변경사항을 반영하지 않음
- **기존 서버 로직 보존**: 기존 `src/features/*/actions.ts`, `src/features/events/queries.ts`, `src/lib/*`, `db/schema.sql` 등을 임의로 삭제하지 않음
- **최종 디자인 미확정 전제**: 최종 디자인 시안 확정 전까지 임의의 완성형 시각 디자인을 제작하지 않으며, 구조 확인용 와이어프레임·슬롯 기반 미리보기만 구축
- **모바일 우선 + 공연별 디자인 교체 가능 구조**: 모바일 뷰포트 우선 레이아웃 및 CSS 변수 기반 공연별 테마 토큰 주입 구조 설계

---

## 2. 기존 코드베이스 구조 분석

### 2.1 우선 분석 파일 요약

| 분석 대상 | 현재 구현 내용 및 핵심 역할 |
| --- | --- |
| `AI_CONTEXT.md` | OCC 플랫폼 개요, PRD 인덱스 링크, Server Actions + Neon DB + `qrcode` + `@yudiel/react-qr-scanner` 아키텍처 요약 |
| `package.json` | `next`, `react`, `react-dom`, `@neondatabase/serverless`, `@vercel/blob`, `@yudiel/react-qr-scanner`, `qrcode`, `zod`, `tailwindcss`, `typescript`, `eslint`, `node --test` 구성 |
| `docs/prd/` | 11개 섹션 PRD (`section-01` ~ `section-11`). 기획자 중심 운영, 비회원 예매(이름+연락처+조회 패스워드 4~6자리), 무통장 입금 수동 승인, 승인 후 티켓별 QR 발급, 공연별 대표 피드 1개 정책 정의 |
| `docs/design/` | `README.md`와 ASCII 도면(`01`~`09`), Stitch 디자인 시스템. Box Grid + 보라색(`#420093`, `#712ae2`) 기반 관객 화면(`A-01`~`A-05`) 및 기획자 화면(`O-01`~`O-11`) 정의 |
| `src/app/` | App Router 기반 공개/인증/대시보드 라우트 분리 |
| `src/features/events/` | `queries.ts`(공개 공연·좌석·티켓타입 조회), `actions.ts`(공연 CRUD·상태변경·좌석·티켓타입·피드), `pricing.ts`, `image-upload.ts`, 관리 UI 컴포넌트 |
| `src/features/reservations/` | `actions.ts`(선착순/좌석지정 예매 생성, 대기열, 입금 승인/취소, 개별 QR 발급, 조회/임시패스워드 변경/역전화 초기화, 일괄 처리), `phone.ts`, `qr.ts`, 예매/조회/상세 모달 컴포넌트 |
| `db/schema.sql` | PostgreSQL(Neon) 기준 10개 테이블, partial unique index, check constraint, `updated_at` 트리거 정의 |

### 2.2 `src/app/` 라우트 인벤토리

- **관객용 기존 라우트**
  - `/` (`src/app/page.tsx`): `/feed`로 즉시 리다이렉트
  - `/feed` (`src/app/feed/page.tsx`): 추천 공연 히어로, 인기 공연 4개, 장르 필터, `feed_posts` 통합 피드
  - `/events/[eventSlug]` (`src/app/events/[eventSlug]/page.tsx`): 공연 상세 정보, 포스터, 정책, 예매 CTA
  - `/events/[eventSlug]/reserve` (`src/app/events/[eventSlug]/reserve/page.tsx`): 예매 폼(`ReservationForm`) 또는 선착순 매진 시 대기 신청(`WaitlistForm`)
  - `/reservation/status` (`src/app/reservation/status/page.tsx`): 비회원 승인 여부 확인(`LookupForm mode="status"`)
  - `/reservation/detail` (`src/app/reservation/detail/page.tsx`): 비회원 상세/티켓별 QR 캐러셀/취소(`LookupForm mode="detail"`)
- **인증 라우트**
  - `/login`, `/signup`, `/forgot-password`: 기획자 로그인, 이메일 인증 회원가입, 비밀번호 재설정
- **기획자 대시보드 기존 라우트 (`/dashboard/*`)**
  - `/dashboard`: 전체 공연/예매 KPI, 오늘 공연, 최근 공연
  - `/dashboard/events`, `/dashboard/events/new`: 다중 공연 목록, 새 공연 생성
  - `/dashboard/events/[id]/overview`, `inquiry`, `seats`, `ticket-types`, `feed`, `preview`: 공연 설정 및 미리보기
  - `/dashboard/events/[id]/reservations` (+ `/export` CSV): 예매자 목록, 검색/상태 필터, 승인/취소/대기자 전환/일괄 처리/임시 패스워드 발급
  - `/dashboard/events/[id]/check-in`: QR 카메라 스캐너(`CheckInScanner`), 최근 체크인 로그, 티켓별 입장 취소
  - `/dashboard/profile`: 기획자 정보/탈퇴

### 2.3 `db/schema.sql` 테이블 및 핵심 제약 분석

1. `organizers`: 기획자 계정 (`email`, `password_hash`, `name`, `phone`, `organization_name`)
2. `events`: 공연 마스터 (`organizer_id`, `slug`, `reservation_type` `FIRST_COME | SEAT_SELECTION`, `total_capacity`, `ticket_price`, `max_tickets_per_person`, `cancel_deadline_at`, `event_start_at`, `event_end_at`, `status` `SCHEDULED | IN_PROGRESS | COMPLETED | HIDDEN | CANCELLED`, `published_at`)
   - 제약 `events_capacity_matches_reservation_type_check`: `FIRST_COME`은 `total_capacity > 0` 필수, `SEAT_SELECTION`은 `total_capacity IS NULL` 강제
3. `ticket_types`: 공연별 티켓 등급 및 가격 (`event_id`, `name`, `price`), 별도 재고 필드 없음
4. `seats`: 좌석 마스터 (`event_id`, `label`, `layout_row`, `layout_column`, `is_active`), `(event_id, label)` 유니크
5. `reservations`: 예매 건 (`event_id`, `ticket_type_id`, `reserver_name`, `reserver_phone`, `depositor_name`, `lookup_password_hash`, `lookup_password_must_change`, `quantity`, `unit_price`, `total_price`, `status` `PENDING_PAYMENT | CONFIRMED | CANCELLED | CHECKED_IN | WAITLISTED`, `cancellation_actor`, `reservation_code`, `checked_in_at`)
   - 제약 `reservations_total_price_matches_quantity_check`: `total_price = unit_price * quantity`
   - 제약 `reservations_checked_in_at_status_check`: `CHECKED_IN`일 때만 `checked_in_at NOT NULL`
6. `reservation_seats`: 좌석 점유 매핑 (`reservation_id`, `seat_id`, `released_at`)
   - 인덱스 `idx_reservation_seats_active_seat`: `ON reservation_seats(seat_id) WHERE released_at IS NULL` (동일 좌석 중복 점유 DB 레벨 차단)
7. `reservation_tickets`: 입금 승인 시 `quantity`만큼 생성되는 개별 티켓 (`reservation_id`, `seat_id`, `ticket_number`, `qr_token`, `qr_image_data`, `qr_generation_status`, `checked_in_at`)
8. `feed_posts`: 공연당 1개 대표 홍보 피드 (`idx_feed_posts_event_unique`)
9. `request_rate_limits`: 15분 윈도우 기반 요청 제한 (`key`, `attempts`, `window_started_at`)
10. `email_verification_codes`: 5분 만료 이메일 인증 코드 해시

---

## 3. 기존 기능 의존 관계 및 재활용 가능 여부 정리

### 3.1 모듈별 의존 관계 요약

- `src/lib/db/client.ts` (`getSql()`): 모든 서버 쿼리 및 Server Actions가 직접 의존 (`DATABASE_URL` 필수)
- `src/lib/auth/session.ts` (`getOrganizerSession`, `requireOrganizer`): `SESSION_SECRET` 기반 HMAC 쿠키(`occ_session`), 모든 `/dashboard/*`와 관리자 Server Actions 의존
- `src/lib/auth/password.ts` (`hashPassword`, `verifyPassword`): `node:crypto` `scrypt` 기반. DB 비의존 순수 유틸리티로 기획자 비밀번호 및 관객 `lookup_password_hash` 모두에 사용
- `src/lib/security/rate-limit.ts` (`consumeRateLimit`): `next/headers` + `request_rate_limits` 테이블 의존
- `src/features/reservations/actions.ts`:
  - `createReservation` → `events`, `ticket_types`, `seats`, `reservations`, `reservation_seats` + `hashPassword` + `normalizePhone`
  - `confirmReservation` / `retryQrGeneration` → `reservations`, `reservation_seats`, `reservation_tickets` + `generateQrDataUrl` (`qrcode` 패키지)
  - `lookupReservation` / `cancelReservation` / `changeTemporaryLookupPassword` → `reservations`, `events`, `reservation_seats`, `seats`, `reservation_tickets` + `consumeRateLimit` + `verifyPassword`
- `src/features/checkin/actions.ts`:
  - `checkInByQr` / `undoTicketCheckIn` → `requireOrganizer` + `events` + `reservations` + `reservation_tickets` + `seats`

### 3.2 재활용 가능 여부 매트릭스

| 기능/모듈 | 판정 | 상세 판단 및 전환 방식 |
| --- | --- | --- |
| `src/lib/auth/password.ts`, `session.ts` | **그대로 재활용** | 단일 공연 관리자 인증 및 비회원 조회 패스워드 해싱/검증에 그대로 사용 |
| `src/lib/security/rate-limit.ts` | **그대로 재활용** | 로그인, 예매 조회, 취소, 패스워드 변경 브루트포스 방어 유지 |
| `src/features/reservations/phone.ts`, `qr.ts` | **그대로 재활용** | 연락처 숫자 정규화 및 `qr_token` PNG Data URL 생성 그대로 사용 |
| `src/features/events/pricing.ts` | **그대로 재활용** | `calculateReservationTotal`, `formatKrw` 그대로 사용 |
| `src/features/reservations/actions.ts` | **핵심 로직 재활용 + 회차 확장** | 입금 대기→좌석/정원 선점, 입금 승인 시 티켓별 QR 생성, 승인 취소 시 QR 무효화, 예매자/기획자 취소 및 좌석 반환, 역전화 기반 임시 패스워드 발급 로직 100% 재활용. 단, 회차(`session_id`) 파라미터·정원 검증 추가 및 완료 후 리다이렉트 경로를 단일 공연 완료 페이지로 분기하는 래퍼/확장 필요 |
| `src/features/checkin/actions.ts`, `check-in-scanner.tsx` | **그대로 재활용 (회차 필터 추가)** | 티켓별 개별 QR 체크인, 중복/타공연/취소 QR 차단, 부분 입장, 입장 취소 로직 그대로 활용. 관리자 체크인 화면에 회차 선택/표시만 추가 |
| `src/app/dashboard/events/[id]/reservations/export/route.ts` | **재활용 + 회차 컬럼 추가** | CSV 내보내기 로직 유지, 회차 컬럼/필터 확장 |
| `src/features/events/queries.ts` | **확장 필요** | `slug` 기준 단일 공연 조회 외에 고정 단일 공연 설정(`SINGLE_EVENT_SLUG` 또는 대표 활성 공연) + 회차 목록 및 회차별 잔여 정원 조회 쿼리 추가 필요 |
| `src/app/feed/`, `src/features/promotion/`, `feed_posts` | **신규 관객 UI에서 제외 (서버 보존)** | 다중 공연 탐색·홍보 피드·AI 피드 문구 생성은 신규 서비스 범위 제외. 기존 코드/DB 테이블은 삭제하지 않고 비노출 처리 |
| `src/app/signup/`, `src/app/dashboard/events/new` | **신규 관객 UI에서 제외 (서버 보존)** | 일반 방문자용 회원가입/공연 생성 노출 제외. 단일 공연 초기 세팅 시 관리자/시드 도구 또는 기존 대시보드 경로만 내부 유지 |

---

## 4. 회차별 정원 관리 구조 별도 분석

### 4.1 기존 스키마의 정원 관리 구조와 한계
기존 `db/schema.sql`은 **1 `events` row = 1 공연 일시(`event_start_at`)** 모델이다.

1. **선착순 (`FIRST_COME`)**
   - 정원 원천: `events.total_capacity` (`NOT NULL`, `> 0`)
   - 점유 수량: `reservations`에서 `status IN ('PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN')`인 행들의 `SUM(quantity)`
   - 대기열(`WAITLISTED`) 및 취소(`CANCELLED`)는 점유 수량에서 제외됨
   - 동시성 제어: `createReservation` 내 트랜잭션에서 `UPDATE events SET updated_at = updated_at WHERE id = $eventId`로 공연 행을 잠근 뒤 `total_capacity >= requestQty + activeSum` 조건부 `INSERT` 수행
2. **좌석 지정 (`SEAT_SELECTION`)**
   - 정원 원천: `seats` 테이블에서 `event_id = $eventId AND is_active = TRUE`인 행 수 (`events.total_capacity`는 `NULL`)
   - 점유 확인: `reservation_seats`에서 `released_at IS NULL`인 행 존재 여부
   - 동시성 제어: `isolationLevel: "Serializable"` 트랜잭션 + `idx_reservation_seats_active_seat (seat_id) WHERE released_at IS NULL` partial unique index로 동일 좌석 중복 예매 방지
   - 취소 시: `reservation_seats.released_at = NOW()`를 기록해 좌석 점유를 해제하면서 과거 이력 보존

**한계점**:
- 단일 공연이 여러 회차(예: 1일차 19:00, 2일차 14:00, 2일차 19:00)로 열릴 경우, 현재 구조에서는 회차마다 별도 `events` 레코드와 `slug`를 생성해야 하므로 **공연 메인 페이지 1곳에서 회차 선택 → 회차별 잔여 정원 확인 → 예매 → 관리자 회차별 인원 집계**가 자연스럽게 연결되지 않는다.

### 4.2 단일 공연 회차별 정원 관리 확장 설계 (권장안)

기존 `events` 중심 로직을 깨뜨리지 않으면서 Neon DB에 하위 호환되는 `performance_sessions` 테이블을 도입하는 구조를 권장한다.

```sql
-- 신규 회차 테이블 (단일 공연 내 다회차 지원)
CREATE TABLE IF NOT EXISTS performance_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    session_number INTEGER NOT NULL CHECK (session_number > 0),
    label TEXT NOT NULL, -- 예: '1회차 (토 14:00)', '2회차 (토 19:00)'
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ,
    cancel_deadline_at TIMESTAMPTZ NOT NULL,
    capacity_override INTEGER CHECK (capacity_override IS NULL OR capacity_override > 0),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, session_number)
);
```

- **`reservations` 확장**:
  - `session_id UUID REFERENCES performance_sessions(id) ON DELETE RESTRICT` 추가
  - 기존 단일 회차 호환을 위해 `session_id`는 마이그레이션 단계에서 nullable로 두었다가 백필 후 `NOT NULL` 전환 가능
- **회차별 잔여 정원 계산식**:
  - `FIRST_COME`:  
    `session_capacity = COALESCE(ps.capacity_override, e.total_capacity)`  
    `remaining = GREATEST(session_capacity - COALESCE(SUM(r.quantity) FILTER (WHERE r.session_id = ps.id AND r.status IN ('PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN')), 0), 0)`
  - `SEAT_SELECTION`:  
    동일 공연장 좌석 배치(`seats`, `event_id` 기준 1세트 정의)를 회차마다 공유하고, `reservation_seats`에 `session_id`를 포함시켜 partial unique index를 변경:
    `CREATE UNIQUE INDEX idx_reservation_seats_active_session_seat ON reservation_seats(session_id, seat_id) WHERE released_at IS NULL;`
    → 같은 `A1` 좌석이라도 1회차·2회차별로 독립적으로 점유/해제 가능.
- **동시성 제어 개선**:
  - `FIRST_COME` 트랜잭션 락 대상을 `events` 행에서 `performance_sessions` 행(`UPDATE performance_sessions SET updated_at = NOW() WHERE id = $sessionId`)으로 좁혀 회차 간 경합(lock contention) 제거.
- **관리자 회차별 집계**:
  - 회차별 `총 정원`, `입금 대기(건/매)`, `예매 확정(건/매)`, `입장 완료(명)`, `잔여 석/수량`, `대기 신청(건/매)`을 단일 SQL 집계로 조회.

### 4.3 대안 비교 (DB 스키마 무수정 과도기)
- 운영 DB 마이그레이션 전 테스트나 즉시 전환이 필요한 경우, 회차별로 기존 `events` row를 생성하고 `slug` prefix/환경변수(`SINGLE_SHOW_EVENT_SLUGS`)로 묶어 UI에서 회차 드롭다운으로 연결할 수 있다.
- 다만 회차 간 공통 좌석 배치·공연 설명 중복 관리 부담이 크므로, 정식 개발에서는 **4.2안(`performance_sessions` 추가)** 을 표준으로 채택한다.

---

## 5. 신규 서비스 구조 및 라우팅 매핑

### 5.1 관객용 화면 (모바일 우선)

| 신규 화면 | 권장 라우트 | 기존 대응 화면 | 주요 역할 |
| --- | --- | --- | --- |
| 단일 공연 메인 페이지 | `/` | `/events/[eventSlug]` (축소·전문화) | 공연 키비주얼/포스터, 일정·장소·가격·줄거리·유의사항, **회차 선택 및 회차별 잔여 정원 확인**, 예매/조회 진입 CTA |
| 공연 예매 폼 | `/reserve` | `/events/[eventSlug]/reserve` | 선택한 회차 기준 티켓 타입·매수(또는 좌석) 선택, 예매자/입금자/조회 패스워드 입력, 입금 계좌 및 환불 문의 확인, 신청 제출 |
| 예매 완료 페이지 | `/complete` | `/reservation/status?created=1` (분리) | 신청 직후 안내 전용 페이지. 입금 대기 상태, 입금 계좌 요약, 입금 기한/주의사항, 예매 조회 페이지 이동 버튼 |
| 예매 조회 및 취소 | `/lookup` | `/reservation/status` + `/reservation/detail` 통합 | 이름+연락처+조회 패스워드(4~6자리) 인증 → 회차별 예매 목록/상세, 상태 배지, 승인 후 예매번호 및 티켓별 QR 스와이프, 취소 마감 전 직접 취소, 임시 패스워드 변경 |

### 5.2 관리자용 화면 (단일 공연 운영)

| 신규 화면 | 권장 라우트 | 기존 대응 화면 | 주요 역할 |
| --- | --- | --- | --- |
| 관리자 로그인 | `/admin/login` | `/login` | 이메일+비밀번호 로그인 (회원가입 링크 비노출) |
| 운영 개요 & 회차별 인원 | `/admin` | `/dashboard` + `/dashboard/events/[id]/overview` | 회차별 정원/입금대기/확정/입장완료 현황 요약, 공연 기본/계좌 설정 |
| 예매자 목록 & 상태 관리 | `/admin/reservations` | `/dashboard/events/[id]/reservations` | **회차 필터**, 검색(이름/입금자/연락처), 상태 필터, 입금 승인(QR 발급)/승인 취소(QR 무효화)/예매 취소/대기자 전환/일괄 처리/임시 패스워드 발급/CSV 내보내기 |
| 입장 관리 (QR 체크인) | `/admin/check-in` | `/dashboard/events/[id]/check-in` | **회차 선택**, 후면 카메라 QR 스캐너, 티켓별 입장 처리/중복 차단/최근 체크인 로그/입장 취소 |

### 5.3 신규 관객 UI 제외 항목
- 통합 공연 피드(`/feed`, `feed_posts` 탐색)
- 다중 공연 목록, 장르 필터, 인기 공연 랭킹
- 일반 방문자용 기획자 회원가입(`/signup` 노출 제거; 기존 파일은 보존하되 관객용 네비게이션에서 제거)

---

## 6. 예매 폼 핵심 기능 및 입력 항목 정리

기존 `src/features/reservations/components/reservation-form.tsx` 및 `src/features/reservations/actions.ts`의 검증 계약을 기반으로, 회차 선택을 포함한 단일 공연 예매 폼의 명세를 아래와 같이 정리한다.

### 6.1 단계별 구성 및 입력 항목

| 단계 | 필드명 (`name`) | 타입 / 제약 | 필수 여부 | 비고 및 서버 검증 규칙 |
| --- | --- | --- | --- | --- |
| **Step 1. 회차 선택** | `sessionId` | UUID (단일 선택) | 필수 | `OPEN` 상태이며 잔여 정원이 1 이상인 회차만 선택 가능 (마감/매진 회차 비활성 표시 또는 대기 신청 분기) |
| **Step 2-A. 매수 선택** (`FIRST_COME`) | `quantity` | 정수 (`1 ~ min(maxTicketsPerPerson, sessionRemaining)`) | 필수 | 서버에서 `<= max_tickets_per_person` 및 회차 잔여 정원 재검증 |
| **Step 2-B. 좌석 선택** (`SEAT_SELECTION`) | `seatIds[]` | UUID 배열 (`1 ~ maxTicketsPerPerson`) | 필수 | 선택 좌석 수로 `quantity` 자동 동기화, 점유 좌석 비활성, `Serializable` 트랜잭션 검증 |
| **Step 2-C. 티켓 타입** | `ticketTypeId` | UUID 또는 빈 문자열 | 조건부 필수 | 공연에 `ticket_types`가 1개 이상 설정된 경우 필수 선택, 없으면 빈 값. 단가는 서버 DB에서 재조회해 `unit_price` 저장 |
| **Step 3. 예매자 정보** | `name` | 문자열 (`1~80자`) | 필수 | 예매 조회 키 1 (공백 trim) |
| | `phone` | 전화번호 (`숫자 8~15자리`) | 필수 | `normalizePhone()`으로 숫자만 정규화해 저장/조회 |
| | `depositorName` | 문자열 (`1~80자`) | 필수 | 무통장 입금 대조용 입금자명 |
| | `lookupPassword` | 숫자 문자열 (`^\d{4,6}$`) | 필수 | 예매 조회·취소용 4~6자리 숫자. 서버에서 `scrypt` 솔트 해시만 저장 |
| | `requestNote` | 문자열 (`최대 500자`) | 선택 | 휠체어석, 일행 동반 등 현장 요청사항 |
| **Step 4. 결제 안내 및 제출** | - | 읽기 전용 요약 | - | 실시간 총액(`unitPrice × quantity`), 입금 은행/계좌/예금주, 환불 및 공연 문의(`inquiryContact`), 취소 마감 일시 안내 후 제출 |

### 6.2 핵심 처리 정책
1. **클라이언트 금액 미신뢰**: 총 입금 금액은 UI에 실시간 미리보기로 표시하되, 실제 저장되는 `unit_price`, `total_price`는 반드시 서버가 DB 기준으로 재계산한다.
2. **입금 대기 우선 생성**: 제출 즉시 `PENDING_PAYMENT` 상태로 생성되며, 좌석/수량은 입금 대기 시점부터 즉시 차감된다.
3. **예매번호·QR 미발급 원칙**: 입금 확인 전(`PENDING_PAYMENT`)에는 `reservation_code`와 `qr_token`을 발급하지 않으며, 관리자 승인(`CONFIRMED`) 시점에만 티켓 매수만큼 개별 QR을 생성한다.
4. **오류 처리 및 입력 보존**: 동시 좌석 선점 실패(`23505`/`40001`), 잔여 수량 부족, 최대 매수 초과 시 입력값을 유지한 채 명확한 오류 메시지를 반환한다.

---

## 7. 추후 디자인 시안 반영을 위한 컴포넌트 구조 설계

최종 디자인이 아직 확정되지 않았으므로, **기능/데이터 계약**, **테마 토큰**, **레이아웃 슬롯**을 분리해 추후 시안을 최소 변경으로 적용할 수 있도록 설계한다.

### 7.1 폴더 구조 제안

```txt
src/features/single-performance/
├─ types.ts                    # PerformanceConfig, SessionItem, TicketTypeItem, SeatItem, ThemeTokens
├─ theme.ts                    # 공연별 CSS 변수 매핑 유틸리티 (테마 토큰 주입)
└─ components/
   ├─ PerformanceShell.tsx     # 공용 모바일 우선 쉘, 헤더/푸터 슬롯, 테마 CSS 변수 주입
   ├─ PerformanceHeroSlot.tsx  # 키비주얼/포스터/공연 타이틀/일정 요약 슬롯
   ├─ SessionSelector.tsx      # 회차 선택 리스트 및 잔여 정원 표시 (재사용 가능)
   ├─ BookingFormView.tsx      # 예매 폼 UI 컨테이너 (실제 액션 또는 미리보기 핸들러 주입)
   ├─ BookingCompleteView.tsx  # 예매 완료 안내 구조
   ├─ ReservationLookupView.tsx# 예매 조회/상태/QR 캐러셀/취소 구조
   └─ AdminDashboardView.tsx   # 관리자 로그인/회차별 인원/예매자 관리/입장 관리 구조
```

### 7.2 공연별 디자인 변경 가능 구조 (`PerformanceThemeTokens`)

각 공연 설정(`themeConfig`)이 CSS Custom Properties로 변환되어 루트 컨테이너(`PerformanceShell`)에 주입된다. 디자인 시안이 확정되면 스타일시트나 토큰 프리셋만 교체하고 비즈니스/상태 컴포넌트는 재사용한다.

```ts
export type PerformanceThemeTokens = {
  bgPage: string;       // --spb-bg-page
  bgSurface: string;    // --spb-bg-surface
  bgSubtle: string;     // --spb-bg-subtle
  textPrimary: string;  // --spb-text-primary
  textMuted: string;    // --spb-text-muted
  accent: string;       // --spb-accent
  accentText: string;   // --spb-accent-text
  border: string;       // --spb-border
  radiusCard: string;   // --spb-radius-card
  radiusButton: string; // --spb-radius-button
};
```

- **레이아웃 확장 포인트**:
  - 포스터 비율(`aspect-[1/1.414]` 또는 와이드 배너) 및 히어로 배치를 `heroVariant` 옵션으로 교체 가능
  - 예매 폼 내 좌석 배치도(`SEAT_SELECTION`)와 매수 선택(`FIRST_COME`)을 공연 설정에 따라 자동 스위칭
  - 모든 폼/조회/관리 뷰가 **외부 submit 핸들러(콜백 또는 Server Action)를 props로 주입받는 구조**이므로, DB 없는 미리보기와 실제 Neon DB 연결 모드가 동일한 UI 컴포넌트를 공유 가능

---

## 8. DB 비연결 독립 UI 미리보기 환경 (`/preview`)

로컬 개발 중 `DATABASE_URL` 없이도 단일 공연 관객 흐름과 관리자 흐름의 구조·동선·반응형 레이아웃을 즉시 검증할 수 있도록 독립 라우트 `/preview`를 구축한다.

- **데이터 소스**: `src/lib/preview/mock-performance.ts` (메모리 내 샘플 공연, 3개 회차, 티켓 타입, 좌석 배치 샘플, 샘플 예매자 목록)
- **격리 원칙**:
  - `getSql()` 및 기존 Server Actions를 일절 호출하지 않음
  - 어떤 입력도 DB나 영구 저장소에 저장하지 않음
  - 예매 폼 제출/완료/취소/승인 미리보기는 모두 화면 상단·결과 카드에 **"미리보기 시뮬레이션 (DB 미저장 · 실제 예매 미완료)"** 배너를 고정 표시하며, 실제 예매가 완료된 것처럼 안내하지 않음
- **미리보기 라우트**:
  - `/preview`: 전체 화면 구조 허브 및 테마 토큰 교체 테스트
  - `/preview/main`: 단일 공연 메인 페이지 (모바일 우선 와이어프레임)
  - `/preview/reserve`: 예매 폼 (선착순/좌석 지정 모드 전환 + 회차 선택 + 입력 검증 체험)
  - `/preview/complete`: 예매 완료 화면 구조 미리보기 (실제 완료 아님 명시)
  - `/preview/lookup`: 예매 조회 및 취소 구조 (입금 대기 / 예매 확정 QR / 입장 완료 / 취소 상태 전환 시뮬레이션)
  - `/preview/admin`: 관리자용 미리보기 (로그인 구조, 회차별 예매 인원 표, 예매자 목록·상태 변경, 입장 관리 구조)

---

## 9. 향후 단계별 개발 계획

1. **Phase 1 (현재 완료 범위)**: 기존 코드 분석, `SINGLE_PERFORMANCE_PLAN.md` 수립, DB 비연결 `/preview` 와이어프레임 환경 구축 및 로컬 서버 확인
2. **Phase 2 (디자인 시안 반영)**: 확정된 디자인 시안에 따라 `PerformanceThemeTokens` 및 `src/features/single-performance/components/*` 마크업/타이포/컬러 교체
3. **Phase 3 (Neon DB 회차 확장 및 실데이터 연동)**: 신규 개발 DB에 `performance_sessions` 마이그레이션 적용, 단일 공연 쿼리 및 `createReservation` 회차 연동, 관리자 `/admin` 라우트 연결
4. **Phase 4 (검증 및 배포)**: `typecheck`, `lint`, `node:test` + 동시 예매 정원 경합 검증 + 모바일 실기기 카메라 QR 체크인 테스트

