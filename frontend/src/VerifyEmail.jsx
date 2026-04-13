import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { verifyOtpAPI, sendOtpAPI } from "./api";
import { getPendingVerification, clearPendingVerification } from "./auth";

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

export default function VerifyEmail() {
  const navigate  = useNavigate();
  // email is guaranteed to exist because VerifyEmailRoute checks it
  const email     = getPendingVerification();
  const inputRefs = useRef([]);

  const [otp, setOtp]                 = useState(["", "", "", "", "", ""]);
  const [error, setError]             = useState("");
  const [success, setSuccess]         = useState("");
  const [submitting, setSubmitting]   = useState(false);
  const [resending, setResending]     = useState(false);
  const [sendingInitial, setSendingInitial] = useState(true);
  const [cooldown, setCooldown]       = useState(0);

  // Redirect back if no pending verification email is present
  useEffect(() => {
    if (!email) {
      navigate("/signup", { replace: true });
    }
  }, [email, navigate]);

  // Focus first box on mount
  useEffect(() => { inputRefs.current[0]?.focus(); }, []);

  // Send initial OTP on mount
  useEffect(() => {
    if (!email) return;

    const sendInitialOtp = async () => {
      setSendingInitial(true);
      setError("");
      try {
        await sendOtpAPI(email);
        setCooldown(60); // Start cooldown after sending
      } catch (err) {
        setError(err.message || "Failed to send verification code. Please try resending.");
      } finally {
        setSendingInitial(false);
      }
    };
    sendInitialOtp();
  }, [email]);

  // Cooldown countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // ── OTP input handlers ────────────────────────────────────────────────────

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[index] = value.slice(-1);
    setOtp(next);
    setError("");
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0)
      inputRefs.current[index - 1]?.focus();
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

  // ── Verify ────────────────────────────────────────────────────────────────

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length < 6) { setError("Please enter all 6 digits."); return; }

    setSubmitting(true);
    setError("");
    try {
      await verifyOtpAPI(email, code);
      clearPendingVerification();
      setSuccess("Email verified! Redirecting to login…");
      setTimeout(() => navigate("/login?verified=1", { replace: true }), 1500);
    } catch (err) {
      setError(err.message || "Invalid or expired OTP. Please try again.");
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  // ── Resend ────────────────────────────────────────────────────────────────

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError("");
    try {
      await sendOtpAPI(email);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
      setCooldown(60);
    } catch (err) {
      setError(err.message || "Failed to resend OTP. Please try again.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center font-sans py-10"
      style={{ background: "linear-gradient(135deg,#eff6ff 0%,#f8fafc 50%,#f0f9ff 100%)" }}>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 w-full max-w-md mx-4">
        <Logo />

        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">Verify your email</h2>
            <p className="text-gray-400 text-xs">Enter the 6-digit code we sent you</p>
          </div>
        </div>

        <p className="text-sm text-gray-500 mb-7 mt-4">
          Code sent to <span className="font-semibold text-gray-700">{email}</span>
        </p>

        {/* OTP boxes */}
        <div className="flex gap-2.5 justify-center mb-5" onPaste={handlePaste}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={el => inputRefs.current[i] = el}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
              className={`w-11 h-12 text-center text-xl font-bold rounded-xl bg-gray-50 outline-none border-2 transition-colors
                ${error  ? "border-red-400 bg-red-50"
                : success? "border-green-400 bg-green-50"
                : digit  ? "border-blue-400 bg-blue-50"
                :          "border-gray-200 focus:border-blue-400"}`}
            />
          ))}
        </div>

        {error   && <p className="text-red-500 text-xs text-center mb-4">{error}</p>}
        {success && <p className="text-green-600 text-xs text-center mb-4">{success}</p>}

        {/* Verify button */}
        <button
          onClick={handleVerify}
          disabled={submitting || !!success}
          className={`w-full p-3 rounded-xl font-medium text-sm transition shadow-sm flex items-center justify-center gap-2
            ${submitting || success ? "bg-blue-400 cursor-not-allowed text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}
        >
          {submitting && <Spinner />}
          {success ? "Verified ✓" : submitting ? "Verifying…" : "Verify Email"}
        </button>

        {/* Resend */}
        <p className="mt-4 text-sm text-center text-gray-500">
          Didn't receive the code?{" "}
          {sendingInitial ? (
            <span className="text-gray-400">Sending code…</span>
          ) : cooldown > 0 ? (
            <span className="text-gray-400">Resend in {cooldown}s</span>
          ) : (
            <button onClick={handleResend} disabled={resending}
                className="text-blue-600 font-medium hover:underline disabled:opacity-50">
                {resending ? "Sending…" : "Resend OTP"}
              </button>
          )}
        </p>

        {/* Wrong email — go back */}
        <p className="mt-3 text-sm text-center text-gray-400">
          Wrong email?{" "}
          <button
            onClick={() => navigate("/signup", { replace: true })}
            className="text-blue-600 font-medium hover:underline"
          >
            Back to signup
          </button>
        </p>
      </div>
    </div>
  );
}