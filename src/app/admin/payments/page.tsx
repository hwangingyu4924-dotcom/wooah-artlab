import { SinglePerformanceReservationsPage } from "@/features/single-performance/components/SinglePerformanceReservationsPage";
export const dynamic = "force-dynamic";
export default function PaymentsPage() { return <SinglePerformanceReservationsPage defaultStatus="PENDING_PAYMENT" title="입금 관리" />; }
