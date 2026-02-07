import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { FileHeart, DollarSign, AlertTriangle, Clock, LogOut, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ProviderDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(location.state?.user || null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        if (!user) {
          const userResponse = await axios.get(`${API}/auth/me`, { withCredentials: true });
          setUser(userResponse.data);
        }

        const dashboardResponse = await axios.get(`${API}/provider/dashboard`, { withCredentials: true });
        setDashboard(dashboardResponse.data);
      } catch (error) {
        console.error("Dashboard load error:", error);
        toast.error("Please log in to continue");
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [user, navigate]);

  const handleLogout = async () => {
    try {
      await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
      toast.success("Logged out successfully");
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
      </div>
    );
  }

  return (
    <div data-testid="provider-dashboard" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-2">
              <FileHeart className="w-8 h-8 text-secondary" />
              <span className="text-2xl font-heading font-bold text-primary">HealthFinance AI</span>
              <span className="ml-2 px-3 py-1 bg-secondary/10 text-secondary text-xs font-medium rounded-full">Provider</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">Welcome, {user?.name}</span>
              <Button data-testid="logout-btn" variant="ghost" size="icon" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Dense Provider Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid - High Density */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Outstanding Balance</span>
              <DollarSign className="w-4 h-4 text-accent" />
            </div>
            <p className="text-2xl font-bold font-mono text-primary">
              ${dashboard?.outstanding_balance?.toFixed(2) || "0.00"}
            </p>
          </div>

          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Total Claims</span>
              <TrendingUp className="w-4 h-4 text-secondary" />
            </div>
            <p className="text-2xl font-bold font-mono text-primary">{dashboard?.total_claims || 0}</p>
          </div>

          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Denied Claims</span>
              <AlertTriangle className="w-4 h-4 text-accent" />
            </div>
            <p className="text-2xl font-bold font-mono text-accent">{dashboard?.denied_claims_count || 0}</p>
          </div>

          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Pending Claims</span>
              <Clock className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold font-mono text-primary">{dashboard?.pending_claims_count || 0}</p>
          </div>
        </div>

        {/* Work Queues - Two Column Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Denied Claims Queue */}
          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-heading font-semibold text-primary">Denied Claims</h3>
              <span className="text-xs text-accent font-medium">{dashboard?.denied_claims_count || 0} items</span>
            </div>
            <div className="space-y-2">
              {dashboard?.denied_claims?.length > 0 ? (
                dashboard.denied_claims.map((claim) => (
                  <div
                    key={claim.claim_id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/claims/${claim.claim_id}`)}
                  >
                    <div>
                      <p className="text-sm font-medium text-primary">Claim #{claim.claim_number}</p>
                      <p className="text-xs text-muted-foreground">{claim.service_date}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-mono font-semibold text-accent">${claim.patient_owed?.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">Action Required</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-6">No denied claims</p>
              )}
            </div>
          </div>

          {/* Pending Claims Queue */}
          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-heading font-semibold text-primary">Pending Claims</h3>
              <span className="text-xs text-muted-foreground font-medium">{dashboard?.pending_claims_count || 0} items</span>
            </div>
            <div className="space-y-2">
              {dashboard?.pending_claims?.length > 0 ? (
                dashboard.pending_claims.map((claim) => (
                  <div
                    key={claim.claim_id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/claims/${claim.claim_id}`)}
                  >
                    <div>
                      <p className="text-sm font-medium text-primary">Claim #{claim.claim_number}</p>
                      <p className="text-xs text-muted-foreground">{claim.service_date}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-mono font-semibold text-primary">${claim.billed_amount?.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground capitalize">{claim.status}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-6">No pending claims</p>
              )}
            </div>
          </div>
        </div>

        {/* Analytics Placeholder */}
        <div className="mt-4 bg-card rounded-lg border border-border shadow-none p-6">
          <h3 className="text-base font-heading font-semibold text-primary mb-4">Analytics Overview</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border border-border rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">Average Reimbursement Time</p>
              <p className="text-xl font-bold font-mono text-primary">24 days</p>
            </div>
            <div className="text-center p-4 border border-border rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">Denial Rate</p>
              <p className="text-xl font-bold font-mono text-accent">8.5%</p>
            </div>
            <div className="text-center p-4 border border-border rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">Collection Rate</p>
              <p className="text-xl font-bold font-mono text-secondary">92.3%</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}