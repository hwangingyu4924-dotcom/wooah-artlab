import { AdminDashboardView } from "@/features/single-performance/components/AdminDashboardView";
import { PerformanceShell } from "@/features/single-performance/components/PerformanceShell";
import {
  PREVIEW_PERFORMANCE,
  PREVIEW_RESERVATIONS,
} from "@/lib/preview/mock-performance";

export default function PreviewAdminPage() {
  return (
    <PerformanceShell
      currentHref="/preview/admin"
      title={PREVIEW_PERFORMANCE.title}
    >
      <AdminDashboardView
        initialRecords={PREVIEW_RESERVATIONS}
        performance={PREVIEW_PERFORMANCE}
      />
    </PerformanceShell>
  );
}

