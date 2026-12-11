import type { LiveReservationReceipt } from "./types";

export type LiveBookingState = { error?: string };
export type LiveLookupState = {
  error?: string;
  receipt?: LiveReservationReceipt;
  cancelled?: boolean;
};
