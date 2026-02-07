import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { FileHeart, TrendingUp, AlertTriangle, Users, LogOut } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PayerDashboard() {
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

        const dashboardResponse = await axios.get(`${API}/payer/dashboard`, { withCredentials: true });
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
    <div data-testid="payer-dashboard" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-2">
              <FileHeart className="w-8 h-8 text-secondary" />
              <span className="text-2xl font-heading font-bold text-primary">HealthFinance AI</span>
              <span className="ml-2 px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full">Payer</span>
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Population Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Total Claims Processed</span>
              <Users className="w-4 h-4 text-secondary" />
            </div>
            <p className="text-2xl font-bold font-mono text-primary">{dashboard?.total_claims_processed || 0}</p>
          </div>

          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Total Paid</span>
              <TrendingUp className="w-4 h-4 text-secondary" />
            </div>
            <p className="text-2xl font-bold font-mono text-primary">
              ${dashboard?.total_amount_paid?.toFixed(2) || "0.00"}
            </p>
          </div>

          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Total Billed</span>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold font-mono text-primary">
              ${dashboard?.total_amount_billed?.toFixed(2) || "0.00"}
            </p>
          </div>

          <div className="bg-card rounded-lg border border-border shadow-none p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Denial Rate</span>
              <AlertTriangle className="w-4 h-4 text-accent" />
            </div>
            <p className="text-2xl font-bold font-mono text-accent">
              {dashboard?.denial_rate?.toFixed(1) || "0.0"}%
            </p>
          </div>
        </div>

        {/* Recent Claims Table */}
        <div className="bg-card rounded-lg border border-border shadow-none p-6">
          <h3 className="text-base font-heading font-semibold text-primary mb-4">Recent Claims</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="pb-3 text-xs font-medium text-muted-foreground">Claim #</th>
                  <th className="pb-3 text-xs font-medium text-muted-foreground">Service Date</th>
                  <th className="pb-3 text-xs font-medium text-muted-foreground">Billed</th>
                  <th className="pb-3 text-xs font-medium text-muted-foreground">Allowed</th>
                  <th className="pb-3 text-xs font-medium text-muted-foreground">Paid</th>
                  <th className="pb-3 text-xs font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {dashboard?.recent_claims?.length > 0 ? (
                  dashboard.recent_claims.map((claim) => (
                    <tr
                      key={claim.claim_id}
                      className="border-b border-border hover:bg-slate-50 cursor-pointer"
                      onClick={() => navigate(`/claims/${claim.claim_id}`)}
                    >
                      <td className="py-3 text-sm font-mono">{claim.claim_number}</td>
                      <td className="py-3 text-sm">{claim.service_date}</td>
                      <td className="py-3 text-sm font-mono">${claim.billed_amount?.toFixed(2)}</td>
                      <td className="py-3 text-sm font-mono">${claim.allowed_amount?.toFixed(2)}</td>
                      <td className="py-3 text-sm font-mono text-secondary">${claim.paid_amount?.toFixed(2)}</td>
                      <td className="py-3">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          claim.status === "paid" ? "bg-secondary/10 text-secondary" :
                          claim.status === "denied" ? "bg-accent/10 text-accent" :
                          "bg-muted text-muted-foreground"
                        }`}>
                          {claim.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="py-6 text-center text-sm text-muted-foreground">
                      No claims data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Denial Patterns Placeholder */}
        <div className="mt-4 bg-card rounded-lg border border-border shadow-none p-6">
          <h3 className="text-base font-heading font-semibold text-primary mb-4">Top Denial Reasons</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <span className="text-sm text-primary">Missing Prior Authorization</span>
              <span className="text-sm font-mono font-semibold text-accent">23%</span>
            </div>
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <span className="text-sm text-primary">Medical Necessity Not Met</span>
              <span className="text-sm font-mono font-semibold text-accent">18%</span>
            </div>
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <span className="text-sm text-primary">Incomplete Documentation</span>
              <span className="text-sm font-mono font-semibold text-accent">15%</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}