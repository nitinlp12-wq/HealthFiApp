import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import Sidebar from "@/components/Sidebar";
import { Upload, DollarSign, TrendingUp, Bell, AlertCircle, CheckCircle, Clock, FileText, Sparkles, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PatientDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(location.state?.user || null);
  const [dashboard, setDashboard] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, [location.key]);

  const loadDashboard = async () => {
    try {
      if (!user) {
        const userResponse = await axios.get(`${API}/auth/me`, { withCredentials: true });
        setUser(userResponse.data);
      }

      const [dashboardResponse, docsResponse] = await Promise.all([
        axios.get(`${API}/patient/dashboard`, { withCredentials: true }),
        axios.get(`${API}/documents`, { withCredentials: true })
      ]);
      
      setDashboard(dashboardResponse.data);
      setDocuments(docsResponse.data);
    } catch (error) {
      console.error("Dashboard load error:", error);
      toast.error("Please log in to continue");
      navigate("/login");
    } finally {
      setLoading(false);
    }
  };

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
    <div data-testid="patient-dashboard" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      {/* Main Content */}
      <div className="flex-1 ml-64">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50 sticky top-0 z-40">
          <div className="px-8 py-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-heading font-bold text-primary">Dashboard</h1>
                <p className="text-sm text-muted-foreground">Track your healthcare finances</p>
              </div>
              <Button
                data-testid="upload-documents-btn"
                className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full shadow-md"
                onClick={() => navigate("/upload")}
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Documents
              </Button>
            </div>
          </div>
        </header>

        <main className="p-8">
          {/* Quick Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card className="p-4 bg-gradient-to-br from-accent/5 to-accent/10 border-accent/20">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-accent">You Owe</span>
                <DollarSign className="w-4 h-4 text-accent" />
              </div>
              <p className="text-2xl font-bold font-mono text-accent">
                ${dashboard?.total_out_of_pocket?.toFixed(2) || "0.00"}
              </p>
            </Card>
            
            <Card className="p-4 bg-gradient-to-br from-secondary/5 to-secondary/10 border-secondary/20">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-secondary">Insurance Paid</span>
                <CheckCircle className="w-4 h-4 text-secondary" />
              </div>
              <p className="text-2xl font-bold font-mono text-secondary">
                ${dashboard?.total_paid_by_insurance?.toFixed(2) || "0.00"}
              </p>
            </Card>
            
            <Card className="p-4 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-primary">Total Billed</span>
                <FileText className="w-4 h-4 text-primary" />
              </div>
              <p className="text-2xl font-bold font-mono text-primary">
                ${dashboard?.total_billed?.toFixed(2) || "0.00"}
              </p>
            </Card>
            
            <Card className="p-4 bg-gradient-to-br from-blue-500/5 to-blue-500/10 border-blue-500/20">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-blue-600">Documents</span>
                <FileText className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-bold font-mono text-blue-600">{documents?.length || 0}</p>
            </Card>
          </div>

          {/* Bento Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Deductible Progress - Enhanced */}
            <Card className="p-6 bg-white shadow-md">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 bg-secondary/10 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <h3 className="text-lg font-heading font-semibold text-primary">Deductible Progress</h3>
                  <p className="text-xs text-muted-foreground">Annual deductible tracker</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="text-center py-4">
                  <div className="relative w-32 h-32 mx-auto mb-3">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="#F1F5F9"
                        strokeWidth="12"
                        fill="none"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="#14B8A6"
                        strokeWidth="12"
                        fill="none"
                        strokeDasharray={`${2 * Math.PI * 56}`}
                        strokeDashoffset={`${2 * Math.PI * 56 * (1 - deductiblePercentage / 100)}`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl font-bold text-secondary">{deductiblePercentage.toFixed(0)}%</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-1">You've Met</p>
                  <p className="text-3xl font-bold font-mono text-secondary">
                    ${deductibleProgress.met?.toFixed(0) || "0"}
                  </p>
                </div>
                <div className="pt-4 border-t border-border space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Annual Goal</span>
                    <span className="font-mono font-semibold">${deductibleProgress.annual_deductible?.toFixed(0) || "0"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Remaining</span>
                    <span className="font-mono font-semibold text-accent">${deductibleProgress.remaining?.toFixed(0) || "0"}</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Recent Documents - NEW */}
            <Card className="p-6 bg-white shadow-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                    <FileText className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-heading font-semibold text-primary">Recent Documents</h3>
                    <p className="text-xs text-muted-foreground">Uploaded & processed</p>
                  </div>
                </div>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {documents?.length > 0 ? (
                  documents.slice(0, 5).map((doc) => (
                    <div
                      key={doc.doc_id}
                      className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          doc.ocr_status === "completed" ? "bg-secondary/10" :
                          doc.ocr_status === "failed" ? "bg-accent/10" : "bg-slate-100"
                        }`}>
                          {doc.ocr_status === "completed" ? (
                            <CheckCircle className="w-4 h-4 text-secondary" />
                          ) : doc.ocr_status === "failed" ? (
                            <AlertCircle className="w-4 h-4 text-accent" />
                          ) : (
                            <Clock className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-primary truncate">{doc.filename}</p>
                          <p className="text-xs text-muted-foreground capitalize">{doc.doc_type} • {doc.ocr_status}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground mb-3">No documents yet</p>
                    <Button
                      size="sm"
                      className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full"
                      onClick={() => navigate("/upload")}
                    >
                      <Upload className="w-3 h-3 mr-2" />
                      Upload First Document
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            {/* Notifications */}
            <Card className="p-6 bg-white shadow-md">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 bg-purple-500/10 rounded-xl flex items-center justify-center">
                  <Bell className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-lg font-heading font-semibold text-primary">Notifications</h3>
                  <p className="text-xs text-muted-foreground">Recent updates</p>
                </div>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {dashboard?.notifications?.length > 0 ? (
                  dashboard.notifications.slice(0, 5).map((notif) => (
                    <div
                      key={notif.notif_id}
                      className={`p-3 border border-border rounded-lg text-sm ${
                        !notif.read ? 'bg-secondary/5 border-secondary/20' : 'bg-white'
                      }`}
                    >
                      <p className="font-medium text-primary mb-1">{notif.type}</p>
                      <p className="text-xs text-muted-foreground">{notif.message}</p>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <Bell className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No new notifications</p>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Recent Claims - Full Width */}
          <Card className="mt-6 p-6 bg-white shadow-md">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-secondary/10 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <h3 className="text-lg font-heading font-semibold text-primary">Recent Claims</h3>
                  <p className="text-xs text-muted-foreground">Your medical claims status</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="text-secondary">
                View All
              </Button>
            </div>
            <div className="space-y-3">
              {dashboard?.recent_claims?.length > 0 ? (
                dashboard.recent_claims.map((claim) => (
                  <div
                    key={claim.claim_id}
                    className="flex items-center justify-between p-4 border border-border rounded-xl hover:bg-slate-50/50 transition-all cursor-pointer group"
                    onClick={() => navigate(`/claims/${claim.claim_id}`)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        {claim.status === "paid" ? (
                          <CheckCircle className="w-6 h-6 text-secondary" />
                        ) : claim.status === "denied" ? (
                          <AlertCircle className="w-6 h-6 text-accent" />
                        ) : (
                          <Clock className="w-6 h-6 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-primary">Claim #{claim.claim_number}</p>
                        <p className="text-sm text-muted-foreground">Service Date: {claim.service_date}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-mono font-bold text-primary">${claim.patient_owed?.toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground capitalize">{claim.status}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <Sparkles className="w-16 h-16 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-base text-muted-foreground mb-4">No claims yet</p>
                  <p className="text-sm text-muted-foreground mb-4">Upload your first EOB or medical bill to get started</p>
                  <Button
                    data-testid="upload-first-document-btn"
                    className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full shadow-md"
                    onClick={() => navigate("/upload")}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Your First Document
                  </Button>
                </div>
              )}
            </div>
          </Card>

          {/* Pro Upgrade Banner */}
          {user?.tier !== "pro" && (
            <Card className="mt-6 p-6 bg-gradient-to-br from-primary to-secondary text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-heading font-bold mb-2">Upgrade to Pro</h3>
                  <p className="text-sm text-white/90 mb-4">
                    Unlock unlimited uploads, AI model choice, and automatic integrations with your insurance and providers
                  </p>
                  <ul className="space-y-1 text-sm text-white/80">
                    <li>✓ Auto-fetch EOBs from your insurance</li>
                    <li>✓ Connect to provider portals</li>
                    <li>✓ Choose AI models (GPT-5.2, Claude, Gemini)</li>
                  </ul>
                </div>
                <Button className="bg-white text-primary hover:bg-white/90 rounded-full shadow-md">
                  Upgrade Now
                </Button>
              </div>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}