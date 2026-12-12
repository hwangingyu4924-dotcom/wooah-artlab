"use client";

import { useRouter } from "next/navigation";

export default function AdminRefreshButton() {
  const router = useRouter();

  return (
    <button className="ha-button-secondary px-4 py-2 text-sm" onClick={() => router.refresh()} type="button">
      새로고침
    </button>
  );
}
