"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { organizerCancelReservationAction, organizerRestoreReservation, type OrganizerReservationActionState } from "@/features/reservations/actions";

const initialState: OrganizerReservationActionState = {};
const statusLabels: Record<string, string> = { PENDING_PAYMENT: "입금 대기", CONFIRMED: "예매 확정", CANCELLED: "취소", CHECKED_IN: "입장 완료", WAITLISTED: "대기" };

export type ReservationHistoryItem = {
  id: string;
  fromStatus: string;
  toStatus: string;
  actor: string;
  organizerName: string | null;
  reason: string | null;
  createdAt: string;
};

export function OrganizerReservationAction({
  eventId,
  reservationId,
  name,
  sessionLabel,
  quantity,
  totalPrice,
  status,
  previousStatus,
  history,
}: {
  eventId: string;
  reservationId: string;
  name: string;
  sessionLabel: string;
  quantity: number;
  totalPrice: number;
  status: string;
  previousStatus: string | null;
  history: ReservationHistoryItem[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"cancel" | "restore" | "history" | null>(null);
  const [reason, setReason] = useState("");
  const [restoreStatus, setRestoreStatus] = useState<"PENDING_PAYMENT" | "CONFIRMED">(previousStatus === "CONFIRMED" ? "CONFIRMED" : "PENDING_PAYMENT");
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [modalError, setModalError] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [submittedMode, setSubmittedMode] = useState<"cancel" | "restore" | null>(null);
  const baselineResult = useRef<OrganizerReservationActionState>(initialState);
  const [cancelResult, cancelAction, cancelPending] = useActionState(organizerCancelReservationAction, initialState);
  const [restoreResult, restoreAction, restorePending] = useActionState(organizerRestoreReservation, initialState);
  const pending = cancelPending || restorePending;

  /* eslint-disable react-hooks/set-state-in-effect -- synchronize the completed server action with the modal and toast UI. */
  useEffect(() => {
    const result = submittedMode === "restore" ? restoreResult : submittedMode === "cancel" ? cancelResult : null;
    if (!submittedMode || !result || result === baselineResult.current) return;
    baselineResult.current = result;
    if (result.success) {
      setToast(result.success);
      setMode(null);
      setReason("");
      setModalError("");
      setPaymentConfirmed(false);
      setSubmittedMode(null);
      router.refresh();
    } else if (result.error) {
      setModalError(result.error);
    }
  }, [cancelResult, restoreResult, submittedMode, router]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const openMode = (nextMode: "cancel" | "restore" | "history") => {
    setReason("");
    setModalError("");
    setPaymentConfirmed(false);
    setSubmittedMode(null);
    setRestoreStatus(previousStatus === "CONFIRMED" ? "CONFIRMED" : "PENDING_PAYMENT");
    setMode(nextMode);
  };
  const closeMode = () => {
    if (pending) return;
    setMode(null);
    setReason("");
    setModalError("");
    setPaymentConfirmed(false);
    setSubmittedMode(null);
  };

  if (!["PENDING_PAYMENT", "CONFIRMED", "WAITLISTED", "CANCELLED", "CHECKED_IN"].includes(status)) return null;
  if (!mode) {
    return <><div className="flex flex-wrap gap-2">
      {status !== "CANCELLED" && status !== "CHECKED_IN" ? <button className="border border-[#D81414] px-2 py-1 text-xs text-[#D81414]" onClick={() => openMode("cancel")} type="button">취소</button> : null}
      {status === "CANCELLED" ? <button className="border border-[#5F5A54] px-2 py-1 text-xs" onClick={() => openMode("restore")} type="button">예매 복구</button> : null}
      <button className="border border-[#B8AE9E] px-2 py-1 text-xs" onClick={() => openMode("history")} type="button">이력</button>
    </div>{toast ? <div className="fixed right-4 top-4 z-[60] flex max-w-sm items-start gap-3 rounded-lg border border-green-700 bg-white px-4 py-3 text-sm text-green-800 shadow-lg" role="status"><span>{toast}</span><button aria-label="알림 닫기" className="font-bold" onClick={() => setToast(null)} type="button">×</button></div> : null}</>;
  }

  if (mode === "history") return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby={`reservation-history-${reservationId}`}>
    <section className="w-full max-w-lg rounded-xl border border-[#B8AE9E] bg-[#FBF7F0] p-5 shadow-xl"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold" id={`reservation-history-${reservationId}`}>처리 이력 · {name}</h2><button aria-label="이력 닫기" className="text-xl" onClick={closeMode} type="button">×</button></div>{history.length ? <ol className="mt-4 max-h-80 space-y-3 overflow-y-auto">{history.map((item) => <li className="border-b border-[#D8D0C4] pb-3 text-sm" key={item.id}><p className="font-semibold">{statusLabels[item.fromStatus] ?? item.fromStatus} → {statusLabels[item.toStatus] ?? item.toStatus}</p><p className="mt-1 text-xs text-[#5F5A54]">{item.actor === "ORGANIZER" ? `관리자${item.organizerName ? ` · ${item.organizerName}` : ""}` : item.actor === "AUDIENCE" ? "관객" : item.actor} · {new Date(item.createdAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</p>{item.reason ? <p className="mt-1 text-xs text-[#5F5A54]">사유: {item.reason}</p> : null}</li>)}</ol> : <p className="mt-5 text-sm text-[#5F5A54]">기록된 처리 이력이 없습니다.</p>}<div className="mt-5 text-right"><button className="ha-button-secondary px-3 py-2 text-sm" onClick={closeMode} type="button">닫기</button></div></section>
  </div>;

  const isRestore = mode === "restore";
  const action = isRestore ? restoreAction : cancelAction;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby={`reservation-action-${reservationId}`}>
    <form action={action} className="w-full max-w-lg rounded-xl border border-[#B8AE9E] bg-[#FBF7F0] p-5 shadow-xl" onSubmit={() => { baselineResult.current = isRestore ? restoreResult : cancelResult; setSubmittedMode(isRestore ? "restore" : "cancel"); }}>
      <input name="eventId" type="hidden" value={eventId}/><input name="reservationId" type="hidden" value={reservationId}/><input name="reason" type="hidden" value={reason}/>
      {isRestore ? <input name="restoreStatus" type="hidden" value={restoreStatus}/> : null}{isRestore && paymentConfirmed ? <input name="paymentConfirmed" type="hidden" value="on"/> : null}
      <h2 className="text-lg font-semibold" id={`reservation-action-${reservationId}`}>{isRestore ? "예매 복구 확인" : "예매 취소 확인"}</h2>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm"><dt>예매자명</dt><dd>{name}</dd><dt>공연 회차</dt><dd>{sessionLabel}</dd><dt>예매 매수</dt><dd>{quantity}매</dd><dt>예매 금액</dt><dd>{totalPrice.toLocaleString("ko-KR")}원</dd><dt>현재 상태</dt><dd>{status === "CANCELLED" ? "취소" : status === "CONFIRMED" ? "예매 확정" : "입금 대기"}</dd></dl>
      {isRestore ? <><label className="mt-4 block text-sm font-semibold">복구 예정 상태<select className="ha-input mt-1 w-full" value={restoreStatus} onChange={(event) => setRestoreStatus(event.target.value as "PENDING_PAYMENT" | "CONFIRMED")}><option value="PENDING_PAYMENT">입금 대기</option><option value="CONFIRMED">예매 확정</option></select></label>{restoreStatus === "CONFIRMED" ? <label className="mt-3 flex gap-2 text-sm"><input checked={paymentConfirmed} onChange={(event) => setPaymentConfirmed(event.target.checked)} type="checkbox"/> 실제 입금이 환불되지 않고 유지되고 있음을 확인했습니다.</label> : null}<p className="mt-3 text-sm text-[#5F5A54]">복구 시 회차 잔여 정원이 {quantity}석 감소합니다. 취소 이력은 유지됩니다.</p></> : <><p className="mt-3 text-sm text-[#5F5A54]">취소 시 회차 잔여 정원이 {quantity}석 증가합니다.</p>{status === "CONFIRMED" ? <p className="mt-2 text-sm text-[#D81414]">입금 승인된 예매는 자동 환불되지 않습니다.</p> : null}</>}
      <label className="mt-4 block text-sm font-semibold">{isRestore ? "복구 사유" : "취소 사유"}<textarea className="ha-input mt-1 min-h-20 w-full" maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder="선택 입력" value={reason}/></label>
      {modalError ? <p className="mt-3 text-sm text-[#D81414]">{modalError}</p> : null}
      <div className="mt-5 flex justify-end gap-2"><button className="ha-button-secondary px-3 py-2 text-sm" disabled={pending} onClick={closeMode} type="button">돌아가기</button><button className="ha-button-primary px-3 py-2 text-sm disabled:opacity-50" disabled={pending || (isRestore && restoreStatus === "CONFIRMED" && !paymentConfirmed)} type="submit">{pending ? "처리 중…" : isRestore ? "예매 복구 확정" : "예매 취소 확정"}</button></div>
    </form>
  </div>;
}
