"use client";

import { useActionState, useState } from "react";
import { cancelLiveReservation, lookupLiveReservation } from "../actions";
import type { LiveLookupState } from "../action-types";

const initialState: LiveLookupState = {};
const labels: Record<string, string> = { PENDING_PAYMENT: "입금 대기", CONFIRMED: "예매 확정", CANCELLED: "예매 취소", CHECKED_IN: "입장 완료" };

export function LiveLookupView() {
  const [lookup, lookupAction, lookupPending] = useActionState(lookupLiveReservation, initialState);
  const [cancel, cancelAction, cancelPending] = useActionState(cancelLiveReservation, initialState);
  const [values, setValues] = useState({ name: "", phone: "", lookupPassword: "" });
  const receipt = cancel.cancelled ? undefined : (cancel.receipt ?? lookup.receipt);
  const resultError = cancel.error ?? lookup.error;
  return (
    <div className="mx-auto max-w-2xl space-y-7">
      <header className="border-b pb-6" style={{ borderColor: "var(--spb-border)" }}><p className="text-xs font-bold tracking-[0.2em] text-[var(--spb-accent)]">RESERVATION LOOKUP</p><h1 className="mt-3 text-3xl font-black">예매 조회</h1><p className="mt-2 text-sm leading-6" style={{ color: "var(--spb-text-secondary)" }}>예매 당시 이름, 연락처, 조회 비밀번호를 입력해주세요.</p></header>
      <form action={lookupAction} className="space-y-4" noValidate>
        <label className="block text-sm font-semibold">이름<input className="mt-2 min-h-12 w-full border bg-transparent px-3" name="name" onChange={(event) => setValues({ ...values, name: event.target.value })} required style={{ borderColor: "var(--spb-border)" }} value={values.name} /></label>
        <label className="block text-sm font-semibold">연락처<input className="mt-2 min-h-12 w-full border bg-transparent px-3" name="phone" onChange={(event) => setValues({ ...values, phone: event.target.value })} required style={{ borderColor: "var(--spb-border)" }} value={values.phone} /></label>
        <label className="block text-sm font-semibold">조회 비밀번호<input className="mt-2 min-h-12 w-full border bg-transparent px-3" inputMode="numeric" name="lookupPassword" onChange={(event) => setValues({ ...values, lookupPassword: event.target.value })} required type="password" style={{ borderColor: "var(--spb-border)" }} value={values.lookupPassword} /></label>
        {resultError ? <p className="border border-red-700 p-4 text-sm text-red-700" role="alert">{resultError}</p> : null}
        <button className="min-h-12 w-full bg-[var(--spb-accent)] px-5 text-sm font-bold !text-white" disabled={lookupPending} type="submit">{lookupPending ? "조회 중..." : "예매 조회"}</button>
      </form>
      {receipt ? <section className="space-y-5 border-t pt-6" style={{ borderColor: "var(--spb-border)" }}><div><p className="text-sm font-bold text-[var(--spb-accent)]">조회 결과</p><h2 className="mt-2 text-2xl font-black">{cancel.cancelled ? "예매 취소" : (labels[receipt.status] ?? receipt.status)}</h2></div><dl className="divide-y border-y text-sm" style={{ borderColor: "var(--spb-border)" }}><div className="flex justify-between gap-4 py-3"><dt>회차</dt><dd className="text-right font-semibold">{receipt.sessionLabel}</dd></div><div className="flex justify-between gap-4 py-3"><dt>예매자</dt><dd className="text-right">{receipt.reserverName} · {receipt.quantity}명</dd></div><div className="flex justify-between gap-4 py-3"><dt>입금자명</dt><dd>{receipt.depositorName}</dd></div><div className="flex justify-between gap-4 py-3 font-bold"><dt>입금 금액</dt><dd>{receipt.totalPrice.toLocaleString("ko-KR")}원</dd></div></dl>{!cancel.cancelled && ["PENDING_PAYMENT", "CONFIRMED"].includes(receipt.status) ? <form action={cancelAction}><input name="name" type="hidden" value={values.name} /><input name="phone" type="hidden" value={values.phone} /><input name="lookupPassword" type="hidden" value={values.lookupPassword} /><button className="border border-red-700 px-4 py-3 text-sm font-bold text-red-700" disabled={cancelPending} type="submit">{cancelPending ? "취소 중..." : "예매 취소"}</button></form> : null}</section> : null}
    </div>
  );
}
