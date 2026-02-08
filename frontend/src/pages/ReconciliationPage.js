import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "@/components/Sidebar";
import { Sparkles, FileSearch, AlertTriangle, CheckCircle, Clock, Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ReconciliationPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [history, setHistory] = useState([]);
  const [expandedResult, setExpandedResult] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [userRes, histRes] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/reconciliation/history`, { withCredentials: true }),
      ]);
      setUser(userRes.data);
      setHistory(histRes.data);
    } catch (error) {
      navigate("/login");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await axios.post(`${API}/auth/logout`, {}, { withCredentials: true }); navigate("/login"); } catch(e) {}
  };

  const runReconciliation = async () => {
    setRunning(true);
    toast.info("AI is analyzing your documents and claims...");
    try {
      const res = await axios.post(`${API}/reconciliation/run`, {}, { withCredentials: true });
      setResults(res.data);
      toast.success(`Reconciliation complete! ${res.data.reconciled} items analyzed, ${res.data.needs_review} need review.`);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Reconciliation failed");
    } finally {
      setRunning(false);
    }
  };

  const severityColor = {
    high: "text-accent bg-accent/10 border-accent/20",
    medium: "text-amber-600 bg-amber-50 border-amber-200",
    low: "text-blue-600 bg-blue-50 border-blue-200",
  };

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
    </div>
  );

  return (
    <div data-testid="reconciliation-page" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-heading font-bold text-primary">AI Reconciliation Engine</h1>
              <p className="text-sm text-muted-foreground">Match EOBs to bills and detect discrepancies with AI</p>
            </div>
            <Button data-testid="run-reconciliation-btn" className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full" onClick={runReconciliation} disabled={running}>
              {running ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
              {running ? "Analyzing..." : "Run Reconciliation"}
            </Button>
          </div>
        </header>

        <main className="p-8 max-w-5xl">
          {/* Results */}
          {results && (
            <div className="mb-8">
              <div className="grid grid-cols-4 gap-4 mb-6">
                <Card className="p-4 text-center"><p className="text-3xl font-bold text-primary">{results.total_documents}</p><p className="text-xs text-muted-foreground">Documents</p></Card>
                <Card className="p-4 text-center"><p className="text-3xl font-bold text-primary">{results.total_claims}</p><p className="text-xs text-muted-foreground">Claims</p></Card>
                <Card className="p-4 text-center"><p className="text-3xl font-bold text-secondary">{results.reconciled}</p><p className="text-xs text-muted-foreground">Matched</p></Card>
                <Card className="p-4 text-center"><p className="text-3xl font-bold text-accent">{results.needs_review}</p><p className="text-xs text-muted-foreground">Need Review</p></Card>
              </div>

              <h3 className="font-semibold text-primary mb-3">Reconciliation Results</h3>
              <div className="space-y-3">
                {results.results?.map((r, i) => (
                  <Card key={r.result_id || i} data-testid={`recon-result-${i}`} className="overflow-hidden">
                    <div className="p-4 cursor-pointer flex items-center justify-between" onClick={() => setExpandedResult(expandedResult === i ? null : i)}>
                      <div className="flex items-center gap-3">
                        {r.discrepancies?.length > 0 ? <AlertTriangle className="w-5 h-5 text-accent" /> : <CheckCircle className="w-5 h-5 text-secondary" />}
                        <div>
                          <p className="font-medium text-sm text-primary">
                            {r.discrepancies?.length > 0 ? `${r.discrepancies.length} discrepanc${r.discrepancies.length > 1 ? "ies" : "y"} found` : "No issues found"}
                          </p>
                          <p className="text-xs text-muted-foreground">Confidence: {r.match_confidence}%</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-1 rounded-full border ${r.status === "needs_review" ? "text-accent bg-accent/10 border-accent/20" : "text-secondary bg-secondary/10 border-secondary/20"}`}>{r.status}</span>
                        {expandedResult === i ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </div>
                    </div>
                    {expandedResult === i && (
                      <div className="px-4 pb-4 border-t border-border pt-3">
                        {r.recommendation && <p className="text-sm text-primary mb-3"><Sparkles className="w-3 h-3 inline mr-1 text-secondary" />{r.recommendation}</p>}
                        {r.discrepancies?.map((d, j) => (
                          <div key={j} className={`p-3 rounded-lg border mb-2 ${severityColor[d.severity] || severityColor.low}`}>
                            <p className="font-medium text-sm">{d.type}</p>
                            <p className="text-xs mt-1 opacity-80">{d.description}</p>
                            {d.amount_difference && <p className="text-xs mt-1 font-mono">Difference: ${d.amount_difference}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* History */}
          <h3 className="font-semibold text-primary mb-3">Reconciliation History</h3>
          {history.length > 0 ? (
            <div className="space-y-2">
              {history.map((run) => (
                <Card key={run.run_id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileSearch className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium text-primary">{run.total_documents} docs, {run.total_claims} claims analyzed</p>
                        <p className="text-xs text-muted-foreground">{new Date(run.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex gap-3 text-sm">
                      <span className="text-secondary font-medium">{run.results?.length || 0} matched</span>
                      <span className="text-accent font-medium">{run.results?.filter(r => r.status === "needs_review").length || 0} issues</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center">
              <FileSearch className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No reconciliation runs yet. Click "Run Reconciliation" to start.</p>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
