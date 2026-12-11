"use client";

import { useState } from "react";

export function CopyAccountButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return <button className="border px-3 py-2 text-xs font-semibold" onClick={async () => { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1600); }} type="button" style={{ borderColor: "var(--spb-border)" }}>{copied ? "복사됨" : "계좌번호 복사"}</button>;
}
