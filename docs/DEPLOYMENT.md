# WOOAH ART LAB #1 배포 및 운영 설정

이 문서는 단일 공연 실제 예매 서비스의 Neon PostgreSQL 연결, 초기 설정, 관리자 운영, Vercel 배포 절차를 기록한다.

## 1. 운영 구조

- 관객 서비스: `/`, `/reserve`, `/complete`, `/lookup`
- 관리자: `/admin` (로그인은 `/admin/login`에서 기존 기획자 인증으로 처리)
- 미리보기: `/preview/*` (DB에 저장하지 않는 기존 UI 검증용)
- 예매 상태: `PENDING_PAYMENT` → 관리자 입금 확인 후 `CONFIRMED` → 입장 시 `CHECKED_IN`; 취소는 `CANCELLED`
- `PENDING_PAYMENT`도 회차 정원에 포함된다.
- 취소 시 상태가 `CANCELLED`가 되어 회차 잔여 정원에 다시 포함되지 않는다.
- 입금 기한이 비어 있으면 자동 만료를 적용하지 않는다.
- 공개 관리자 회원가입은 비활성화되어 있으며, 초기 관리자는 로컬 CLI로만 생성한다.

회차는 기존 `events`를 복제하지 않고 `performance_sessions`로 분리한다. `reservations.session_id`가 회차를 가리키며, 예매 생성 시 해당 회차 행을 잠근 뒤 정원을 검증한다. 따라서 같은 회차에 대한 동시 요청은 한 번에 정원 검증을 통과할 수 있고, 다른 회차는 불필요하게 잠기지 않는다.

## 2. 환경변수

`.env.local` 또는 Vercel Project Settings에 다음을 설정한다.

```env
DATABASE_URL=postgresql://...neon.tech/...?...sslmode=require
SESSION_SECRET=<32자 이상의 무작위 문자열>
SINGLE_PERFORMANCE_EVENT_SLUG=wooah-art-lab-1
```

`SESSION_SECRET`는 관리자 세션 서명과 이메일 인증 코드에 사용된다. `DATABASE_URL`, `SESSION_SECRET`를 저장소에 커밋하지 않는다. Resend와 QR 관련 환경변수는 기존 OCC 기능을 사용할 때만 설정한다.

## 3. Neon 초기화

새 Neon 프로젝트와 운영용 branch를 만든 뒤, 로컬에서 연결 문자열을 설정하고 실행한다.

```bash
npm ci
set -a
source .env.local
set +a
npm run db:setup:js
```

`db/schema.sql`은 기존 OCC 테이블과 단일 공연 확장 테이블을 함께 만든다. 기존 OCC 운영 데이터베이스에 실행하지 않는다.

기존 스키마가 이미 있는 신규 Neon DB를 확장하는 경우에는 먼저 영향 범위를 검토한 후 다음을 실행한다.

```bash
set -a
source .env.local
set +a
npm run db:migrate:single-performance
```

이 마이그레이션은 `single_performance_settings`, `performance_sessions`, `reservations.session_id`만 추가한다. 마이그레이션은 Vercel build 단계에서 자동 실행되지 않는다.

관리자 설정 콘텐츠와 안전한 초안 데이터가 필요한 경우 다음 마이그레이션과 초기화를 실행한다.

```bash
set -a
source .env.local
set +a
npm run db:migrate:admin-draft
npm run db:migrate:draft-settings
npm run db:seed:wooah-draft
```

`db:seed:wooah-draft`는 `single_performance_drafts`에 공연명, 단체명, 프로젝트명, 날짜, 결제 방식, 두 회차 시각만 저장한다. 관람료·계좌·정원은 저장하지 않으며, 같은 slug로 반복 실행해도 초안과 두 회차가 중복되지 않는다. 초안은 항상 `reservation_open = FALSE`다.

`db:migrate:admin-draft`는 관리자 콘텐츠 필드(`synopsis`, `project_note`, 개인정보 보유 기간)와 안전한 초안 테이블을 추가한다. 기존 예매 데이터나 OCC 공연을 삭제하지 않는다.

## 4. 초기 관리자와 공연 설정

1. 공개 회원가입(`/signup`)은 차단되어 있다. 아래 CLI를 로컬 터미널에서 실행한다.

```bash
set -a
source .env.local
set +a
npm run admin:create
```

이메일과 비밀번호를 입력하고, 비밀번호 확인까지 입력한다. 비밀번호는 터미널에 표시되지 않으며 코드·로그·DB에 평문으로 저장되지 않는다. CLI는 중복 이메일을 변경하지 않고 종료한다.

