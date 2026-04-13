import { logoutAPI } from "./api";

// ─── Auth state ───────────────────────────────────────────────────────────────

export const isAuthenticated = () => !!localStorage.getItem("is_logged_in");

// ─── Pending verification (set right after signup, cleared after OTP verified) ─

export const setPendingVerification = (email) => {
  if (email) sessionStorage.setItem("pending_verification_email", email);
  else       sessionStorage.removeItem("pending_verification_email");
};

export const getPendingVerification = () =>
  sessionStorage.getItem("pending_verification_email");

export const clearPendingVerification = () =>
  sessionStorage.removeItem("pending_verification_email");

// ─── Logout ───────────────────────────────────────────────────────────────────

export const logout = async () => {
  try { await logoutAPI(); } catch { /* ignore */ }
  localStorage.removeItem("is_logged_in");
  clearPendingVerification();
  sessionStorage.clear();
  window.location.href = "/login";
};