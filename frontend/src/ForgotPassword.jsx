import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  forgotPasswordSendOtpAPI,
  forgotPasswordVerifyOtpAPI,
  forgotPasswordResetAPI,
} from "./api";

const EMAIL_REGEX    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

// ─── Shared UI ────────────────────────────────────────────────────────────────

function Toast({ message, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, []);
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

const Spinner = () => (
  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
  </svg>
);

const Logo = () => (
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
);

// ─── Step indicator ───────────────────────────────────────────────────────────

function Steps({ current }) {
  const labels = ["Email", "Verify", "Reset"];
  return (
    <div className="flex items-center gap-1 mb-8">
      {labels.map((label, i) => {
        const n    = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <div key={label} className="flex items-center gap-1">
            <div className="flex items-center gap-1.5">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold
                ${done   ? "bg-green-500 text-white"
                : active ? "bg-blue-600 text-white"
                :          "bg-gray-100 text-gray-400"}`}>
                {done
                  ? <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  : n}
              </div>
              <span className={`text-xs font-medium
                ${done ? "text-green-600" : active ? "text-gray-700" : "text-gray-400"}`}>
                {label}
              </span>
            </div>
            {i < labels.length - 1 && (
              <div className={`w-8 h-px mx-1 ${done ? "bg-green-400" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Step 1 — Email ───────────────────────────────────────────────────────────

function EmailStep({ onNext }) {
  const [email, setEmail]       = useState("");
  const [touched, setTouched]   = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const ok = EMAIL_REGEX.test(email);

  const border = () => {
    if (!touched || !email) return "border-gray-200 focus:border-blue-400";
    return ok ? "border-green-400 focus:border-green-500" : "border-red-400 focus:border-red-500";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!email)  { setError("Email is required"); return; }
    if (!ok)     { setError("Enter a valid email address"); return; }

    setLoading(true);
    try {
      await forgotPasswordSendOtpAPI(email);
      onNext(email);
    } catch (err) {
      setError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 className="text-2xl font-bold text-gray-800 mb-1">Forgot password?</h2>
      <p className="text-gray-400 text-sm mb-8">We'll send a verification code to your email.</p>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1.5">Email address</label>
          <input
            type="email" value={email}
            onChange={e => { setEmail(e.target.value); setTouched(true); setError(""); }}
            onBlur={() => setTouched(true)}
            placeholder="Enter your registered email" autoComplete="email"
            className={`w-full p-3 rounded-xl bg-gray-50 outline-none border-2 transition-colors text-sm ${border()}`}
          />
          {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
        </div>

        <button type="submit" disabled={loading}
          className={`w-full p-3 rounded-xl font-medium text-sm transition shadow-sm flex items-center justify-center gap-2
            ${loading ? "bg-blue-400 cursor-not-allowed text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}>
          {loading && <Spinner />}
          {loading ? "Sending…" : "Send verification code"}
        </button>
      </form>

      <p className="mt-6 text-sm text-center">
        <Link to="/login" className="text-blue-600 font-medium hover:underline">← Back to login</Link>
      </p>
    </>
  );
}

// ─── Step 2 — OTP ─────────────────────────────────────────────────────────────

function OTPStep({ email, onNext }) {
  const inputRefs = useRef([]);
  const [otp, setOtp]             = useState(["", "", "", "", "", ""]);
  const [error, setError]         = useState("");
  const [loading, setLoading]     = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown]   = useState(60);

  useEffect(() => { inputRefs.current[0]?.focus(); }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp]; next[i] = val.slice(-1); setOtp(next); setError("");
    if (val && i < 5) inputRefs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) inputRefs.current[i - 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    const next = Array(6).fill("").map((_, i) => digits[i] || "");
    setOtp(next);
    const firstEmpty = next.findIndex(v => !v);
    inputRefs.current[firstEmpty === -1 ? 5 : firstEmpty]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length < 6) { setError("Please enter all 6 digits."); return; }
    setLoading(true);
    try {
      const res = await forgotPasswordVerifyOtpAPI(email, code);
      onNext(res?.data?.reset_token || code);
    } catch (err) {
      setError(err.message || "Invalid or expired OTP.");
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError("");
    try {
      await forgotPasswordSendOtpAPI(email);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
      setCooldown(60);
    } catch (err) {
      setError(err.message || "Failed to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <h2 className="text-2xl font-bold text-gray-800 mb-1">Check your email</h2>
      <p className="text-gray-400 text-sm mb-1">Verification code sent to</p>
      <p className="text-sm font-semibold text-gray-700 mb-7">{email}</p>

      <div className="flex gap-2.5 justify-center mb-5" onPaste={handlePaste}>
        {otp.map((digit, i) => (
          <input key={i} ref={el => inputRefs.current[i] = el}
            type="text" inputMode="numeric" maxLength={1} value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            className={`w-11 h-12 text-center text-xl font-bold rounded-xl bg-gray-50 outline-none border-2 transition-colors
              ${error ? "border-red-400 bg-red-50" : digit ? "border-blue-400 bg-blue-50" : "border-gray-200 focus:border-blue-400"}`}
          />
        ))}
      </div>

      {error && <p className="text-red-500 text-xs text-center mb-4">{error}</p>}

      <button onClick={handleVerify} disabled={loading}
        className={`w-full p-3 rounded-xl font-medium text-sm transition shadow-sm flex items-center justify-center gap-2
          ${loading ? "bg-blue-400 cursor-not-allowed text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}>
        {loading && <Spinner />}
        {loading ? "Verifying…" : "Verify code"}
      </button>

      <p className="mt-4 text-sm text-center text-gray-500">
        Didn't get it?{" "}
        {cooldown > 0
          ? <span className="text-gray-400">Resend in {cooldown}s</span>
          : <button onClick={handleResend} disabled={resending}
              className="text-blue-600 font-medium hover:underline disabled:opacity-50">
              {resending ? "Sending…" : "Resend code"}
            </button>
        }
      </p>
    </>
  );
}

// ─── Step 3 — New password ────────────────────────────────────────────────────

function NewPasswordStep({ email, resetToken, onDone }) {
  const [form, setForm]         = useState({ password: "", confirm: "" });
  const [errors, setErrors]     = useState({});
  const [touched, setTouched]   = useState({});
  const [showPw, setShowPw]     = useState(false);
  const [showCf, setShowCf]     = useState(false);
  const [loading, setLoading]   = useState(false);

  const pwOk  = PASSWORD_REGEX.test(form.password);
  const cfOk  = form.confirm.length > 0 && form.confirm === form.password;
  const cfBad = form.confirm.length > 0 && form.confirm !== form.password;

  const border = (field) => {
    if (!touched[field]) return "border-gray-200 focus:border-blue-400";
    if (field === "password") return pwOk ? "border-green-400 focus:border-green-500" : "border-red-400 focus:border-red-500";
    if (field === "confirm")  {
      if (cfOk)  return "border-green-400 focus:border-green-500";
      if (cfBad) return "border-red-400 focus:border-red-500";
    }
    return "border-gray-200 focus:border-blue-400";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(p   => ({ ...p, [name]: value }));
    setTouched(p => ({ ...p, [name]: true }));
    setErrors(p  => ({ ...p, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ password: true, confirm: true });

    const errs = {};
    if (!form.password)                              errs.password = "Password is required";
    else if (!pwOk)                                  errs.password = "Must be 8+ chars with uppercase, lowercase, number & special character (@$!%*?&)";
    if (!form.confirm)                               errs.confirm  = "Please confirm your password";
    else if (form.password !== form.confirm)         errs.confirm  = "Passwords do not match";
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      await forgotPasswordResetAPI(email, resetToken, form.password);
      onDone();
    } catch (err) {
      setErrors({ password: err.message || "Failed to reset password. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 className="text-2xl font-bold text-gray-800 mb-1">Set new password</h2>
      <p className="text-gray-400 text-sm mb-8">Choose a strong password for your account.</p>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1.5">New password</label>
          <div className="relative">
            <input type={showPw ? "text" : "password"} name="password" value={form.password}
              onChange={handleChange} onBlur={() => setTouched(p => ({ ...p, password: true }))}
              placeholder="Enter new password" autoComplete="new-password"
              className={`w-full p-3 pr-10 rounded-xl bg-gray-50 outline-none border-2 transition-colors text-sm ${border("password")}`} />
            <button type="button" tabIndex={-1} onClick={() => setShowPw(p => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              {showPw ? <EyeOpen /> : <EyeClosed />}
            </button>
          </div>
          {touched.password && !pwOk && form.password.length > 0 &&
            <p className="text-red-500 text-xs mt-1">Must include uppercase, lowercase, number & special character (@$!%*?&), 8+ chars</p>}
          {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1.5">Confirm new password</label>
          <div className="relative">
            <input type={showCf ? "text" : "password"} name="confirm" value={form.confirm}
              onChange={handleChange} onBlur={() => setTouched(p => ({ ...p, confirm: true }))}
              placeholder="Re-enter new password" autoComplete="new-password"
              className={`w-full p-3 pr-10 rounded-xl bg-gray-50 outline-none border-2 transition-colors text-sm ${border("confirm")}`} />
            <button type="button" tabIndex={-1} onClick={() => setShowCf(p => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              {showCf ? <EyeOpen /> : <EyeClosed />}
            </button>
          </div>
          {touched.confirm && cfBad && <p className="text-red-500 text-xs mt-1">Passwords do not match</p>}
          {touched.confirm && cfOk  && <p className="text-green-600 text-xs mt-1">✓ Passwords match</p>}
          {errors.confirm && <p className="text-red-500 text-xs mt-1">{errors.confirm}</p>}
        </div>

        <button type="submit" disabled={loading}
          className={`w-full p-3 rounded-xl font-medium text-sm transition shadow-sm mt-1 flex items-center justify-center gap-2
            ${loading ? "bg-blue-400 cursor-not-allowed text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}>
          {loading && <Spinner />}
          {loading ? "Resetting…" : "Reset password"}
        </button>
      </form>
    </>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep]           = useState(1);
  const [email, setEmail]         = useState("");
  const [resetToken, setResetToken] = useState("");
  const [toast, setToast]         = useState(null);

  return (
    <div className="min-h-screen flex items-center justify-center font-sans py-10"
      style={{ background: "linear-gradient(135deg,#eff6ff 0%,#f8fafc 50%,#f0f9ff 100%)" }}>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 w-full max-w-md mx-4">
        <Logo />
        <Steps current={step} />

        {step === 1 && (
          <EmailStep onNext={(e) => { setEmail(e); setToast({ message: "OTP sent to your email!", type: "success" }); setStep(2); }} />
        )}
        {step === 2 && (
          <OTPStep email={email} onNext={(token) => { setResetToken(token); setStep(3); }} />
        )}
        {step === 3 && (
          <NewPasswordStep
            email={email}
            resetToken={resetToken}
            onDone={() => {
              setToast({ message: "Password reset successful!", type: "success" });
              setTimeout(() => navigate("/login?reset=1", { replace: true }), 1500);
            }}
          />
        )}
      </div>
    </div>
  );
}