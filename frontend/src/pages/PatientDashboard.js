import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { FileHeart, Upload, DollarSign, TrendingUp, Bell, LogOut, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PatientDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(location.state?.user || null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        // If no user passed from auth, verify session
        if (!user) {
          const userResponse = await axios.get(`${API}/auth/me`, { withCredentials: true });
          setUser(userResponse.data);
        }

        // Load dashboard data
        const dashboardResponse = await axios.get(`${API}/patient/dashboard`, { withCredentials: true });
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

  const deductibleProgress = dashboard?.deductible_progress || {};
  const deductiblePercentage = deductibleProgress.percentage || 0;

  return (
    <div data-testid="patient-dashboard" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-2">
              <FileHeart className="w-8 h-8 text-secondary" />
              <span className="text-2xl font-heading font-bold text-primary">HealthFinance AI</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">Welcome, {user?.name}</span>
              <Button
                data-testid="upload-documents-btn"
                variant="outline"
                className="rounded-full"
                onClick={() => navigate("/upload")}
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Documents
              </Button>
              <Button
                data-testid="logout-btn"
                variant="ghost"
                size="icon"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Bento Grid Layout for Patient */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Total Out of Pocket - Large Card */}
          <div className="md:col-span-2 bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all p-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-lg text-muted-foreground mb-2">Total Out-of-Pocket</h2>
                <p className="text-5xl font-heading font-bold text-primary">
                  ${dashboard?.total_out_of_pocket?.toFixed(2) || "0.00"}
                </p>
              </div>
              <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-accent" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-6 border-t border-border">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Billed by Providers</p>
                <p className="text-2xl font-semibold font-mono text-primary">
                  ${dashboard?.total_billed?.toFixed(2) || "0.00"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Paid by Insurance</p>
                <p className="text-2xl font-semibold font-mono text-secondary">
                  ${dashboard?.total_paid_by_insurance?.toFixed(2) || "0.00"}
                </p>
              </div>
            </div>
          </div>

          {/* Deductible Progress */}
          <div className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-secondary" />
              <h3 className="text-lg font-heading font-semibold text-primary">Deductible Progress</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Annual Deductible</span>
                  <span className="font-mono font-semibold">${deductibleProgress.annual_deductible?.toFixed(0) || "0"}</span>
                </div>
                <Progress value={deductiblePercentage} className="h-3" />
                <div className="flex justify-between text-xs mt-2">
                  <span className="text-secondary font-medium">{deductiblePercentage.toFixed(0)}% Met</span>
                  <span className="text-muted-foreground">${deductibleProgress.remaining?.toFixed(2) || "0"} remaining</span>
                </div>
              </div>
              <div className="pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground mb-1">You've Met</p>
                <p className="text-2xl font-semibold font-mono text-secondary">
                  ${deductibleProgress.met?.toFixed(2) || "0.00"}
                </p>
              </div>
            </div>
          </div>

          {/* Recent Claims */}
          <div className="md:col-span-2 bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-heading font-semibold text-primary">Recent Claims</h3>
              <Button variant="ghost" size="sm" className="text-secondary" onClick={() => navigate("/upload")}>
                View All
              </Button>
            </div>
            <div className="space-y-3">
              {dashboard?.recent_claims?.length > 0 ? (
                dashboard.recent_claims.map((claim) => (
                  <div
                    key={claim.claim_id}
                    className="flex items-center justify-between p-4 border border-border rounded-xl hover:bg-slate-50/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/claims/${claim.claim_id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                        {claim.status === "paid" ? (
                          <CheckCircle className="w-5 h-5 text-secondary" />
                        ) : claim.status === "denied" ? (
                          <AlertCircle className="w-5 h-5 text-accent" />
                        ) : (
                          <Clock className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm">Claim #{claim.claim_number}</p>
                        <p className="text-xs text-muted-foreground">{claim.service_date}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-semibold text-sm">${claim.patient_owed?.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground capitalize">{claim.status}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground mb-4">No claims yet</p>
                  <Button
                    data-testid="upload-first-document-btn"
                    size="sm"
                    className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full"
                    onClick={() => navigate("/upload")}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Your First Document
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Notifications */}
          <div className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all p-6">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-secondary" />
              <h3 className="text-lg font-heading font-semibold text-primary">Notifications</h3>
            </div>
            <div className="space-y-3">
              {dashboard?.notifications?.length > 0 ? (
                dashboard.notifications.slice(0, 5).map((notif) => (
                  <div
                    key={notif.notif_id}
                    className={`p-3 border border-border rounded-lg text-sm ${!notif.read ? 'bg-secondary/5' : 'bg-white'}`}
                  >
                    <p className="font-medium text-primary mb-1">{notif.type}</p>
                    <p className="text-xs text-muted-foreground">{notif.message}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No new notifications</p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}