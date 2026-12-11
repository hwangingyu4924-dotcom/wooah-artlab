import type { ReactNode } from "react";
import { PreviewProvider } from "@/features/single-performance/components/PreviewContext";
import "./preview.css";

export default function PreviewLayout({ children }: { children: ReactNode }) {
  return <PreviewProvider>{children}</PreviewProvider>;
}
