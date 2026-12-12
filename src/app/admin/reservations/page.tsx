import { SinglePerformanceReservationsPage } from "@/features/single-performance/components/SinglePerformanceReservationsPage";
import { queryValue } from "@/features/single-performance/admin-query";
export const dynamic = "force-dynamic";
export default async function ReservationsPage({ searchParams }: { searchParams: Promise<{ session?: string | string[]; q?: string | string[]; status?: string | string[]; sort?: string | string[]; view?: string | string[] }> }) { const query = await searchParams; return <SinglePerformanceReservationsPage sessionNumber={queryValue(query.session)} searchQuery={queryValue(query.q)} statusFilter={queryValue(query.status)} sort={queryValue(query.sort)} view={queryValue(query.view) === "cancelled" ? "cancelled" : "valid"} />; }
