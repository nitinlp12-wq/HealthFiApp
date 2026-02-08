import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Sidebar from "@/components/Sidebar";
import { FileText, CheckCircle, AlertCircle, Clock, DollarSign, XCircle, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ClaimsPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [userRes, claimsRes] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/claims`, { withCredentials: true }),
      ]);
      setUser(userRes.data);
      setClaims(claimsRes.data);
    } catch (error) {
      navigate("/login");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
      navigate("/login");
    } catch (error) { console.error(error); }
  };

  const statusConfig = {
    paid: { icon: CheckCircle, color: "text-secondary", bg: "bg-secondary/10", border: "border-secondary/20", label: "Paid" },
    denied: { icon: XCircle, color: "text-accent", bg: "bg-accent/10", border: "border-accent/20", label: "Denied" },
    in_review: { icon: Clock, color: "text-amber-500", bg: "bg-amber-50", border: "border-amber-200", label: "In Review" },
    submitted: { icon: FileText, color: "text-blue-500", bg: "bg-blue-50", border: "border-blue-200", label: "Submitted" },
    escalated: { icon: AlertCircle, color: "text-purple-500", bg: "bg-purple-50", border: "border-purple-200", label: "Escalated" },
  };

  const filtered = filterStatus === "all" ? claims : claims.filter(c => c.status === filterStatus);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
      </div>
    );
  }

  return (
    <div data-testid="claims-page" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4">
            <h1 className="text-2xl font-heading font-bold text-primary">My Claims</h1>
            <p className="text-sm text-muted-foreground">Track all your medical claims and payments</p>
          </div>
        </header>
        <main className="p-8 max-w-5xl">
          {/* Summary */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total", value: claims.length, color: "text-primary" },
              { label: "Paid", value: claims.filter(c => c.status === "paid").length, color: "text-secondary" },
              { label: "In Review", value: claims.filter(c => c.status === "in_review" || c.status === "submitted").length, color: "text-amber-500" },
              { label: "Denied", value: claims.filter(c => c.status === "denied").length, color: "text-accent" },
            ].map((s) => (
              <Card key={s.label} className="p-4 text-center">
                <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
              </Card>
            ))}
          </div>

          {/* Filter */}
          <div className="mb-4">
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger data-testid="claims-filter" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Claims</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="in_review">In Review</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="denied">Denied</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Claims list */}
          <div className="space-y-3">
            {filtered.length > 0 ? filtered.map((claim) => {
              const cfg = statusConfig[claim.status] || statusConfig.submitted;
              const Icon = cfg.icon;
              return (
                <Card key={claim.claim_id} data-testid={`claim-${claim.claim_id}`} className="p-5 hover:shadow-md transition-all cursor-pointer" onClick={() => navigate(`/claims/${claim.claim_id}`)}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${cfg.bg}`}>
                        <DollarSign className={`w-5 h-5 ${cfg.color}`} />
                      </div>
                      <div>
                        <p className="font-medium text-primary">{claim.claim_number}</p>
                        <p className="text-sm text-muted-foreground">Service: {claim.service_date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-primary">${claim.billed_amount?.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">Billed</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-secondary">${claim.paid_amount?.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">Paid</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-accent">${claim.patient_owed?.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">You Owe</p>
                      </div>
                      <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${cfg.bg} border ${cfg.border}`}>
                        <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
                        <span className={`text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </Card>
              );
            }) : (
              <Card className="p-12 text-center">
                <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No claims found</p>
              </Card>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
