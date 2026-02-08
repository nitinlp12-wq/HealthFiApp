import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "@/components/Sidebar";
import { DollarSign, AlertTriangle, Clock, TrendingUp, Sparkles, Loader2, BarChart3, Shield, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ProviderDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [arAging, setArAging] = useState(null);
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [predictingDenials, setPredictingDenials] = useState(false);
  const [denialPredictions, setDenialPredictions] = useState(null);

  useEffect(() => { loadAll(); }, [location.key]);

  const loadAll = async () => {
    try {
      const [userRes, dashRes, arRes, dispRes] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/provider/dashboard`, { withCredentials: true }),
        axios.get(`${API}/provider/ar-aging`, { withCredentials: true }),
        axios.get(`${API}/disputes`, { withCredentials: true }),
      ]);
      setUser(userRes.data);
      setDashboard(dashRes.data);
      setArAging(arRes.data);
      setDisputes(dispRes.data);
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) navigate("/login");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await axios.post(`${API}/auth/logout`, {}, { withCredentials: true }); navigate("/login"); } catch(e) {}
  };

  const runDenialPrediction = async () => {
    setPredictingDenials(true);
    toast.info("AI is analyzing claims for denial risk...");
    try {
      const res = await axios.post(`${API}/provider/predict-denials`, {}, { withCredentials: true });
      setDenialPredictions(res.data);
      toast.success(`Analyzed ${res.data.total_analyzed} claims`);
    } catch (error) {
      toast.error("Failed to run predictions");
    } finally {
      setPredictingDenials(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
    </div>
  );

  const bucketColors = { "0-30": "text-secondary", "31-60": "text-amber-500", "61-90": "text-orange-500", "90+": "text-accent" };

  return (
    <div data-testid="provider-dashboard" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-heading font-bold text-primary">Provider Dashboard</h1>
              <p className="text-sm text-muted-foreground">Claims management, AR aging, and AI predictions</p>
            </div>
            <Button data-testid="predict-denials-btn" className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full" onClick={runDenialPrediction} disabled={predictingDenials}>
              {predictingDenials ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
              {predictingDenials ? "Analyzing..." : "AI Denial Prediction"}
            </Button>
          </div>
        </header>

        <main className="p-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs text-muted-foreground">Outstanding</span><DollarSign className="w-4 h-4 text-accent" /></div><p className="text-2xl font-bold font-mono text-primary">${dashboard?.outstanding_balance?.toFixed(2) || "0.00"}</p></Card>
            <Card className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs text-muted-foreground">Total Claims</span><TrendingUp className="w-4 h-4 text-secondary" /></div><p className="text-2xl font-bold font-mono text-primary">{dashboard?.total_claims || 0}</p></Card>
            <Card className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs text-muted-foreground">Denied</span><AlertTriangle className="w-4 h-4 text-accent" /></div><p className="text-2xl font-bold font-mono text-accent">{dashboard?.denied_claims_count || 0}</p></Card>
            <Card className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs text-muted-foreground">Pending</span><Clock className="w-4 h-4 text-muted-foreground" /></div><p className="text-2xl font-bold font-mono text-primary">{dashboard?.pending_claims_count || 0}</p></Card>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-6">
            {/* AR Aging Dashboard */}
            <Card data-testid="ar-aging" className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-5 h-5 text-secondary" />
                <h3 className="font-semibold text-primary">AR Aging</h3>
                <span className="ml-auto text-sm font-mono text-accent">${arAging?.total_outstanding?.toFixed(2) || "0.00"} total</span>
              </div>
              <div className="space-y-3">
                {arAging?.buckets && Object.entries(arAging.buckets).map(([bucket, data]) => {
                  const pct = arAging.total_outstanding > 0 ? (data.amount / arAging.total_outstanding * 100) : 0;
                  return (
                    <div key={bucket}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className={`font-medium ${bucketColors[bucket]}`}>{bucket} days</span>
                        <span className="font-mono text-primary">${data.amount.toFixed(2)} ({data.count})</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5">
                        <div className={`h-2.5 rounded-full ${bucket === "90+" ? "bg-accent" : bucket === "61-90" ? "bg-orange-400" : bucket === "31-60" ? "bg-amber-400" : "bg-secondary"}`} style={{ width: `${Math.max(pct, 2)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Denial Predictions */}
            <Card data-testid="denial-predictions" className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-5 h-5 text-accent" />
                <h3 className="font-semibold text-primary">Denial Risk Analysis</h3>
              </div>
              {denialPredictions ? (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {denialPredictions.predictions?.map((pred) => (
                    <div key={pred.claim_id} className={`p-3 rounded-lg border ${
                      pred.risk_level === "high" || pred.risk_level === "critical" ? "bg-accent/5 border-accent/20" :
                      pred.risk_level === "medium" ? "bg-amber-50 border-amber-200" : "bg-secondary/5 border-secondary/20"
                    }`}>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-primary">{pred.claim_number}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          pred.risk_score >= 60 ? "bg-accent/10 text-accent" : pred.risk_score >= 30 ? "bg-amber-100 text-amber-700" : "bg-secondary/10 text-secondary"
                        }`}>{pred.risk_score}% risk</span>
                      </div>
                      {pred.recommendations?.slice(0, 1).map((r, i) => (
                        <p key={i} className="text-xs text-muted-foreground mt-1">{r}</p>
                      ))}
                    </div>
                  ))}
                  {denialPredictions.predictions?.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No pending claims to analyze</p>}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Shield className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Click "AI Denial Prediction" to analyze</p>
                </div>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-6">
            {/* Claims Queues */}
            <Card className="p-5">
              <h3 className="font-semibold text-primary mb-3">Denied Claims</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {dashboard?.denied_claims?.map((claim) => (
                  <div key={claim.claim_id} className="flex justify-between p-3 border border-border rounded-lg hover:bg-slate-50 cursor-pointer" onClick={() => navigate(`/claims/${claim.claim_id}`)}>
                    <div><p className="text-sm font-medium">Claim #{claim.claim_number}</p><p className="text-xs text-muted-foreground">{claim.service_date}</p></div>
                    <p className="text-sm font-mono text-accent">${claim.patient_owed?.toFixed(2)}</p>
                  </div>
                )) || <p className="text-sm text-muted-foreground text-center py-4">No denied claims</p>}
              </div>
            </Card>

            {/* Disputes */}
            <Card data-testid="disputes-panel" className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-500" />
                  <h3 className="font-semibold text-primary">Active Disputes</h3>
                </div>
                <span className="text-xs text-muted-foreground">{disputes.filter(d => d.status === "open").length} open</span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {disputes.length > 0 ? disputes.slice(0, 5).map((d) => (
                  <div key={d.dispute_id} className="p-3 border border-border rounded-lg hover:bg-slate-50 cursor-pointer" onClick={() => navigate(`/disputes/${d.dispute_id}`)}>
                    <div className="flex justify-between">
                      <p className="text-sm font-medium">{d.claim_number}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${d.status === "open" ? "bg-amber-100 text-amber-700" : "bg-secondary/10 text-secondary"}`}>{d.status}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{d.reason || d.description?.slice(0, 60)}</p>
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No disputes</p>
                )}
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
