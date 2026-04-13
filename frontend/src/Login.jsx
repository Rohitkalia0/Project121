import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { loginAPI, getSettingAPI, sendOtpAPI } from "./api";
import { isAuthenticated, setPendingVerification } from "./auth";
import { useUser } from "./UserContext";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ─── Shared UI ────────────────────────────────────────────────────────────────

function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, []);
  const styles = {
    success: "bg-green-50 border-green-200 text-green-700",
    error:   "bg-red-50 border-red-200 text-red-700",
  };
  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${styles[type]}`}>
      {message}
    </div>
  );
}

const EyeOpen = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

const EyeClosed = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.477 0-8.268-2.943-9.542-7a9.956 9.956 0 012.223-3.592M6.53 6.533A9.956 9.956 0 0112 5c4.477 0 8.268 2.943 9.542 7a9.973 9.973 0 01-4.073 5.267M15 12a3 3 0 01-3 3m0 0a3 3 0 01-2.83-2M3 3l18 18" />
  </svg>
);

const Spinner = ({ small } = {}) => (
  <svg className={`${small ? "w-3 h-3" : "w-4 h-4"} animate-spin`} viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
  </svg>
);

// ─── Component ────────────────────────────────────────────────────────────────

export default function Login() {
  const navigate       = useNavigate();
  const [params]       = useSearchParams();
  const { fetchUser }  = useUser();

  const [form, setForm]             = useState({ email: "", password: "" });
  const [errors, setErrors]         = useState({});
  const [touched, setTouched]       = useState({});
  const [showPw, setShowPw]         = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [retrying, setRetrying]     = useState(false);
  const [toast, setToast]           = useState(null);

  // Unverified-email state — shown as an inline warning banner
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [sendingOtp, setSendingOtp]           = useState(false);

  const emailOk = EMAIL_REGEX.test(form.email);

  const emailBorder = () => {
    if (!touched.email || !form.email) return "border-gray-200 focus:border-blue-400";
    return emailOk ? "border-green-400 focus:border-green-500" : "border-red-400 focus:border-red-500";
  };

  // Redirect already-authenticated users
  useEffect(() => {
    if (isAuthenticated()) navigate("/morning-checkin", { replace: true });
  }, []);

  // Success toasts from other pages
  useEffect(() => {
    if (params.get("verified") === "1")
      setToast({ message: "Email verified! You can now log in.", type: "success" });
    if (params.get("reset") === "1")
      setToast({ message: "Password reset successful! Please log in.", type: "success" });
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(p   => ({ ...p, [name]: value }));
    setTouched(p => ({ ...p, [name]: true }));
    setErrors(p  => ({ ...p, [name]: "" }));
    setUnverifiedEmail(""); // clear banner on any keystroke
  };

  // ── Login attempt ─────────────────────────────────────────────────────────

  const attemptLogin = async () => {
    await loginAPI(form);
    localStorage.setItem("is_logged_in", "true");
    await fetchUser();
    try {
      await getSettingAPI();
      navigate("/morning-checkin", { replace: true });
    } catch {
      navigate("/onboarding", { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setUnverifiedEmail("");

    // Client-side validation
    const errs = {};
    if (!form.email)          errs.email    = "Email is required";
    else if (!emailOk)        errs.email    = "Enter a valid email address";
    if (!form.password)       errs.password = "Password is required";
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      await attemptLogin();
    } catch (err) {
      // ── Unverified account — hard block ──────────────────────────────────
      // Backend returns 403 with message "EMAIL_NOT_VERIFIED"
      if (err.message === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(form.email);
        return; // do not proceed with login
      }

      // ── Render cold-start retry ───────────────────────────────────────────
      if (err instanceof TypeError) {
        setRetrying(true);
        try {
          await new Promise(r => setTimeout(r, 3000));
          await attemptLogin();
        } catch (retryErr) {
          setErrors({ password: retryErr instanceof TypeError ? "Could not reach server. Please try again." : retryErr.message || "Invalid credentials" });
        } finally {
          setRetrying(false);
        }
      } else {
        setErrors({ password: err.message || "Invalid email or password" });
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ── Send OTP and go to verify page ───────────────────────────────────────

  const handleVerifyNow = async () => {
    setSendingOtp(true);
    try {
      await sendOtpAPI(unverifiedEmail);
      setPendingVerification(unverifiedEmail);
      navigate("/verify-email");
    } catch (err) {
      setToast({ message: err.message || "Failed to send OTP. Please try again.", type: "error" });
    } finally {
      setSendingOtp(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center font-sans"
      style={{ background: "linear-gradient(135deg,#eff6ff 0%,#f8fafc 50%,#f0f9ff 100%)" }}>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 w-full max-w-md mx-4">

        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-6 h-6">
              <path d="M15 75 L15 45 L32 57 L50 28 L68 42 L85 22" stroke="white" strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <h1 className="text-gray-800 font-bold text-base leading-tight">Daily Growth OS</h1>
            <p className="text-gray-400 text-xs">Your personal OS</p>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-gray-800 mb-1">Welcome Back!</h2>
        <p className="text-gray-400 text-sm mb-8">Login to continue your growth journey.</p>

        {/* ── Unverified email banner ─────────────────────────────────────── */}
        {unverifiedEmail && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200">
            <div className="flex items-start gap-2 mb-2">
              <svg className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <div>
                <p className="text-amber-800 text-sm font-semibold">Email not verified</p>
                <p className="text-amber-700 text-xs mt-0.5">
                  Please verify <span className="font-semibold">{unverifiedEmail}</span> before logging in.
                </p>
              </div>
            </div>
            <button
              onClick={handleVerifyNow}
              disabled={sendingOtp}
              className="flex items-center gap-1.5 text-xs font-semibold text-white bg-amber-500 hover:bg-amber-600 disabled:opacity-60 px-3 py-1.5 rounded-lg transition"
            >
              {sendingOtp && <Spinner small />}
              {sendingOtp ? "Sending OTP…" : "Verify email now →"}
            </button>
          </div>
        )}

        {/* ── Form ───────────────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">Email</label>
            <input
              type="email" name="email" value={form.email} onChange={handleChange}
              onBlur={() => setTouched(p => ({ ...p, email: true }))}
              placeholder="Enter your email" autoComplete="email"
              className={`w-full p-3 rounded-xl bg-gray-50 outline-none border-2 transition-colors text-sm ${emailBorder()}`}
            />
            {touched.email && !emailOk && form.email.length > 0 &&
              <p className="text-red-500 text-xs mt-1">Enter a valid email address</p>}
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-gray-600">Password</label>
              <Link to="/forgot-password" className="text-xs text-blue-600 font-medium hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"} name="password" value={form.password}
                onChange={handleChange}
                onBlur={() => setTouched(p => ({ ...p, password: true }))}
                placeholder="Enter your password" autoComplete="current-password"
                className="w-full p-3 pr-10 bg-gray-50 rounded-xl outline-none border-2 border-gray-200 focus:border-blue-400 transition-colors text-sm"
              />
              <button type="button" tabIndex={-1} onClick={() => setShowPw(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPw ? <EyeOpen /> : <EyeClosed />}
              </button>
            </div>
            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
          </div>

          <button type="submit" disabled={submitting}
            className={`w-full p-3 rounded-xl font-medium text-sm transition shadow-sm mt-2 flex items-center justify-center gap-2
              ${submitting ? "bg-blue-400 cursor-not-allowed text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}>
            {submitting && <Spinner />}
            {retrying ? "Server waking up, retrying…" : submitting ? "Logging in…" : "Login"}
          </button>
        </form>

        <p className="mt-5 text-sm text-center text-gray-500">
          Don't have an account?{" "}
          <Link to="/signup" className="text-blue-600 font-medium hover:underline">Sign Up</Link>
        </p>
      </div>
    </div>
  );
}