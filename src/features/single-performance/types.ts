export type ReservationType = "FIRST_COME" | "SEAT_SELECTION";

export type PricingPolicy = "PAID" | "FREE" | "TBD";

export type SessionStatus = "OPEN" | "CLOSED" | "CANCELLED";

export type ReservationStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CANCELLED"
  | "WAITLISTED";

export type PerformanceThemeTokens = {
  bgPage: string;
  bgSurface: string;
  bgSubtle: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentText: string;
  border: string;
  radiusCard: string;
  radiusControl: string;
};

export type PerformanceThemePreset = {
  id: string;
  name: string;
  description: string;
  tokens: PerformanceThemeTokens;
};

export type PerformanceSession = {
  id: string;
  sessionNumber: number;
  dateLabel: string;
  timeLabel: string;
  label: string;
  startsAt: string;
  endsAt?: string;
  cancelDeadlineAt: string;
  totalCapacity?: number;
  remainingCount?: number;
  occupiedSeatIds: string[];
  status: SessionStatus;
};

export type TicketTypeOption = {
  id: string;
  name: string;
  price: number;
};

export type SeatOption = {
  id: string;
  label: string;
  layoutRow: number;
  layoutColumn: number;
  isActive: boolean;
};

export type SinglePerformanceData = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  organizationName: string;
  genre: string;
  venue?: string;
  runtimeMinutes?: number;
  posterImageUrl: string;
  posterAlt: string;
  description: string;
  synopsis?: string[];
  projectNote?: string[];
  noticeItems: string[];
  credits?: string[];
  reservationType: ReservationType;
  pricingPolicy: PricingPolicy;
  baseTicketPrice?: number;
  maxTicketsPerPerson?: number;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  inquiryContact?: string;
  reservationOpen?: boolean;
  themeOverrides?: Partial<PerformanceThemeTokens>;
  sessions: PerformanceSession[];
  ticketTypes: TicketTypeOption[];
  seats: SeatOption[];
};

export type LiveReservationReceipt = {
  id: string;
  sessionLabel: string;
  quantity: number;
  totalPrice: number;
  reserverName: string;
  reserverPhone: string;
  depositorName: string;
  status: string;
  createdAt: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  depositDeadlineAt: string | null;
};

export type PreviewTicketItem = {
  number: number;
  seatLabel: string | null;
  checkedInAt: string | null;
};

export type PreviewReservationRecord = {
  id: string;
  sessionId: string;
  sessionLabel: string;
  reserverName: string;
  reserverPhone: string;
  depositorName: string;
  ticketTypeName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  seatLabels: string[];
  requestNote: string;
  status: ReservationStatus;
  reservationCode: string | null;
  createdAt: string;
  checkedInAt: string | null;
  tickets: PreviewTicketItem[];
};

export type BookingDraftInput = {
  sessionId: string;
  sessionLabel: string;
  reservationType: ReservationType;
  pricingPolicy: PricingPolicy;
  ticketTypeId: string;
  ticketTypeName: string;
  unitPrice: number;
  quantity: number;
  seatLabels: string[];
  totalPrice: number;
  reserverName: string;
  reserverPhone: string;
  depositorName: string;
  lookupPassword: string;
  privacyConsent: boolean;
  requestNote: string;
  submittedAt: string;
};
