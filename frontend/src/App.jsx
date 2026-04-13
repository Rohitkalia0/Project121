import { Navigate, Route, Routes } from "react-router-dom";

import Login        from "./Login";
import Signup       from "./Signup";
import VerifyEmail  from "./VerifyEmail";
import ForgotPassword from "./ForgotPassword";
import Onboarding   from "./Onboarding";
import MorningCheckin    from "./MorningCheckin";
import EveningReflection from "./EveningReflection";
import SkillPractice     from "./SkillPractice";
import Settings          from "./Settings";

import { isAuthenticated, getPendingVerification } from "./auth";

// ─── Route guards ─────────────────────────────────────────────────────────────

/**
 * Public pages (login, signup, forgot-password).
 * Already-authenticated users are bounced to the app.
 */
const PublicRoute = ({ children }) => {
  if (isAuthenticated()) return <Navigate to="/morning-checkin" replace />;
  return children;
};

/**
 * Protected app pages.
 * Unauthenticated users go to login.
 */
const ProtectedRoute = ({ children }) => {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return children;
};

/**
 * /verify-email is only reachable right after signup.
 * It requires a pending_verification_email in sessionStorage.
 * - No pending email  → back to /signup
 * - Already logged in → into the app
 * This prevents back-button bypassing and direct URL access.
 */
const VerifyEmailRoute = ({ children }) => {
  if (isAuthenticated())        return <Navigate to="/morning-checkin" replace />;
  if (!getPendingVerification()) return <Navigate to="/signup"          replace />;
  return children;
};

// ─── App ──────────────────────────────────────────────────────────────────────

function App() {
  return (
    <Routes>
      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public auth routes */}
      <Route path="/login"           element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/signup"          element={<PublicRoute><Signup /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />

      {/* Email verification — own guard */}
      <Route path="/verify-email" element={<VerifyEmailRoute><VerifyEmail /></VerifyEmailRoute>} />

      {/* Protected app routes */}
      <Route path="/onboarding"         element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
      <Route path="/morning-checkin"    element={<ProtectedRoute><MorningCheckin /></ProtectedRoute>} />
      <Route path="/evening-reflection" element={<ProtectedRoute><EveningReflection /></ProtectedRoute>} />
      <Route path="/skill-practice"     element={<ProtectedRoute><SkillPractice /></ProtectedRoute>} />
      <Route path="/settings"           element={<ProtectedRoute><Settings /></ProtectedRoute>} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;