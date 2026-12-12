import ExcelJS from "exceljs/dist/exceljs.min.js";
import type { Workbook, Worksheet } from "exceljs";

export type AdminExportSession = {
  id: string;
  sessionNumber: number;
  label: string;
  startsAt: string;
  capacity: number | null;
};

export type AdminExportReservation = {
  id: string;
  sessionNumber: number;
  sessionLabel: string;
  reserverName: string;
  reserverPhone: string;
  depositorName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  checkedInAt: string | null;
  checkedInCount: number;
  note: string;
  cancelledAt?: string | null;
  cancellationActor?: string | null;
  cancellationProcessor?: string | null;
  cancellationReason?: string | null;
};

export type AdminExportData = {
  title: string;
  eventStartAt: string;
  ticketPrice: number | null;
  sessions: AdminExportSession[];
  reservations: AdminExportReservation[];
};

const statusLabels: Record<string, string> = {
  PENDING_PAYMENT: "입금 대기",
  CONFIRMED: "예매 확정",
  CANCELLED: "취소",
  CHECKED_IN: "입장 완료",
  WAITLISTED: "대기",
};

const listColumns = [
  { header: "순번", key: "number", width: 8 },
  { header: "예매자명", key: "reserverName", width: 17 },
  { header: "연락처", key: "phone", width: 17 },
  { header: "입금자명", key: "depositorName", width: 17 },
  { header: "매수", key: "quantity", width: 9 },
  { header: "총금액", key: "totalPrice", width: 14 },
  { header: "입금 상태", key: "status", width: 14 },
  { header: "비고", key: "note", width: 24 },
];

const paymentColumns = [
  { header: "순번", key: "number", width: 8 },
  { header: "공연 회차", key: "session", width: 18 },
  ...listColumns.slice(1),
];

function text(value: unknown): string {
  const result = String(value ?? "");
  return /^[=+\-@]/.test(result) ? `'${result}` : result;
}

function formatDate(value: string | null): string {
  return value
    ? new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value))
    : "";
}

function formatDay(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).format(new Date(value));
}

function formatTime(value: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(value));
  const hour = parts.find((part) => part.type === "hour")?.value ?? "";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return minute === "00" ? `${Number(hour)}시` : `${Number(hour)}시${minute}분`;
}

function sessionTime(session: AdminExportSession): string {
  return `${session.sessionNumber}회차 ${formatTime(session.startsAt)}`;
}

function sessionTimeCompact(session: AdminExportSession): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(session.startsAt));
  const hour = parts.find((part) => part.type === "hour")?.value ?? "";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return `${session.sessionNumber}회차 ${hour}:${minute}`;
}

function allSessionTimes(data: AdminExportData): string {
  return data.sessions.map(sessionTime).join(" · ");
}

