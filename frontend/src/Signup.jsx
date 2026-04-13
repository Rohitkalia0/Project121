import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signupAPI, sendOtpAPI } from "./api";
import { setPendingVerification } from "./auth";

const EMAIL_REGEX    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

// ─── Shared UI ────────────────────────────────────────────────────────────────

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

// ─── Component ────────────────────────────────────────────────────────────────

export default function Signup() {
  const navigate   = useNavigate();
  const mountedRef = useRef(true);

  const [form, setForm]             = useState({ email: "", password: "", confirm: "" });
  const [errors, setErrors]         = useState({});
  const [touched, setTouched]       = useState({});
  const [showPw, setShowPw]         = useState(false);
  const [showCf, setShowCf]         = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg]   = useState(""); // shows progress like "Sending OTP…"

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // ── Derived validity ──────────────────────────────────────────────────────
  const emailOk = EMAIL_REGEX.test(form.email);
  const pwOk    = PASSWORD_REGEX.test(form.password);
  const cfOk    = form.confirm.length > 0 && form.confirm === form.password;
  const cfBad   = form.confirm.length > 0 && form.confirm !== form.password;

  const border = (field) => {
    if (!touched[field]) return "border-gray-200 focus:border-blue-400";
    const valid =
      field === "email"   ? emailOk :
      field === "password"? pwOk    :
      field === "confirm" ? cfOk    : false;
    const invalid =
      field === "confirm" ? cfBad : (touched[field] && !valid);
    if (valid)   return "border-green-400 focus:border-green-500";
    if (invalid) return "border-red-400 focus:border-red-500";
    return "border-gray-200 focus:border-blue-400";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(p    => ({ ...p, [name]: value }));
    setTouched(p => ({ ...p, [name]: true }));
    setErrors(p  => ({ ...p, [name]: "" }));
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (!form.email)                                   e.email   = "Email is required";
    else if (!emailOk)                                 e.email   = "Enter a valid email address";
    if (!form.password)                                e.password = "Password is required";
    else if (!pwOk)                                    e.password = "Must be 8+ chars with uppercase, lowercase, number & special character (@$!%*?&)";
    if (!form.confirm)                                 e.confirm  = "Please confirm your password";
    else if (form.confirm !== form.password)           e.confirm  = "Passwords do not match";
    return e;
  };

  // ── Core signup + OTP flow ────────────────────────────────────────────────
  // Steps:
  //  1. Call signupAPI — backend returns user (new OR existing-but-unverified)
  //  2. Store pending email in sessionStorage
  //  3. Navigate to /verify-email (OTP will be sent from there)
  //
  // If the account already exists AND is verified, signupAPI throws a CONFLICT
  // error which is shown on the email field.
  const doSignupFlow = async () => {
    if (!mountedRef.current) return;

    setStatusMsg("Creating account…");
    await signupAPI({ email: form.email, password: form.password });

    if (!mountedRef.current) return;
    setPendingVerification(form.email);
    navigate("/verify-email", { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true, confirm: true });
    setStatusMsg("");

    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      await doSignupFlow();
    } catch (err) {
      if (!mountedRef.current) return;

      setStatusMsg(""); // clear any progress message

      if (err instanceof TypeError) {
        // Network / server unreachable — retry once after 3s (Render cold start)
        setStatusMsg("Server is waking up, retrying…");
        try {
          await new Promise(r => setTimeout(r, 3000));
          await doSignupFlow();
        } catch (retryErr) {
          if (!mountedRef.current) return;
          setStatusMsg("");
          if (retryErr instanceof TypeError) {
            setErrors({ email: "Could not reach the server. Please check your connection and try again." });
          } else {
            // Show conflict / other backend errors on the email field
            setErrors({ email: retryErr.message || "Something went wrong. Please try again." });
          }
        }
      } else {
        // Show all backend errors (including CONFLICT for verified accounts) on email field
        setErrors({ email: err.message || "Something went wrong. Please try again." });
      }
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center font-sans py-10 overflow-y-auto"
      style={{ background: "linear-gradient(135deg,#eff6ff 0%,#f8fafc 50%,#f0f9ff 100%)" }}>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 w-full max-w-md mx-4">
        <Logo />

        <h2 className="text-2xl font-bold text-gray-800 mb-1">Get Started Now!</h2>
        <p className="text-gray-400 text-sm mb-8">Track habits, skills and reflection.</p>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">Email address</label>
            <input
              type="email" name="email" value={form.email} onChange={handleChange}
              onBlur={() => setTouched(p => ({ ...p, email: true }))}
              placeholder="Enter your email" autoComplete="email"
              className={`w-full p-3 rounded-xl bg-gray-50 outline-none border-2 transition-colors text-sm ${border("email")}`}
            />
            {/* Real-time format hint */}
            {touched.email && !emailOk && form.email.length > 0 &&
              <p className="text-red-500 text-xs mt-1">Enter a valid email address</p>}
            {/* Submit-time error (conflict, server error, etc.) */}
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"} name="password" value={form.password}
                onChange={handleChange} onBlur={() => setTouched(p => ({ ...p, password: true }))}
                placeholder="Create a password" autoComplete="new-password"
                className={`w-full p-3 pr-10 rounded-xl bg-gray-50 outline-none border-2 transition-colors text-sm ${border("password")}`}
              />
              <button type="button" tabIndex={-1} onClick={() => setShowPw(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPw ? <EyeOpen /> : <EyeClosed />}
              </button>
            </div>
            {touched.password && !pwOk && form.password.length > 0 &&
              <p className="text-red-500 text-xs mt-1">
                Must include uppercase, lowercase, number & special character (@$!%*?&), 8+ chars
              </p>}
            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
          </div>

          {/* Confirm password */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">Confirm Password</label>
            <div className="relative">
              <input
                type={showCf ? "text" : "password"} name="confirm" value={form.confirm}
                onChange={handleChange} onBlur={() => setTouched(p => ({ ...p, confirm: true }))}
                placeholder="Re-enter your password" autoComplete="new-password"
                className={`w-full p-3 pr-10 rounded-xl bg-gray-50 outline-none border-2 transition-colors text-sm ${border("confirm")}`}
              />
              <button type="button" tabIndex={-1} onClick={() => setShowCf(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showCf ? <EyeOpen /> : <EyeClosed />}
              </button>
            </div>
            {touched.confirm && cfBad && <p className="text-red-500 text-xs mt-1">Passwords do not match</p>}
            {touched.confirm && cfOk  && <p className="text-green-600 text-xs mt-1">✓ Passwords match</p>}
            {errors.confirm && <p className="text-red-500 text-xs mt-1">{errors.confirm}</p>}
          </div>

          {/* Submit button — shows live status message */}
          <button type="submit" disabled={submitting}
            className={`w-full p-3 rounded-xl font-medium text-sm transition shadow-sm mt-2 flex items-center justify-center gap-2
              ${submitting
                ? "bg-blue-400 cursor-not-allowed text-white"
                : "bg-blue-600 hover:bg-blue-700 text-white"}`}>
            {submitting && <Spinner />}
            {submitting ? (statusMsg || "Please wait…") : "Sign Up"}
          </button>

        </form>

        <p className="mt-5 text-sm text-center text-gray-500">
          Have an account?{" "}
          <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}