2. 기존 대시보드에서 `WOOAH ART LAB #1` 실제 운영 공연을 생성하거나, 운영자가 확인한 값으로 새 공연을 만든다. 현재 DB 제약상 관람료·계좌·공연장·전체 정원 없이 `events` 운영 행을 만들 수 없으므로, 확정 전에는 초안 테이블만 사용한다.
3. 다음 SQL의 `<...>` 값을 실제 확정값으로 치환해 실행한다. 예시 값이나 임시 계좌·정원을 운영 DB에 입력하지 않는다.

```sql
-- 먼저 event id 확인
SELECT id, slug, organizer_id FROM events WHERE slug = 'wooah-art-lab-1';

INSERT INTO single_performance_settings (
  event_id, bank_name, account_number, account_holder,
  ticket_price, max_tickets_per_person, reservation_open,
  deposit_deadline_at, cancellation_policy, venue, runtime_minutes, inquiry_contact
)
VALUES (
  '<EVENT_UUID>', '<은행명>', '<계좌번호>', '<예금주>',
  <관람료>, <1인최대매수>, FALSE,
  NULL, '<확정된 취소 정책>', '<확정된 장소>', <러닝타임>, '<문의 연락처>'
)
ON CONFLICT (event_id) DO UPDATE SET
  bank_name=EXCLUDED.bank_name,
  account_number=EXCLUDED.account_number,
  account_holder=EXCLUDED.account_holder,
  ticket_price=EXCLUDED.ticket_price,
  max_tickets_per_person=EXCLUDED.max_tickets_per_person,
  reservation_open=FALSE,
  deposit_deadline_at=EXCLUDED.deposit_deadline_at,
  cancellation_policy=EXCLUDED.cancellation_policy,
  venue=EXCLUDED.venue,
  runtime_minutes=EXCLUDED.runtime_minutes,
  inquiry_contact=EXCLUDED.inquiry_contact;

INSERT INTO performance_sessions
  (event_id, session_number, label, starts_at, cancel_deadline_at, capacity, status)
VALUES
  ('<EVENT_UUID>', 1, '1회차 · 2026년 12월 20일 15:00', '2026-12-20 15:00:00+09', NULL, <1회차정원>, 'OPEN'),
  ('<EVENT_UUID>', 2, '2회차 · 2026년 12월 20일 18:30', '2026-12-20 18:30:00+09', NULL, <2회차정원>, 'OPEN');
```

설정값은 `/admin`에서 변경할 수 있다. 시놉시스·기획 의도는 빈 줄로 문단을 구분해 입력하고 개인정보 보유 기간도 설정한다. 모든 필수 운영 정보와 두 회차 정원이 확인된 후 `/admin`에서 `reservation_open`을 켠다. 서버도 같은 조건을 매 요청마다 재검증하므로 클라이언트 조작만으로 예매를 열 수 없다.

## 5. Vercel 배포

1. 신규 GitHub 저장소를 만들고 이 프로젝트를 별도 저장소로 업로드한다. 원본 OCC 저장소에는 push하지 않는다.
2. Vercel에서 신규 프로젝트로 연결한다.
3. Production 환경변수에 `DATABASE_URL`, `SESSION_SECRET`, `SINGLE_PERFORMANCE_EVENT_SLUG`를 등록한다.
4. Build command는 `npm run vercel-build`를 사용한다. 이 명령은 `next build`만 실행하며 DB를 변경하지 않는다.
5. 배포 전에 별도 로컬/CI 환경에서 선택한 Neon DB에 스키마 또는 검토된 마이그레이션을 수동 적용한다.
6. 배포 후 `/`, `/reserve`, `/lookup`, `/admin`을 확인한다.

기존 `vercel-build`에 있던 OCC 마이그레이션 자동 적용 목록은 운영 DB에 대한 암묵적 변경을 막기 위해 제거했다. 기존 OCC 기능을 함께 배포할 경우 각 마이그레이션을 검토한 뒤 별도 명령으로 순서대로 적용한다.

## 6. 운영 전 체크리스트

- [ ] Neon 운영 DB가 기존 OCC 운영 DB와 분리됨
- [ ] `DATABASE_URL`, `SESSION_SECRET`가 Git에 없음
- [ ] 실제 은행명·계좌번호·예금주·관람료 입력
- [ ] 1회차/2회차 정원 입력
- [ ] 1인 최대 매수 입력
- [ ] 장소·문의 연락처·취소 정책 확정
- [ ] 입금 기한을 정할 경우에만 입력
- [ ] `/admin`에서 예매 오픈 전 설정 확인
- [ ] 정상 예매, 중복 제출, 동시 정원 초과, 취소 후 잔여 정원, 조회 인증을 실제 Neon staging DB에서 테스트
- [ ] 관리자 승인 후 기존 관리자 예매 화면에서 상태와 명단 확인
- [ ] 모바일에서 예매·완료·조회 흐름 확인

실제 Neon 연결 정보가 없는 로컬 환경에서는 데이터 저장, 동시성, 관리자 승인, 취소 복구를 성공했다고 보고하지 않는다.
