import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FileHeart, ArrowLeft, Sparkles, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ClaimDetail() {
  const navigate = useNavigate();
  const { claimId } = useParams();
  const [claim, setClaim] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [loadingExplanation, setLoadingExplanation] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadClaim = async () => {
      try {
        const response = await axios.get(`${API}/claims/${claimId}`, { withCredentials: true });
        setClaim(response.data);
      } catch (error) {
        console.error("Claim load error:", error);
        toast.error("Could not load claim details");
        navigate(-1);
      } finally {
        setLoading(false);
      }
    };

    loadClaim();
  }, [claimId, navigate]);

  const handleGetExplanation = async () => {
    setLoadingExplanation(true);
    try {
      const response = await axios.post(`${API}/claims/${claimId}/explain`, {}, { withCredentials: true });
      setExplanation(response.data.explanation);
    } catch (error) {
      console.error("Explanation error:", error);
      toast.error("Could not generate explanation");
    } finally {
      setLoadingExplanation(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
      </div>
    );
  }

  if (!claim) return null;

  const statusIcon = {
    paid: <CheckCircle className="w-5 h-5 text-secondary" />,
    denied: <AlertCircle className="w-5 h-5 text-accent" />,
    submitted: <Clock className="w-5 h-5 text-muted-foreground" />,
    in_review: <Clock className="w-5 h-5 text-muted-foreground" />,
    appealed: <Clock className="w-5 h-5 text-muted-foreground" />
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 py-4">
            <Button
              data-testid="back-btn"
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <FileHeart className="w-8 h-8 text-secondary" />
              <span className="text-2xl font-heading font-bold text-primary">Claim Details</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Claim Header */}
        <div className="bg-white rounded-2xl border border-border shadow-sm p-8 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                {statusIcon[claim.status] || <Clock className="w-5 h-5" />}
                <h1 className="text-3xl font-heading font-bold text-primary">Claim #{claim.claim_number}</h1>
              </div>
              <p className="text-sm text-muted-foreground">Service Date: {claim.service_date}</p>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  data-testid="explain-btn"
                  className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full"
                  onClick={handleGetExplanation}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Explain This Claim
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-secondary" />
                    AI Explanation
                  </DialogTitle>
                </DialogHeader>
                <div className="py-4">
                  {loadingExplanation ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-4 border-secondary border-t-transparent" />
                    </div>
                  ) : explanation ? (
                    <div className="prose prose-sm max-w-none">
                      <p className="text-sm text-primary whitespace-pre-wrap">{explanation}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Click the button to generate an explanation</p>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Status Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-slate-50">
            <span className="text-sm font-medium text-primary capitalize">{claim.status.replace('_', ' ')}</span>
          </div>
        </div>

        {/* Financial Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-2xl border border-border shadow-sm p-6">
            <h2 className="text-lg font-heading font-semibold text-primary mb-4">Financial Summary</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-border">
                <span className="text-sm text-muted-foreground">Billed Amount</span>
                <span className="text-lg font-mono font-semibold text-primary">
                  ${claim.billed_amount?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-border">
                <span className="text-sm text-muted-foreground">Allowed Amount</span>
                <span className="text-lg font-mono font-semibold text-primary">
                  ${claim.allowed_amount?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-border">
                <span className="text-sm text-muted-foreground">Insurance Paid</span>
                <span className="text-lg font-mono font-semibold text-secondary">
                  ${claim.paid_amount?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-base font-medium text-primary">You Owe</span>
                <span className="text-2xl font-mono font-bold text-accent">
                  ${claim.patient_owed?.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Discrepancies */}
          <div className="bg-white rounded-2xl border border-border shadow-sm p-6">
            <h2 className="text-lg font-heading font-semibold text-primary mb-4">Discrepancies</h2>
            {claim.discrepancies && claim.discrepancies.length > 0 ? (
              <div className="space-y-3">
                {claim.discrepancies.map((disc, index) => (
                  <div key={index} className="flex items-start gap-2 p-3 bg-accent/5 border border-accent/20 rounded-lg">
                    <AlertCircle className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-primary">{disc.type}</p>
                      <p className="text-xs text-muted-foreground">{disc.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 p-4 bg-secondary/5 border border-secondary/20 rounded-lg">
                <CheckCircle className="w-5 h-5 text-secondary" />
                <p className="text-sm text-primary">No discrepancies found. This claim looks good!</p>
              </div>
            )}
          </div>
        </div>

        {/* Additional Information */}
        <div className="bg-white rounded-2xl border border-border shadow-sm p-6">
          <h2 className="text-lg font-heading font-semibold text-primary mb-4">Additional Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Patient ID</p>
              <p className="text-sm font-mono text-primary">{claim.patient_id}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Provider ID</p>
              <p className="text-sm font-mono text-primary">{claim.provider_id || "N/A"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Payer ID</p>
              <p className="text-sm font-mono text-primary">{claim.payer_id || "N/A"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Claim ID</p>
              <p className="text-sm font-mono text-primary">{claim.claim_id}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}