function activeRows(rows: AdminExportReservation[]) {
  return rows.filter((row) => ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_IN"].includes(row.status));
}

function paidRows(rows: AdminExportReservation[]) {
  return rows.filter((row) => ["CONFIRMED", "CHECKED_IN"].includes(row.status));
}

function amount(rows: AdminExportReservation[]) {
  return rows.reduce((sum, row) => sum + row.totalPrice, 0);
}

function people(rows: AdminExportReservation[]) {
  return rows.reduce((sum, row) => sum + row.quantity, 0);
}

function styleSheet(sheet: Worksheet, lastRow: number, lastColumn: string, titleRows = "1:6") {
  sheet.pageSetup = {
    paperSize: 9,
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
  };
  sheet.pageSetup.printArea = `A1:${lastColumn}${Math.max(lastRow, 1)}`;
  sheet.pageSetup.printTitlesRow = titleRows;
  sheet.pageSetup.horizontalCentered = false;
  sheet.headerFooter.oddFooter = "&L극단 우아 · WOOAH ART LAB #1&C페이지 &P / &N&R출력 &D &T";
  sheet.views = [{ state: "frozen", ySplit: 6 }];
  sheet.eachRow((row, rowNumber) => {
    // Header rows already have deliberate sizes. Applying a blanket row font here
    // would reset the document title after it has been created.
    if (rowNumber > 5) {
      row.font = { name: "맑은 고딕", size: row.font?.size ?? 10, bold: row.font?.bold ?? false, color: { argb: "FF111111" } };
    }
    row.alignment = { vertical: "middle", wrapText: true };
    row.border = {
      top: { style: "thin", color: { argb: "FFD0D0D0" } },
      left: { style: "thin", color: { argb: "FFD0D0D0" } },
      bottom: { style: "thin", color: { argb: "FFD0D0D0" } },
      right: { style: "thin", color: { argb: "FFD0D0D0" } },
    };
  });
}

function addDocumentHeader(sheet: Worksheet, data: AdminExportData, reportName: string, sessionText: string, lastColumn: string, extra = "") {
  const lines = [
    "극단 우아",
    "WOOAH ART LAB #1",
    `《${text(data.title)}》 · ${sessionText}`,
    `${formatDay(data.eventStartAt)} · ${reportName}${extra ? ` · ${extra}` : ""}`,
    `출력 시각: ${formatDate(new Date().toISOString())}`,
  ];
  lines.forEach((value, index) => {
    const rowNumber = index + 1;
    sheet.mergeCells(`A${rowNumber}:${lastColumn}${rowNumber}`);
    const cell = sheet.getCell(`A${rowNumber}`);
    cell.value = value;
    cell.font = {
      name: "맑은 고딕",
      size: rowNumber === 1 ? 11 : rowNumber === 3 ? 18 : rowNumber === 4 ? 12 : 10,
      bold: rowNumber === 1 || rowNumber === 2 || rowNumber === 3,
      color: { argb: "FF111111" },
    };
    cell.alignment = { vertical: "middle", wrapText: true };
    sheet.getRow(rowNumber).height = rowNumber === 3 ? 26 : 20;
  });
}

function addTableHeader(sheet: Worksheet, headers: string[]) {
  const header = sheet.getRow(6);
  header.values = headers;
  header.height = 28;
  header.font = { name: "맑은 고딕", size: 10, bold: true, color: { argb: "FF111111" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E7E7" } };
  header.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
}

function setColumnWidths(sheet: Worksheet, columns: Array<{ key: string; width: number }>) {
  // Do not assign worksheet.columns with header values: ExcelJS writes those
  // headers into row 1 and can overwrite the merged brand cell.
  columns.forEach((column, index) => {
    sheet.getColumn(index + 1).key = column.key;
    sheet.getColumn(index + 1).width = column.width;
  });
}

function addEmptyNotice(sheet: Worksheet, lastColumn: string) {
  const row = sheet.addRow(["해당 예매 내역 없음"]);
  sheet.mergeCells(`A${row.number}:${lastColumn}${row.number}`);
  row.height = 26;
  row.font = { name: "맑은 고딕", size: 10, color: { argb: "FF555555" } };
  row.alignment = { horizontal: "center", vertical: "middle" };
}

function addTotals(sheet: Worksheet, rowNumber: number, reservationCount: number, quantityTotal: number, totalAmount: number, includeSession: boolean) {
  const row = sheet.getRow(rowNumber);
  row.values = includeSession
    ? [`유효 예매 합계 (${reservationCount}건)`, "", "", "", "", quantityTotal, totalAmount, "", ""]
    : [`유효 예매 합계 (${reservationCount}건)`, "", "", "", quantityTotal, totalAmount, "", ""];
  row.font = { name: "맑은 고딕", size: 10, bold: true };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F3F3" } };
  row.getCell(includeSession ? 6 : 5).numFmt = "0";
  row.getCell(includeSession ? 7 : 6).numFmt = "#,##0";
  row.getCell(includeSession ? 6 : 5).alignment = { horizontal: "center", vertical: "middle" };
  row.getCell(includeSession ? 7 : 6).alignment = { horizontal: "right", vertical: "middle" };
  row.height = 24;
}

function addListSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  data: AdminExportData,
  rows: AdminExportReservation[],
  reportName: string,
  sessionText: string,
  includeSession = false,
) {
  const sheet = workbook.addWorksheet(name.slice(0, 31));
  const columns = includeSession ? paymentColumns : listColumns;
  const lastColumn = includeSession ? "I" : "H";
  const validRows = activeRows(rows);
  const orderedRows = includeSession
    ? [...rows].sort((a, b) => a.depositorName.localeCompare(b.depositorName, "ko"))
    : rows;
  const extra = `1인 관람료: ${data.ticketPrice === null ? "-" : `${data.ticketPrice.toLocaleString("ko-KR")}원`}`;
  addDocumentHeader(sheet, data, reportName, sessionText, lastColumn, extra);
  setColumnWidths(sheet, columns);
  addTableHeader(sheet, columns.map((column) => column.header));
  if (orderedRows.length === 0) addEmptyNotice(sheet, lastColumn);
  orderedRows.forEach((item, index) => {
    const itemSession = data.sessions.find((session) => session.sessionNumber === item.sessionNumber);
    const values = includeSession
      ? [index + 1, itemSession ? sessionTimeCompact(itemSession) : text(item.sessionLabel), text(item.reserverName), text(item.reserverPhone), text(item.depositorName), item.quantity, item.totalPrice, statusLabels[item.status] ?? text(item.status), text(item.note)]
      : [index + 1, text(item.reserverName), text(item.reserverPhone), text(item.depositorName), item.quantity, item.totalPrice, statusLabels[item.status] ?? text(item.status), text(item.note)];
    const row = sheet.addRow(values);
    const phoneColumn = includeSession ? 4 : 3;
    const quantityColumn = includeSession ? 6 : 5;
    const amountColumn = includeSession ? 7 : 6;
    row.getCell(phoneColumn).numFmt = "@";
    row.getCell(quantityColumn).numFmt = "0";
    row.getCell(amountColumn).numFmt = "#,##0";
    row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(quantityColumn).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(includeSession ? 8 : 7).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(amountColumn).alignment = { horizontal: "right", vertical: "middle" };
    row.height = 23;
  });
  addTotals(sheet, sheet.rowCount + 1, validRows.length, people(validRows), amount(validRows), includeSession);
  styleSheet(sheet, sheet.rowCount, lastColumn);
  return sheet;
}

function addCheckInSheet(workbook: ExcelJS.Workbook, data: AdminExportData, session: AdminExportSession, rows: AdminExportReservation[]) {
  const sheet = workbook.addWorksheet(`${session.sessionNumber}회차 입장 확인용`);
  const lastColumn = "G";
  const validRows = paidRows(rows).sort((a, b) => a.reserverName.localeCompare(b.reserverName, "ko"));
  addDocumentHeader(sheet, data, "입장 확인용 명단", sessionTime(session), lastColumn, `1인 관람료: ${data.ticketPrice === null ? "-" : `${data.ticketPrice.toLocaleString("ko-KR")}원`}`);
  const headers = ["순번", "예매자명", "연락처 뒷자리", "예매 인원", "실제 입장 인원", "입장 확인", "비고"];
  setColumnWidths(sheet, [
    { key: "number", width: 8 }, { key: "name", width: 18 }, { key: "phone", width: 16 },
    { key: "quantity", width: 13 }, { key: "count", width: 18 }, { key: "checked", width: 14 }, { key: "note", width: 24 },
  ]);
  addTableHeader(sheet, headers);
  if (validRows.length === 0) addEmptyNotice(sheet, lastColumn);
  validRows.forEach((item, index) => {
    const row = sheet.addRow([index + 1, text(item.reserverName), text(item.reserverPhone).slice(-4), item.quantity, "", "□", text(item.note)]);
    row.getCell(4).numFmt = "0";
    row.height = 32;
  });
  const totalRow = sheet.addRow(["총 예매 인원", "", "", people(validRows), "", "", ""]);
  totalRow.font = { name: "맑은 고딕", size: 10, bold: true };
  totalRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F3F3" } };
  const staffRow = sheet.addRow(["현장 담당자", "", "", "", "", "", ""]);
  staffRow.height = 30;
  styleSheet(sheet, sheet.rowCount, lastColumn);
  return sheet;
}

function uniqueSheetName(workbook: ExcelJS.Workbook, base: string) {
  const clean = base.replace(/[\\/*?:[\]]/g, " ").slice(0, 31) || "회차";
  let name = clean;
  let index = 2;
  while (workbook.getWorksheet(name)) {
    name = `${clean.slice(0, 28)}-${index}`;
    index += 1;
  }
  return name;
}

function addSummarySection(sheet: Worksheet, rowNumber: number, title: string, lastColumn = "F") {
  sheet.mergeCells(`A${rowNumber}:${lastColumn}${rowNumber}`);
  const cell = sheet.getCell(`A${rowNumber}`);
  cell.value = title;
  cell.font = { name: "맑은 고딕", size: 11, bold: true };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCDCDC" } };
  sheet.getRow(rowNumber).height = 22;
}

export async function buildAdminWorkbook(data: AdminExportData, filteredRows: AdminExportReservation[]) {
  const workbook: Workbook = new ExcelJS.Workbook();
  workbook.creator = "극단 우아 관리자";
  workbook.created = new Date();
  workbook.modified = new Date();
  workbook.properties.date1904 = false;

  const summary = workbook.addWorksheet("전체 운영 현황");
  addDocumentHeader(summary, data, "전체 운영 현황", allSessionTimes(data), "F");
  setColumnWidths(summary, [
    { key: "label", width: 28 }, { key: "capacity", width: 14 }, { key: "reservations", width: 14 },
    { key: "people", width: 14 }, { key: "remaining", width: 14 }, { key: "amount", width: 22 },
  ]);
  addSummarySection(summary, 6, "전체 정원 · 예매 인원 · 잔여 정원");
  summary.getRow(7).values = ["항목", "전체 정원", "예매 건수", "예매 인원", "잔여 정원", "금액"];
  const allActive = activeRows(data.reservations);
  const totalCapacity = data.sessions.reduce((sum, session) => sum + (session.capacity ?? 0), 0);
  summary.addRow(["전체", totalCapacity, data.reservations.length, people(allActive), Math.max(totalCapacity - people(allActive), 0), amount(allActive)]);
  addSummarySection(summary, 9, "회차별 현황");
  summary.getRow(10).values = ["회차", "정원", "예매 건수", "예매 인원", "잔여 정원", "입금 확정 인원"];
  data.sessions.forEach((session) => {
    const sessionRows = data.reservations.filter((row) => row.sessionNumber === session.sessionNumber);
    const active = activeRows(sessionRows);
    summary.addRow([sessionTime(session), session.capacity ?? 0, sessionRows.length, people(active), Math.max((session.capacity ?? 0) - people(active), 0), people(paidRows(sessionRows))]);
  });
  const pending = data.reservations.filter((row) => row.status === "PENDING_PAYMENT");
  const paid = paidRows(data.reservations);
  addSummarySection(summary, 12 + data.sessions.length, "입금 현황");
  summary.getRow(13 + data.sessions.length).values = ["구분", "건수", "인원", "금액", "", ""];
  summary.addRow(["입금 대기", pending.length, people(pending), amount(pending), "", ""]);
  summary.addRow(["입금 완료", paid.length, people(paid), amount(paid), "", ""]);
  styleSheet(summary, summary.rowCount, "F", "1:10");

  for (const session of data.sessions) {
    const rows = filteredRows.filter((row) => row.sessionNumber === session.sessionNumber);
    addListSheet(workbook, uniqueSheetName(workbook, `${session.sessionNumber}회차 예매 명단`), data, rows, `${sessionTime(session)} 예매 명단`, sessionTime(session));
  }
  addListSheet(workbook, "입금 대기", data, filteredRows.filter((row) => row.status === "PENDING_PAYMENT"), "입금 대기 명단", allSessionTimes(data), true);
  addListSheet(workbook, "입금 완료", data, paidRows(filteredRows), "입금 완료 명단", allSessionTimes(data), true);
  for (const session of data.sessions) {
    addCheckInSheet(workbook, data, session, filteredRows.filter((row) => row.sessionNumber === session.sessionNumber));
  }

  return workbook.xlsx.writeBuffer();
}

export async function buildAdminCancellationWorkbook(data: AdminExportData, rows: AdminExportReservation[]) {
  const workbook: Workbook = new ExcelJS.Workbook();
  workbook.creator = "극단 우아 관리자";
  workbook.created = new Date();
  workbook.modified = new Date();
  const sheet = workbook.addWorksheet("취소 내역");
  const lastColumn = "J";
  addDocumentHeader(sheet, data, "취소 내역", allSessionTimes(data), lastColumn, "환불 완료 금액을 의미하지 않음");
  setColumnWidths(sheet, [
    { key: "createdAt", width: 18 }, { key: "session", width: 18 }, { key: "name", width: 17 }, { key: "phone", width: 17 },
    { key: "depositor", width: 17 }, { key: "quantity", width: 9 }, { key: "amount", width: 14 }, { key: "cancelledAt", width: 18 },
    { key: "actor", width: 14 }, { key: "note", width: 26 },
  ]);
  addTableHeader(sheet, ["최초 신청일", "공연 회차", "예매자명", "연락처", "입금자명", "매수", "기존 예매 금액", "취소 처리 시각", "처리 주체", "비고"]);
  const orderedRows = [...rows].sort((a, b) => (a.cancelledAt ?? "").localeCompare(b.cancelledAt ?? ""));
  if (!orderedRows.length) addEmptyNotice(sheet, lastColumn);
  orderedRows.forEach((item) => {
    const actor = item.cancellationActor === "ORGANIZER" ? `관리자${item.cancellationProcessor ? ` · ${item.cancellationProcessor}` : ""}` : item.cancellationActor === "AUDIENCE" ? "관객" : "";
    const row = sheet.addRow([formatDate(item.createdAt), text(item.sessionLabel), text(item.reserverName), text(item.reserverPhone), text(item.depositorName), item.quantity, item.totalPrice, formatDate(item.cancelledAt ?? null), actor, text(item.cancellationReason ?? item.note)]);
    row.getCell(4).numFmt = "@";
    row.getCell(6).numFmt = "0";
    row.getCell(7).numFmt = "#,##0";
    row.getCell(7).alignment = { horizontal: "right", vertical: "middle" };
    row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };
    row.height = 23;
  });
  const total = sheet.addRow([`취소 합계 (${orderedRows.length}건)`, "", "", "", "", people(orderedRows), amount(orderedRows), "", "", "원래 예매 금액 기준"]);
  total.font = { name: "맑은 고딕", size: 10, bold: true };
  total.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F3F3" } };
  total.getCell(6).numFmt = "0";
  total.getCell(7).numFmt = "#,##0";
  styleSheet(sheet, sheet.rowCount, lastColumn);
  return workbook.xlsx.writeBuffer();
}
