const BASE_URL = import.meta.env.VITE_API_BASE_URL ||
  ((window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
    ? "http://127.0.0.1:8002/api/v1"
    : "https://full-project-9w4o.onrender.com/api/v1");

const jsonHeaders = { "Content-Type": "application/json" };

const handleResponse = async (res) => {
  let data;
  try {
    data = await res.json();
  } catch (parseError) {
    const message = res.statusText || "Something went wrong";
    throw new Error(message);
  }

  if (!res.ok) {
    console.error("API ERROR:", data);
    const message = data?.message || data?.detail || res.statusText || "Something went wrong";
    throw new Error(message);
  }
  return data;
};

// ─── Token refresh ────────────────────────────────────────────────────────────

let refreshPromise = null;

const refreshTokens = async () => {
  const res = await fetch(`${BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Refresh failed");
};

const ensureFreshToken = () => {
  if (!refreshPromise) {
    refreshPromise = refreshTokens().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
};

// Authenticated fetch — retries once on 401 after refreshing tokens
const authFetch = async (url, options = {}) => {
  options.credentials = "include";
  let res = await fetch(url, options);
  if (res.status === 401) {
    try {
      await ensureFreshToken();
      res = await fetch(url, options);
    } catch {
      localStorage.removeItem("is_logged_in");
      window.location.href = "/login";
      throw new Error("Session expired");
    }
  }
  return res;
};

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const signupAPI = async (payload) => {
  const res = await fetch(`${BASE_URL}/auth/signup`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const loginAPI = async (payload) => {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: jsonHeaders,
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const logoutAPI = async () => {
  const res = await fetch(`${BASE_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
  return handleResponse(res);
};

// ─── OTP ──────────────────────────────────────────────────────────────────────

export const sendOtpAPI = async (email) => {
  const res = await fetch(`${BASE_URL}/otp/send`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ email }),
  });
  return handleResponse(res);
};

export const verifyOtpAPI = async (email, otp) => {
  const res = await fetch(`${BASE_URL}/otp/verify`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ email, otp }),
  });
  return handleResponse(res);
};

// ─── Forgot password ──────────────────────────────────────────────────────────

export const forgotPasswordSendOtpAPI = async (email) => {
  const res = await fetch(`${BASE_URL}/auth/forgot-password/send-otp`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ email }),
  });
  return handleResponse(res);
};

export const forgotPasswordVerifyOtpAPI = async (email, otp) => {
  const res = await fetch(`${BASE_URL}/auth/forgot-password/verify`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ email, otp }),
  });
  return handleResponse(res);
};

export const forgotPasswordResetAPI = async (email, reset_token, new_password) => {
  const res = await fetch(`${BASE_URL}/auth/forgot-password/reset`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ email, reset_token, new_password }),
  });
  return handleResponse(res);
};

// ─── User ─────────────────────────────────────────────────────────────────────

export const getUserAPI = async () => {
  const res = await authFetch(`${BASE_URL}/users/me`);
  return handleResponse(res);
};

export const updateUserAPI = async (payload) => {
  const res = await authFetch(`${BASE_URL}/users`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const uploadPhotoAPI = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await authFetch(`${BASE_URL}/users/profile-picture`, {
    method: "PATCH",
    body: formData,
  });
  return handleResponse(res);
};

export const removePhotoAPI = async () => {
  const res = await authFetch(`${BASE_URL}/users/profile-picture`, {
    method: "DELETE",
  });
  return handleResponse(res);
};

// ─── Settings ─────────────────────────────────────────────────────────────────

export const createSettingAPI = async (payload) => {
  const res = await authFetch(`${BASE_URL}/settings`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const getSettingAPI = async () => {
  const res = await authFetch(`${BASE_URL}/settings`);
  return handleResponse(res);
};

export const updateSettingAPI = async (payload) => {
  const res = await authFetch(`${BASE_URL}/settings`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

// ─── Morning ──────────────────────────────────────────────────────────────────

export const createMorningAPI = async (payload) => {
  const res = await authFetch(`${BASE_URL}/morning`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const getMorningAPI = async (date) => {
  const res = await authFetch(`${BASE_URL}/morning/${date}`);
  return handleResponse(res);
};

export const updateMorningAPI = async (checkinId, payload) => {
  const res = await authFetch(`${BASE_URL}/morning/${checkinId}`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const addActivityAPI = async (checkinId, payload) => {
  const res = await authFetch(`${BASE_URL}/morning/activity/${checkinId}`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const deleteActivityAPI = async (activityId) => {
  const res = await authFetch(`${BASE_URL}/morning/activity/${activityId}`, {
    method: "DELETE",
  });
  return handleResponse(res);
};

// ─── Evening ──────────────────────────────────────────────────────────────────

export const createEveningAPI = async (payload) => {
  const res = await authFetch(`${BASE_URL}/evening`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const getEveningAPI = async (date) => {
  const res = await authFetch(`${BASE_URL}/evening/${date}`);
  return handleResponse(res);
};

export const updateEveningAPI = async (eveningId, payload) => {
  const res = await authFetch(`${BASE_URL}/evening/${eveningId}`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

// ─── Skills ───────────────────────────────────────────────────────────────────

export const getSkillsAPI = async () => {
  const res = await authFetch(`${BASE_URL}/skills`);
  return handleResponse(res);
};

export const createSkillAPI = async (payload) => {
  const res = await authFetch(`${BASE_URL}/skills`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const getSkillByIdAPI = async (skillId) => {
  const res = await authFetch(`${BASE_URL}/skills/${skillId}`);
  return handleResponse(res);
};

export const updateSkillAPI = async (skillId, payload) => {
  const res = await authFetch(`${BASE_URL}/skills/${skillId}`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const createSkillActivitiesAPI = async (skillId, payload) => {
  const res = await authFetch(`${BASE_URL}/skills/${skillId}/activities`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const updateSkillActivitiesAPI = async (skillId, payload) => {
  const res = await authFetch(`${BASE_URL}/skills/${skillId}/activities`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const deleteSkillActivityAPI = async (skillId, activityId) => {
  const res = await authFetch(
    `${BASE_URL}/skills/${skillId}/activities/${activityId}`,
    { method: "DELETE" }
  );
  return handleResponse(res);
};