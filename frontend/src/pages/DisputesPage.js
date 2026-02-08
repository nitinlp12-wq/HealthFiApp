import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Sidebar from "@/components/Sidebar";
import { MessageSquare, Plus, Clock, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function DisputesPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [disputes, setDisputes] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ claim_id: "", reason: "", description: "", disputed_amount: 0 });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [userRes, dispRes, claimsRes] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/disputes`, { withCredentials: true }),
        axios.get(`${API}/claims`, { withCredentials: true }),
      ]);
      setUser(userRes.data);
      setDisputes(dispRes.data);
      setClaims(claimsRes.data);
    } catch (error) {
      navigate("/login");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await axios.post(`${API}/auth/logout`, {}, { withCredentials: true }); navigate("/login"); } catch(e) {}
  };

  const createDispute = async () => {
    if (!form.claim_id || !form.description) { toast.error("Select a claim and describe the issue"); return; }
    try {
      const res = await axios.post(`${API}/disputes`, form, { withCredentials: true });
      toast.success("Dispute created");
      setShowCreate(false);
      setForm({ claim_id: "", reason: "", description: "", disputed_amount: 0 });
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to create dispute");
    }
  };

  const statusIcon = { open: Clock, resolved: CheckCircle, rejected: XCircle };
  const statusColor = { open: "bg-amber-100 text-amber-700", resolved: "bg-secondary/10 text-secondary", rejected: "bg-accent/10 text-accent" };

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
    </div>
  );

  return (
    <div data-testid="disputes-page" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-heading font-bold text-primary">Dispute Resolution</h1>
              <p className="text-sm text-muted-foreground">Manage claim disputes between patients, providers, and payers</p>
            </div>
            <Button data-testid="create-dispute-btn" className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full" onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4 mr-2" /> New Dispute
            </Button>
          </div>
        </header>

        <main className="p-8 max-w-4xl">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <Card className="p-4 text-center"><p className="text-3xl font-bold text-amber-500">{disputes.filter(d => d.status === "open").length}</p><p className="text-xs text-muted-foreground">Open</p></Card>
            <Card className="p-4 text-center"><p className="text-3xl font-bold text-secondary">{disputes.filter(d => d.status === "resolved").length}</p><p className="text-xs text-muted-foreground">Resolved</p></Card>
            <Card className="p-4 text-center"><p className="text-3xl font-bold text-primary">{disputes.length}</p><p className="text-xs text-muted-foreground">Total</p></Card>
          </div>

          {/* Disputes List */}
          <div className="space-y-3">
            {disputes.length > 0 ? disputes.map((d) => {
              const Icon = statusIcon[d.status] || Clock;
              return (
                <Card key={d.dispute_id} data-testid={`dispute-${d.dispute_id}`} className="p-4 hover:shadow-md transition-all cursor-pointer" onClick={() => navigate(`/disputes/${d.dispute_id}`)}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <MessageSquare className="w-5 h-5 text-blue-500" />
                      <div>
                        <p className="font-medium text-primary">Claim {d.claim_number}</p>
                        <p className="text-sm text-muted-foreground">{d.reason || d.description?.slice(0, 80)}</p>
                        <p className="text-xs text-muted-foreground mt-1">{d.messages?.length || 0} messages - {new Date(d.updated_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {d.disputed_amount > 0 && <span className="text-sm font-mono text-accent">${d.disputed_amount.toFixed(2)}</span>}
                      <span className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${statusColor[d.status] || statusColor.open}`}>
                        <Icon className="w-3 h-3" /> {d.status}
                      </span>
                    </div>
                  </div>
                </Card>
              );
            }) : (
              <Card className="p-12 text-center">
                <MessageSquare className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No disputes yet</p>
              </Card>
            )}
          </div>
        </main>
      </div>

      {/* Create Dispute Modal */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent data-testid="create-dispute-modal" className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Dispute</DialogTitle>
            <DialogDescription>File a dispute for a billing discrepancy</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium text-primary mb-1 block">Select Claim</label>
              <Select value={form.claim_id} onValueChange={(v) => setForm({ ...form, claim_id: v })}>
                <SelectTrigger data-testid="dispute-claim-select"><SelectValue placeholder="Choose a claim..." /></SelectTrigger>
                <SelectContent>
                  {claims.map(c => <SelectItem key={c.claim_id} value={c.claim_id}>{c.claim_number} - ${c.billed_amount?.toFixed(2)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-primary mb-1 block">Reason</label>
              <Input data-testid="dispute-reason" placeholder="e.g., Overbilling, Incorrect coding" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium text-primary mb-1 block">Disputed Amount ($)</label>
              <Input data-testid="dispute-amount" type="number" placeholder="0.00" value={form.disputed_amount || ""} onChange={(e) => setForm({ ...form, disputed_amount: parseFloat(e.target.value) || 0 })} />
            </div>
            <div>
              <label className="text-sm font-medium text-primary mb-1 block">Description</label>
              <Textarea data-testid="dispute-description" placeholder="Describe the issue in detail..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <Button data-testid="submit-dispute-btn" className="w-full bg-secondary text-secondary-foreground" onClick={createDispute}>Submit Dispute</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
