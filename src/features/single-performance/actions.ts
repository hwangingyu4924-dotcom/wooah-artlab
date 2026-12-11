"use server";

import {
  cancelLiveReservation as saveCancelLiveReservation,
  createLiveReservation as saveLiveReservation,
  lookupLiveReservation as readLiveReservation,
  updateLiveSession as saveLiveSession,
  updateLiveSettings as saveLiveSettings,
  updateSinglePerformanceDraft as saveSinglePerformanceDraft,
  type LiveBookingState,
  type LiveLookupState,
} from "./live";

export type { LiveBookingState, LiveLookupState };

export async function createLiveReservation(
  previousState: LiveBookingState,
  formData: FormData,
) {
  return saveLiveReservation(previousState, formData);
}

export async function lookupLiveReservation(
  previousState: LiveLookupState,
  formData: FormData,
) {
  return readLiveReservation(previousState, formData);
}

export async function cancelLiveReservation(
  previousState: LiveLookupState,
  formData: FormData,
) {
  return saveCancelLiveReservation(previousState, formData);
}

export async function updateLiveSettings(formData: FormData) {
  return saveLiveSettings(formData);
}

export async function updateLiveSession(formData: FormData) {
  return saveLiveSession(formData);
}

export async function updateSinglePerformanceDraft(formData: FormData) {
  return saveSinglePerformanceDraft(formData);
}
