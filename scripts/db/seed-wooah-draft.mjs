import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL이 설정되지 않았습니다.");
const sql = neon(process.env.DATABASE_URL);
const draft = (await sql`
  INSERT INTO single_performance_drafts
    (slug,title,subtitle,organization_name,project_name,performance_date,payment_method,reservation_policy,reservation_open)
  VALUES
    ('wooah-art-lab-1','ㅂㅅ','1평의 세계','프로젝트 극단 우아','WOOAH ART LAB #1','2026-12-20','계좌이체','관리자 입금 확인 후 예매 확정',FALSE)
  ON CONFLICT(slug) DO UPDATE SET
    title=EXCLUDED.title,subtitle=EXCLUDED.subtitle,organization_name=EXCLUDED.organization_name,
    project_name=EXCLUDED.project_name,performance_date=EXCLUDED.performance_date,
    payment_method=EXCLUDED.payment_method,reservation_policy=EXCLUDED.reservation_policy,
    reservation_open=FALSE
  RETURNING id
`)[0];
await sql`
  INSERT INTO single_performance_draft_sessions(draft_id,session_number,label,starts_at)
  VALUES
    (${draft.id},1,'1회차 · 2026년 12월 20일 15:00','2026-12-20 15:00:00+09'),
    (${draft.id},2,'2회차 · 2026년 12월 20일 18:30','2026-12-20 18:30:00+09')
  ON CONFLICT(draft_id,session_number) DO UPDATE SET label=EXCLUDED.label,starts_at=EXCLUDED.starts_at
`;
console.log("WOOAH ART LAB #1 비활성 초안과 2개 회차를 초기화했습니다.");
