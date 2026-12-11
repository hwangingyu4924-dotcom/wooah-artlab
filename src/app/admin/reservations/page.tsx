import { SinglePerformanceReservationsPage } from "@/features/single-performance/components/SinglePerformanceReservationsPage";
export const dynamic = "force-dynamic";
export default async function ReservationsPage({ searchParams }: { searchParams: Promise<{ session?: string; q?: string }> }) { const query = await searchParams; return <SinglePerformanceReservationsPage sessionNumber={query.session ?? ""} searchQuery={(query.q ?? "").trim()} />; }
