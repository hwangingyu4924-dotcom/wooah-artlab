import test from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs/dist/exceljs.min.js";
import { buildAdminCancellationWorkbook, buildAdminWorkbook } from "../src/features/single-performance/admin-excel.ts";

const sessions = [
  { id: "s1", sessionNumber: 1, label: "1회차", startsAt: "2026-12-20T06:00:00.000Z", capacity: 60 },
  { id: "s2", sessionNumber: 2, label: "2회차", startsAt: "2026-12-20T09:30:00.000Z", capacity: 60 },
];

const cancelled = {
  id: "r1", sessionNumber: 1, sessionLabel: "1회차", reserverName: "취소자", reserverPhone: "01012345678", depositorName: "취소입금자",
  quantity: 10, unitPrice: 5000, totalPrice: 50000, status: "CANCELLED", createdAt: "2026-12-01T01:00:00.000Z", checkedInAt: null, checkedInCount: 0, note: "",
  cancelledAt: "2026-12-02T01:00:00.000Z", cancellationActor: "ORGANIZER", cancellationProcessor: "극단 우아", cancellationReason: "운영 취소",
};
const confirmed = [1, 5].map((quantity, index) => ({
  id: `r${index + 2}`, sessionNumber: 1, sessionLabel: "1회차", reserverName: `확정자${index + 1}`, reserverPhone: `0100000000${index + 1}`, depositorName: `입금자${index + 1}`,
  quantity, unitPrice: 5000, totalPrice: quantity * 5000, status: "CONFIRMED", createdAt: `2026-12-01T0${index + 2}:00:00.000Z`, checkedInAt: null, checkedInCount: 0, note: "",
}));

const baseData = { title: "ㅂㅅ", eventStartAt: "2026-12-20T06:00:00.000Z", ticketPrice: 5000, sessions, reservations: confirmed };

async function readWorkbook(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  return workbook;
}

test("valid workbook excludes cancelled reservations and preserves quantity totals", async () => {
  const workbook = await readWorkbook(await buildAdminWorkbook(baseData, confirmed));
  assert.equal(workbook.worksheets.length, 7);
  assert.equal(workbook.getWorksheet("전체 운영 현황").getCell("A1").value, "극단 우아");
  assert.equal(workbook.getWorksheet("1회차 예매 명단").getCell("E9").value, 6);
  assert.equal(workbook.getWorksheet("1회차 예매 명단").getCell("F9").value, 30000);
  assert.equal(workbook.getWorksheet("1회차 입장 확인용").getCell("A1").value, "극단 우아");
  assert.equal(workbook.getWorksheet("1회차 예매 명단").pageSetup.paperSize, 9);
  assert.equal(workbook.getWorksheet("1회차 예매 명단").pageSetup.orientation, "landscape");
  assert.equal(workbook.getWorksheet("1회차 예매 명단").pageSetup.fitToWidth, 1);
  assert.equal(workbook.getWorksheet("1회차 예매 명단").getCell("A7").value, 1);
  assert.equal(workbook.getWorksheet("1회차 예매 명단").getCell("A8").value, 2);
  assert.equal(workbook.getWorksheet("입금 대기").getCell("A7").value, "해당 예매 내역 없음");
});

test("cancellation workbook contains only cancelled records and original amount", async () => {
  const workbook = await readWorkbook(await buildAdminCancellationWorkbook({ ...baseData, reservations: [cancelled] }, [cancelled]));
  const sheet = workbook.getWorksheet("취소 내역");
  assert.ok(sheet);
  assert.equal(workbook.worksheets.length, 1);
  assert.equal(sheet.getCell("A1").value, "극단 우아");
  assert.equal(sheet.getCell("F7").value, 10);
  assert.equal(sheet.getCell("G7").value, 50000);
  assert.equal(sheet.pageSetup.printTitlesRow, "1:6");
});
