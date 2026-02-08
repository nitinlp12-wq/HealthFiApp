import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import LandingPage from "@/pages/LandingPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import AuthCallback from "@/pages/AuthCallback";
import PatientDashboard from "@/pages/PatientDashboard";
import ProviderDashboard from "@/pages/ProviderDashboard";
import PayerDashboard from "@/pages/PayerDashboard";
import UploadDocuments from "@/pages/UploadDocuments";
import ClaimDetail from "@/pages/ClaimDetail";
import PatientConnections from "@/pages/PatientConnections";
import ProfilePage from "@/pages/ProfilePage";
import SettingsPage from "@/pages/SettingsPage";
import MyDocuments from "@/pages/MyDocuments";
import NotificationsPage from "@/pages/NotificationsPage";
import ClaimsPage from "@/pages/ClaimsPage";
import ReconciliationPage from "@/pages/ReconciliationPage";
import DisputesPage from "@/pages/DisputesPage";
import DisputeDetail from "@/pages/DisputeDetail";

function AppRouter() {
  const location = useLocation();
  
  // CRITICAL: Check for session_id in URL fragment SYNCHRONOUSLY during render
  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }
  
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/patient/dashboard" element={<PatientDashboard />} />
      <Route path="/patient/documents" element={<MyDocuments />} />
      <Route path="/patient/connections" element={<PatientConnections />} />
      <Route path="/patient/claims" element={<ClaimsPage />} />
      <Route path="/patient/reconciliation" element={<ReconciliationPage />} />
      <Route path="/disputes" element={<DisputesPage />} />
      <Route path="/disputes/:disputeId" element={<DisputeDetail />} />
      <Route path="/provider/dashboard" element={<ProviderDashboard />} />
      <Route path="/provider/work-queue" element={<ProviderDashboard />} />
      <Route path="/provider/connections" element={<PatientConnections />} />
      <Route path="/payer/dashboard" element={<PayerDashboard />} />
      <Route path="/payer/analytics" element={<PayerDashboard />} />
      <Route path="/payer/connections" element={<PatientConnections />} />
      <Route path="/upload" element={<UploadDocuments />} />
      <Route path="/claims/:claimId" element={<ClaimDetail />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
    </Routes>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
      <Toaster />
      {/* Noise texture overlay */}
      <div className="opacity-[0.015] pointer-events-none fixed inset-0 z-50 bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
    </div>
  );
}

export default App;