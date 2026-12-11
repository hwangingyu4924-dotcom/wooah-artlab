import { PerformanceMainView } from "@/features/single-performance/components/PerformanceMainView";
import { PerformanceShell } from "@/features/single-performance/components/PerformanceShell";
import { PREVIEW_PERFORMANCE } from "@/lib/preview/mock-performance";

export default function PreviewMainPage() {
  return (
    <PerformanceShell
      currentHref="/preview/main"
      title={PREVIEW_PERFORMANCE.title}
    >
      <PerformanceMainView performance={PREVIEW_PERFORMANCE} />
    </PerformanceShell>
  );
}

