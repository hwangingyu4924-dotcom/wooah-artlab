import { BookingCompleteView } from "@/features/single-performance/components/BookingCompleteView";
import { PerformanceShell } from "@/features/single-performance/components/PerformanceShell";
import { PREVIEW_PERFORMANCE } from "@/lib/preview/mock-performance";

export default function PreviewCompletePage() {
  return (
    <PerformanceShell
      currentHref="/preview/complete"
      title={PREVIEW_PERFORMANCE.title}
    >
      <BookingCompleteView performance={PREVIEW_PERFORMANCE} />
    </PerformanceShell>
  );
}

