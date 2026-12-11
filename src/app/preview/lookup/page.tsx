import { PerformanceShell } from "@/features/single-performance/components/PerformanceShell";
import { ReservationLookupView } from "@/features/single-performance/components/ReservationLookupView";
import {
  PREVIEW_PERFORMANCE,
  PREVIEW_RESERVATIONS,
} from "@/lib/preview/mock-performance";

export default function PreviewLookupPage() {
  return (
    <PerformanceShell
      currentHref="/preview/lookup"
      title={PREVIEW_PERFORMANCE.title}
    >
      <ReservationLookupView
        initialRecords={PREVIEW_RESERVATIONS}
        performance={PREVIEW_PERFORMANCE}
      />
    </PerformanceShell>
  );
}

