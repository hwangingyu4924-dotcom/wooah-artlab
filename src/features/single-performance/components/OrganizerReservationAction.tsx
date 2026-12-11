"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { organizerCancelReservationAction, organizerRestoreReservation, type OrganizerReservationActionState } from "@/features/reservations/actions";

const initialState: OrganizerReservationActionState = {};

export function OrganizerReservationAction({
  eventId,
  reservationId,
  name,
  sessionLabel,
  quantity,
  totalPrice,
  status,
  previousStatus,
  cancellationReason,
}: {
  eventId: string;
  reservationId: string;
  name: string;
  sessionLabel: string;
  quantity: number;
  totalPrice: number;
  status: string;
  previousStatus: string | null;
  cancellationReason: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"cancel" | "restore" | null>(null);
  const [reason, setReason] = useState("");
  const [restoreStatus, setRestoreStatus] = useState<"PENDING_PAYMENT" | "CONFIRMED">(previousStatus === "CONFIRMED" ? "CONFIRMED" : "PENDING_PAYMENT");
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [cancelResult, cancelAction, cancelPending] = useActionState(organizerCancelReservationAction, initialState);
  const [restoreResult, restoreAction, restorePending] = useActionState(organizerRestoreReservation, initialState);
  const result = mode === "restore" ? restoreResult : cancelResult;
  const pending = cancelPending || restorePending;

  useEffect(() => {
    if (result.success) {
      setMode(null);
      setReason("");
      router.refresh();
    }
  }, [result.success, router]);

  if (!["PENDING_PAYMENT", "CONFIRMED", "WAITLISTED", "CANCELLED"].includes(status)) return null;
  if (!mode) {
    return <div className="flex flex-wrap gap-2">
      {status !== "CANCELLED" ? <button className="border border-[#D81414] px-2 py-1 text-xs text-[#D81414]" onClick={() => setMode("cancel")} type="button">취소</button> : <button className="border border-[#5F5A54] px-2 py-1 text-xs" onClick={() => setMode("restore")} type="button">예매 복구</button>}
      {result.success ? <span className="text-xs text-green-700">{result.success}</span> : null}
      {result.error ? <span className="text-xs text-[#D81414]">{result.error}</span> : null}
    </div>;
  }

  const isRestore = mode === "restore";
  const action = isRestore ? restoreAction : cancelAction;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby={`reservation-action-${reservationId}`}>
    <form action={action} className="w-full max-w-lg rounded-xl border border-[#B8AE9E] bg-[#FBF7F0] p-5 shadow-xl" onSubmit={() => undefined}>
      <input name="eventId" type="hidden" value={eventId}/><input name="reservationId" type="hidden" value={reservationId}/><input name="reason" type="hidden" value={reason}/>
      {isRestore ? <input name="restoreStatus" type="hidden" value={restoreStatus}/> : null}{isRestore && paymentConfirmed ? <input name="paymentConfirmed" type="hidden" value="on"/> : null}
      <h2 className="text-lg font-semibold" id={`reservation-action-${reservationId}`}>{isRestore ? "예매 복구 확인" : "예매 취소 확인"}</h2>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm"><dt>예매자명</dt><dd>{name}</dd><dt>공연 회차</dt><dd>{sessionLabel}</dd><dt>예매 매수</dt><dd>{quantity}매</dd><dt>예매 금액</dt><dd>{totalPrice.toLocaleString("ko-KR")}원</dd><dt>현재 상태</dt><dd>{status === "CANCELLED" ? "취소" : status === "CONFIRMED" ? "예매 확정" : "입금 대기"}</dd></dl>
      {isRestore ? <><label className="mt-4 block text-sm font-semibold">복구 예정 상태<select className="ha-input mt-1 w-full" value={restoreStatus} onChange={(event) => setRestoreStatus(event.target.value as "PENDING_PAYMENT" | "CONFIRMED")}><option value="PENDING_PAYMENT">입금 대기</option><option value="CONFIRMED">예매 확정</option></select></label>{restoreStatus === "CONFIRMED" ? <label className="mt-3 flex gap-2 text-sm"><input checked={paymentConfirmed} onChange={(event) => setPaymentConfirmed(event.target.checked)} type="checkbox"/> 실제 입금이 환불되지 않고 유지되고 있음을 확인했습니다.</label> : null}<p className="mt-3 text-sm text-[#5F5A54]">복구 시 회차 잔여 정원이 {quantity}석 감소합니다. 취소 이력은 유지됩니다.</p></> : <><p className="mt-3 text-sm text-[#5F5A54]">취소 시 회차 잔여 정원이 {quantity}석 증가합니다.</p>{status === "CONFIRMED" ? <p className="mt-2 text-sm text-[#D81414]">입금 승인된 예매는 자동 환불되지 않습니다.</p> : null}</>}
      {cancellationReason ? <p className="mt-3 text-xs text-[#5F5A54]">기존 취소 사유: {cancellationReason}</p> : null}
      <label className="mt-4 block text-sm font-semibold">{isRestore ? "복구 사유" : "취소 사유"}<textarea className="ha-input mt-1 min-h-20 w-full" maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder="선택 입력" value={reason}/></label>
      {result.error ? <p className="mt-3 text-sm text-[#D81414]">{result.error}</p> : null}
      <div className="mt-5 flex justify-end gap-2"><button className="ha-button-secondary px-3 py-2 text-sm" disabled={pending} onClick={() => setMode(null)} type="button">돌아가기</button><button className="ha-button-primary px-3 py-2 text-sm disabled:opacity-50" disabled={pending || (isRestore && restoreStatus === "CONFIRMED" && !paymentConfirmed)} type="submit">{pending ? "처리 중…" : isRestore ? "예매 복구 확정" : "예매 취소 확정"}</button></div>
    </form>
  </div>;
}
