import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import Sidebar from "@/components/Sidebar";
import { ArrowLeft, Sparkles, AlertCircle, CheckCircle, Clock, DollarSign, Flag, Calendar, Loader2, Shield, MessageSquare, CreditCard } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ClaimDetail() {
  const navigate = useNavigate();
  const { claimId } = useParams();
  const [user, setUser] = useState(null);
  const [claim, setClaim] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [explanation, setExplanation] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [explaining, setExplaining] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [payAmount, setPayAmount] = useState("");

  useEffect(() => { loadAll(); }, [claimId]);

  const loadAll = async () => {
    try {
      const [userRes, claimRes, timelineRes] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/claims/${claimId}`, { withCredentials: true }),
        axios.get(`${API}/claims/${claimId}/timeline`, { withCredentials: true }),
      ]);
      setUser(userRes.data);
      setClaim(claimRes.data);
      setTimeline(timelineRes.data.timeline || []);
    } catch (error) {
      toast.error("Could not load claim");
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await axios.post(`${API}/auth/logout`, {}, { withCredentials: true }); navigate("/login"); } catch(e) {}
  };

  const getExplanation = async () => {
    setExplaining(true);
    setShowExplain(true);
    try {
      const res = await axios.post(`${API}/claims/${claimId}/explain`, {}, { withCredentials: true });
      setExplanation(res.data.explanation);
    } catch (error) {
      toast.error("Could not generate explanation");
    } finally {
      setExplaining(false);
    }
  };

  const getDenialPrediction = async () => {
    setPredicting(true);
    try {
      const res = await axios.post(`${API}/claims/${claimId}/predict-denial`, {}, { withCredentials: true });
      setPrediction(res.data);
      toast.success(`Risk assessment: ${res.data.risk_level} (${res.data.risk_score}%)`);
    } catch (error) {
      toast.error("Prediction failed");
    } finally {
      setPredicting(false);
    }
  };

  const makePayment = async () => {
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) { toast.error("Enter a valid amount"); return; }
    try {
      await axios.post(`${API}/payments/make`, { claim_id: claimId, amount, method: "card" }, { withCredentials: true });
      toast.success(`Payment of $${amount.toFixed(2)} processed`);
      setShowPayment(false);
      setPayAmount("");
      loadAll();
    } catch (error) {
      toast.error("Payment failed");
    }
  };

  const createDispute = () => {
    navigate("/disputes", { state: { prefill_claim_id: claimId } });
  };

  const timelineIcons = {
    check: <CheckCircle className="w-4 h-4" />,
    clock: <Clock className="w-4 h-4" />,
    alert: <AlertCircle className="w-4 h-4" />,
    dollar: <DollarSign className="w-4 h-4" />,
    flag: <Flag className="w-4 h-4" />,
    calendar: <Calendar className="w-4 h-4" />,
  };

  const timelineColors = {
    completed: "bg-secondary text-white",
    current: "bg-amber-500 text-white",
    pending: "bg-slate-200 text-slate-500",
  };

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
    </div>
  );

  if (!claim) return null;

  return (
    <div data-testid="claim-detail-page" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4">
            <Button variant="ghost" size="sm" className="mb-2" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4 mr-1" /> Back
            </Button>
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-heading font-bold text-primary">Claim #{claim.claim_number}</h1>
                <p className="text-sm text-muted-foreground">Service Date: {claim.service_date} - Status: <span className="capitalize font-medium">{claim.status?.replace("_", " ")}</span></p>
              </div>
              <div className="flex gap-2">
                <Button data-testid="explain-btn" className="bg-secondary text-secondary-foreground rounded-full" onClick={getExplanation}>
                  <Sparkles className="w-4 h-4 mr-2" /> Explain
                </Button>
                <Button data-testid="predict-btn" variant="outline" className="rounded-full" onClick={getDenialPrediction} disabled={predicting}>
                  {predicting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Shield className="w-4 h-4 mr-2" />}
                  Risk Score
                </Button>
                {claim.patient_owed > 0 && (
                  <Button data-testid="pay-btn" variant="outline" className="rounded-full" onClick={() => setShowPayment(true)}>
                    <CreditCard className="w-4 h-4 mr-2" /> Pay
                  </Button>
                )}
                <Button data-testid="dispute-btn" variant="outline" className="rounded-full text-accent" onClick={createDispute}>
                  <MessageSquare className="w-4 h-4 mr-2" /> Dispute
                </Button>
              </div>
            </div>
          </div>
        </header>

        <main className="p-8 max-w-5xl">
          <div className="grid grid-cols-3 gap-6">
            {/* Left: Financials + Discrepancies */}
            <div className="col-span-2 space-y-6">
              {/* Financial Summary */}
              <Card className="p-6">
                <h2 className="font-semibold text-primary mb-4">Financial Summary</h2>
                <div className="grid grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold font-mono text-primary">${claim.billed_amount?.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Billed</p>
                  </div>
                  <div className="text-center p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold font-mono text-primary">${claim.allowed_amount?.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Allowed</p>
                  </div>
                  <div className="text-center p-3 bg-secondary/5 rounded-lg">
                    <p className="text-2xl font-bold font-mono text-secondary">${claim.paid_amount?.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Paid</p>
                  </div>
                  <div className="text-center p-3 bg-accent/5 rounded-lg">
                    <p className="text-2xl font-bold font-mono text-accent">${claim.patient_owed?.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">You Owe</p>
                  </div>
                </div>
              </Card>

              {/* Discrepancies */}
              <Card className="p-6">
                <h2 className="font-semibold text-primary mb-3">Discrepancies</h2>
                {claim.discrepancies?.length > 0 ? (
                  <div className="space-y-2">
                    {claim.discrepancies.map((d, i) => (
                      <div key={i} className="p-3 bg-accent/5 border border-accent/20 rounded-lg flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                        <div><p className="text-sm font-medium text-primary">{d.type}</p><p className="text-xs text-muted-foreground">{d.description}</p></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 bg-secondary/5 border border-secondary/20 rounded-lg flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-secondary" />
                    <p className="text-sm text-primary">No discrepancies found</p>
                  </div>
                )}
              </Card>

              {/* Denial Prediction */}
              {prediction && (
                <Card data-testid="denial-prediction" className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Shield className="w-5 h-5 text-accent" />
                    <h2 className="font-semibold text-primary">AI Denial Risk Assessment</h2>
                  </div>
                  <div className="flex items-center gap-4 mb-4">
                    <div className={`text-center p-4 rounded-xl min-w-[100px] ${
                      prediction.risk_score >= 60 ? "bg-accent/10" : prediction.risk_score >= 30 ? "bg-amber-50" : "bg-secondary/10"
                    }`}>
                      <p className={`text-3xl font-bold ${
                        prediction.risk_score >= 60 ? "text-accent" : prediction.risk_score >= 30 ? "text-amber-600" : "text-secondary"
                      }`}>{prediction.risk_score}%</p>
                      <p className="text-xs text-muted-foreground capitalize">{prediction.risk_level} Risk</p>
                    </div>
                    <div className="flex-1">
                      {prediction.risk_factors?.map((f, i) => (
                        <div key={i} className="text-sm text-muted-foreground mb-1">
                          {typeof f === "string" ? f : `${f.factor}: ${f.detail}`}
                        </div>
                      ))}
                    </div>
                  </div>
                  {prediction.recommendations?.length > 0 && (
                    <div className="border-t pt-3">
                      <p className="text-xs font-medium text-primary mb-2">Recommendations:</p>
                      {prediction.recommendations.map((r, i) => (
                        <p key={i} className="text-xs text-secondary ml-2 mb-1">- {r}</p>
                      ))}
                    </div>
                  )}
                  {prediction.appeal_success_probability > 0 && (
                    <p className="text-xs text-muted-foreground mt-2">Appeal success probability: {prediction.appeal_success_probability}%</p>
                  )}
                </Card>
              )}
            </div>

            {/* Right: Timeline */}
            <div>
              <Card className="p-6">
                <h2 className="font-semibold text-primary mb-4">Claim Journey</h2>
                <div className="relative">
                  {timeline.map((step, i) => (
                    <div key={i} className="flex gap-3 mb-6 last:mb-0">
                      <div className="flex flex-col items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${timelineColors[step.status]}`}>
                          {timelineIcons[step.icon] || timelineIcons.clock}
                        </div>
                        {i < timeline.length - 1 && <div className="w-0.5 flex-1 bg-slate-200 mt-1" />}
                      </div>
                      <div className="flex-1 pb-2">
                        <p className="text-sm font-medium text-primary">{step.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
                        {step.date && <p className="text-xs text-muted-foreground mt-1">{new Date(step.date).toLocaleDateString()}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </main>
      </div>

      {/* AI Explanation Dialog */}
      <Dialog open={showExplain} onOpenChange={setShowExplain}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Sparkles className="w-5 h-5 text-secondary" /> AI Explanation</DialogTitle>
            <DialogDescription>Understanding your claim in simple terms</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {explaining ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-secondary" />
              </div>
            ) : explanation ? (
              <p className="text-sm text-primary whitespace-pre-wrap leading-relaxed">{explanation}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Generating explanation...</p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={showPayment} onOpenChange={setShowPayment}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><CreditCard className="w-5 h-5" /> Make Payment</DialogTitle>
            <DialogDescription>Pay your balance for claim #{claim?.claim_number}</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="text-center p-4 bg-accent/5 rounded-lg">
              <p className="text-sm text-muted-foreground">Amount Due</p>
              <p className="text-3xl font-bold text-accent">${claim?.patient_owed?.toFixed(2)}</p>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Payment Amount</label>
              <input
                data-testid="payment-amount-input"
                type="number"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Enter amount"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {["Card", "HSA", "FSA"].map(m => (
                <Button key={m} variant="outline" size="sm" className="rounded-full text-xs">{m}</Button>
              ))}
            </div>
            <Button data-testid="confirm-payment-btn" className="w-full bg-secondary text-secondary-foreground" onClick={makePayment}>Confirm Payment</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
