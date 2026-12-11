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
};

export type AdminExportData = {
  title: string;
  eventStartAt: string;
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

const columns = [
  { header: "순번", key: "number", width: 8 },
  { header: "공연 회차", key: "session", width: 18 },
  { header: "예매자명", key: "reserverName", width: 16 },
  { header: "연락처", key: "phone", width: 18 },
  { header: "입금자명", key: "depositorName", width: 16 },
  { header: "예매 매수", key: "quantity", width: 11 },
  { header: "1인 관람료", key: "unitPrice", width: 14 },
  { header: "총 입금 예정액", key: "totalPrice", width: 16 },
  { header: "입금 상태", key: "status", width: 14 },
  { header: "예매 신청 시각", key: "createdAt", width: 21 },
  { header: "입금 확인 시각", key: "confirmedAt", width: 21 },
  { header: "비고", key: "note", width: 24 },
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

function formatSession(session: AdminExportSession): string {
  const date = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).format(new Date(session.startsAt));
  const time = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(session.startsAt));
  return `${session.sessionNumber}회차 ${date} ${time} · ${text(session.label)}`;
}

function styleSheet(sheet: Worksheet, lastRow: number, titleRows = "1:6") {
  sheet.pageSetup = {
    paperSize: 9,
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
  };
  sheet.pageSetup.printArea = `A1:${String.fromCharCode(64 + Math.min(sheet.columnCount, 26))}${Math.max(lastRow, 1)}`;
  sheet.pageSetup.printTitlesRow = titleRows;
  sheet.pageSetup.horizontalCentered = false;
  sheet.headerFooter.oddFooter = "&L극단 우아 · WOOAH ART LAB #1&C페이지 &P / &N&R출력 &D &T";
  sheet.views = [{ state: "frozen", ySplit: 6 }];
  sheet.eachRow((row) => {
    row.alignment = { vertical: "middle", wrapText: true };
    row.border = {
      top: { style: "thin", color: { argb: "FFD0D0D0" } },
      left: { style: "thin", color: { argb: "FFD0D0D0" } },
      bottom: { style: "thin", color: { argb: "FFD0D0D0" } },
      right: { style: "thin", color: { argb: "FFD0D0D0" } },
    };
  });
}

function addDocumentHeader(sheet: Worksheet, data: AdminExportData, reportName: string, sessionText = "전체 회차", lastColumn = "L") {
  sheet.mergeCells(`A1:${lastColumn}1`);
  sheet.getCell("A1").value = "프로젝트 극단 우아";
  sheet.mergeCells(`A2:${lastColumn}2`);
  sheet.getCell("A2").value = "WOOAH ART LAB #1";
  sheet.mergeCells(`A3:${lastColumn}3`);
  sheet.getCell("A3").value = `《${text(data.title)}》 · ${sessionText}`;
  sheet.mergeCells(`A4:${lastColumn}4`);
  sheet.getCell("A4").value = `공연 일시: ${formatDate(data.eventStartAt)} · 명단 종류: ${reportName}`;
  sheet.mergeCells(`A5:${lastColumn}5`);
  sheet.getCell("A5").value = `출력 시각: ${formatDate(new Date().toISOString())}`;
  for (const rowNumber of [1, 2, 3, 4, 5]) {
    const cell = sheet.getCell(`A${rowNumber}`);
    cell.font = { name: "맑은 고딕", size: rowNumber === 3 ? 14 : 10, bold: true, color: { argb: "FF111111" } };
    cell.alignment = { vertical: "middle", wrapText: true };
    sheet.getRow(rowNumber).height = rowNumber === 3 ? 26 : 20;
  }
}

function addListSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  data: AdminExportData,
  rows: AdminExportReservation[],
  reportName: string,
  sessionText = "전체 회차",
) {
  const sheet = workbook.addWorksheet(name.slice(0, 31));
  addDocumentHeader(sheet, data, reportName, sessionText);
  sheet.columns = columns;
  const header = sheet.getRow(6);
  header.values = columns.map((column) => column.header);
  header.height = 30;
  header.font = { name: "맑은 고딕", bold: true, color: { argb: "FF111111" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E7E7" } };
  header.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  rows.forEach((item, index) => {
    const row = sheet.addRow({
      number: index + 1,
      session: text(item.sessionLabel),
      reserverName: text(item.reserverName),
      phone: text(item.reserverPhone),
      depositorName: text(item.depositorName),
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
      status: statusLabels[item.status] ?? text(item.status),
      createdAt: formatDate(item.createdAt),
      confirmedAt: "",
      note: text(item.note),
    });
    row.getCell("phone").numFmt = "@";
    row.getCell("quantity").numFmt = "0";
    row.getCell("unitPrice").numFmt = "#,##0";
    row.getCell("totalPrice").numFmt = "#,##0";
    row.height = 24;
  });
  styleSheet(sheet, sheet.rowCount);
  return sheet;
}

function addCheckInSheet(workbook: ExcelJS.Workbook, data: AdminExportData, rows: AdminExportReservation[]) {
  const sheet = workbook.addWorksheet("입장 확인용");
  addDocumentHeader(sheet, data, "입장 확인용 명단", "전체 회차", "H");
  const headers = ["순번", "공연 회차", "예매자명", "연락처 뒷자리", "예매 매수", "입장 인원 수기 기록", "입장 확인", "비고"];
  sheet.columns = [
    { key: "number", width: 8 }, { key: "session", width: 18 }, { key: "name", width: 16 },
    { key: "phone", width: 16 }, { key: "quantity", width: 11 }, { key: "count", width: 20 },
    { key: "checked", width: 14 }, { key: "note", width: 24 },
  ];
  const header = sheet.getRow(6);
  header.values = headers;
  header.height = 34;
  header.font = { name: "맑은 고딕", bold: true };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E7E7" } };
  header.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  rows.forEach((item, index) => {
    const row = sheet.addRow({
      number: index + 1,
      session: text(item.sessionLabel),
      name: text(item.reserverName),
      phone: text(item.reserverPhone).slice(-4),
      quantity: item.quantity,
      count: "",
      checked: "□",
      note: text(item.note),
    });
    row.height = 32;
  });
  styleSheet(sheet, sheet.rowCount);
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

export async function buildAdminWorkbook(data: AdminExportData, filteredRows: AdminExportReservation[]) {
  const workbook: Workbook = new ExcelJS.Workbook();
  workbook.creator = "극단 우아 관리자";
  workbook.created = new Date();
  workbook.modified = new Date();
  workbook.properties.date1904 = false;

  const summary = workbook.addWorksheet("전체 현황");
  addDocumentHeader(summary, data, "전체 현황", "전체 회차", "C");
  summary.columns = [{ key: "label", width: 30 }, { key: "value", width: 18 }, { key: "detail", width: 52 }];
  summary.getRow(6).values = ["항목", "값", "산출 기준"];
  summary.getRow(6).font = { name: "맑은 고딕", bold: true };
  summary.getRow(6).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E7E7" } };
  const active = data.reservations.filter((row) => ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_IN"].includes(row.status));
  const pending = data.reservations.filter((row) => row.status === "PENDING_PAYMENT");
  const paid = data.reservations.filter((row) => ["CONFIRMED", "CHECKED_IN"].includes(row.status));
  const cancelled = data.reservations.filter((row) => row.status === "CANCELLED");
  const summaryRows: [string, number | string, string][] = [
    ["전체 예매 건수", data.reservations.length, "DB의 전체 예매 레코드 수(취소 포함)"],
    ["전체 예매 인원", active.reduce((sum, row) => sum + row.quantity, 0), "입금 대기·확정·입장 완료 인원"],
    ["전체 정원", data.sessions.reduce((sum, session) => sum + (session.capacity ?? 0), 0), "회차별 정원 합계"],
    ["입금 대기", pending.length, `건수 / ${pending.reduce((sum, row) => sum + row.totalPrice, 0).toLocaleString("ko-KR")}원`],
    ["입금 확인", paid.length, `건수 / ${paid.reduce((sum, row) => sum + row.totalPrice, 0).toLocaleString("ko-KR")}원`],
    ["취소", cancelled.length, `건수 / ${cancelled.reduce((sum, row) => sum + row.quantity, 0)}명 (환불 여부는 별도 기록 없음)`],
    ["입장 완료 인원", data.reservations.reduce((sum, row) => sum + row.checkedInCount, 0), "reservation_tickets.checked_in_at 기준"],
  ];
  data.sessions.forEach((session) => {
    const occupied = active.filter((row) => row.sessionNumber === session.sessionNumber).reduce((sum, row) => sum + row.quantity, 0);
    summaryRows.push([`${session.sessionNumber}회차 점유 인원`, occupied, `${session.label} / 잔여 ${Math.max((session.capacity ?? 0) - occupied, 0)}명`]);
  });
  summaryRows.forEach((row) => summary.addRow(row));
  styleSheet(summary, summary.rowCount);

  for (const session of data.sessions) {
    const rows = filteredRows.filter((row) => row.sessionNumber === session.sessionNumber);
    addListSheet(workbook, uniqueSheetName(workbook, `${session.sessionNumber}회차 ${formatDate(session.startsAt).slice(-5)}`), data, rows, `${session.label} 명단`, formatSession(session));
  }
  addListSheet(workbook, "입금 대기", data, filteredRows.filter((row) => row.status === "PENDING_PAYMENT"), "입금 대기 명단");
  addListSheet(workbook, "입금 완료", data, filteredRows.filter((row) => ["CONFIRMED", "CHECKED_IN"].includes(row.status)), "입금 완료 명단");
  addCheckInSheet(workbook, data, filteredRows.filter((row) => ["CONFIRMED", "CHECKED_IN"].includes(row.status)));

  return workbook.xlsx.writeBuffer();
}
