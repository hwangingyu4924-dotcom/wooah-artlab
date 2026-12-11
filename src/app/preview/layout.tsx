import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PreviewProvider } from "@/features/single-performance/components/PreviewContext";
import "./preview.css";

export default function PreviewLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return <PreviewProvider>{children}</PreviewProvider>;
}
