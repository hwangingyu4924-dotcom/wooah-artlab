import { BookingFormView } from "@/features/single-performance/components/BookingFormView";
import { PerformanceShell } from "@/features/single-performance/components/PerformanceShell";
import { PREVIEW_PERFORMANCE } from "@/lib/preview/mock-performance";

export default async function PreviewReservePage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const query = await searchParams;
  return (
    <PerformanceShell
      currentHref="/preview/reserve"
      title={PREVIEW_PERFORMANCE.title}
    >
      <BookingFormView
        initialSessionId={query.session}
        performance={PREVIEW_PERFORMANCE}
      />
    </PerformanceShell>
  );
}

