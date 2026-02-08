import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Sidebar from "@/components/Sidebar";
import { FileText, CheckCircle, AlertCircle, Clock, AlertTriangle, Upload, Download, Filter, Sparkles, RefreshCw, Trash2, Archive } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function MyDocuments() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [filteredDocs, setFilteredDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [showAIFix, setShowAIFix] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterDocuments();
  }, [documents, filterStatus]);

  const loadData = async () => {
    try {
      const [userResponse, docsResponse] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/documents`, { withCredentials: true })
      ]);
      
      setUser(userResponse.data);
      setDocuments(docsResponse.data);
    } catch (error) {
      console.error("Load error:", error);
      toast.error("Please log in to continue");
      navigate("/login");
    } finally {
      setLoading(false);
    }
  };

  const filterDocuments = () => {
    if (filterStatus === "all") {
      setFilteredDocs(documents);
    } else {
      setFilteredDocs(documents.filter(doc => doc.ocr_status === filterStatus));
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

  const getDocumentHealth = () => {
    if (documents.length === 0) return { score: 100, reconciled: 0, needReview: 0, pending: 0 };
    
    const reconciled = documents.filter(d => d.ocr_status === "completed").length;
    const needReview = documents.filter(d => d.ocr_status === "failed").length;
    const pending = documents.filter(d => d.ocr_status === "pending" || d.ocr_status === "processing").length;
    
    const score = Math.round((reconciled / documents.length) * 100);
    
    return { score, reconciled, needReview, pending };
  };

  const getStatusBadge = (status) => {
    const badges = {
      completed: { icon: CheckCircle, text: "Reconciled", bg: "bg-secondary/10", text_color: "text-secondary", border: "border-secondary/20" },
      failed: { icon: AlertCircle, text: "Review Needed", bg: "bg-accent/10", text_color: "text-accent", border: "border-accent/20" },
      processing: { icon: Clock, text: "Processing", bg: "bg-blue-500/10", text_color: "text-blue-600", border: "border-blue-500/20" },
      pending: { icon: Clock, text: "Pending", bg: "bg-slate-100", text_color: "text-slate-600", border: "border-slate-200" },
    };
    
    return badges[status] || badges.pending;
  };

  const handleAIFix = (doc) => {
    setSelectedDoc(doc);
    setShowAIFix(true);
  };

  const handleReupload = async () => {
    setShowAIFix(false);
    toast.success("Redirecting to upload page...");
    // Delete the failed document
    if (selectedDoc) {
      try {
        await axios.delete(`${API}/documents/${selectedDoc.doc_id}`, { withCredentials: true });
        toast.info(`Removed ${selectedDoc.filename} - please upload a clearer version`);
      } catch (error) {
        console.error("Delete error:", error);
      }
    }
    navigate("/upload");
  };

  const handleManualEntry = async () => {
    setShowAIFix(false);
    if (!selectedDoc) return;
    
    // Prompt for manual data entry
    const billed = prompt("Enter billed amount (e.g., 450.00):");
    const allowed = prompt("Enter allowed amount (e.g., 350.00):");
    const paid = prompt("Enter insurance paid amount (e.g., 280.00):");
    
    if (billed && allowed && paid) {
      try {
        // Update document with manual data
        await axios.put(`${API}/documents/${selectedDoc.doc_id}/manual-data`, {
          billed_amount: parseFloat(billed),
          allowed_amount: parseFloat(allowed),
          paid_amount: parseFloat(paid)
        }, { withCredentials: true });
        
        toast.success("Manual data saved! Document updated.");
        // Reload documents
        loadData();
      } catch (error) {
        console.error("Manual entry error:", error);
        toast.error("Failed to save manual data");
      }
    } else {
      toast.info("Manual entry cancelled");
    }
  };

  const handleGenerateDispute = async () => {
    setShowAIFix(false);
    if (!selectedDoc) return;
    
    toast.info("Generating dispute letter with AI...");
    
    try {
      const response = await axios.post(`${API}/documents/${selectedDoc.doc_id}/generate-dispute`, {}, 
        { withCredentials: true }
      );
      
      // Show the generated letter in a new modal or download
      const disputeLetter = response.data.dispute_letter;
      
      // Create a downloadable file
      const blob = new Blob([disputeLetter], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Dispute_Letter_${selectedDoc.filename}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success("Dispute letter generated and downloaded!");
    } catch (error) {
      console.error("Dispute generation error:", error);
      toast.error("Failed to generate dispute letter");
    }
  };
  
  const handleAcceptAdjustment = async () => {
    setShowAIFix(false);
    if (!selectedDoc) return;
    
    try {
      // Mark document as accepted
      await axios.put(`${API}/documents/${selectedDoc.doc_id}`, {
        status: "accepted",
        ocr_status: "completed"
      }, { withCredentials: true });
      
      toast.success("Adjustment accepted. Document marked as resolved.");
      loadData();
    } catch (error) {
      console.error("Accept error:", error);
      toast.error("Failed to accept adjustment");
    }
  };
  
  const handleEscalate = async () => {
    setShowAIFix(false);
    if (!selectedDoc) return;
    
    toast.info("Creating escalation to provider...");
    
    try {
      const response = await axios.post(`${API}/documents/${selectedDoc.doc_id}/escalate`, {
        escalation_type: "provider",
        message: `Discrepancy found in ${selectedDoc.filename}. Please review.`
      }, { withCredentials: true });
      
      toast.success("Escalation sent to provider. You'll be notified of their response.");
    } catch (error) {
      console.error("Escalation error:", error);
      toast.error("Failed to escalate to provider");
    }
  };
  
  const handleSkipForNow = () => {
    setShowAIFix(false);
    toast.info("Skipped. You can fix this document later from My Documents page.");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
      </div>
    );
  }

  const health = getDocumentHealth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-heading font-bold text-primary">My Documents</h1>
                <p className="text-sm text-muted-foreground">All your EOBs, bills, and claims in one place</p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="rounded-full">
                  <Download className="w-4 h-4 mr-2" />
                  Export Report
                </Button>
                <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full" onClick={() => navigate("/upload")}>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload New
                </Button>
              </div>
            </div>
          </div>
        </header>

        <main className="p-8">
          {/* Document Health Score */}
          <Card className="p-6 mb-6 bg-gradient-to-br from-secondary/5 to-secondary/10 border-secondary/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="40" cy="40" r="36" stroke="#F1F5F9" strokeWidth="8" fill="none" />
                    <circle
                      cx="40"
                      cy="40"
                      r="36"
                      stroke="#14B8A6"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 36}`}
                      strokeDashoffset={`${2 * Math.PI * 36 * (1 - health.score / 100)}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xl font-bold text-secondary">{health.score}%</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-heading font-bold text-primary mb-1">Document Health Score</h3>
                  <p className="text-sm text-muted-foreground">Your documents are {health.score >= 90 ? "excellent" : health.score >= 70 ? "good" : "needs attention"}</p>
                </div>
              </div>
              <div className="flex gap-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-secondary">{health.reconciled}</p>
                  <p className="text-xs text-muted-foreground">Reconciled</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-accent">{health.needReview}</p>
                  <p className="text-xs text-muted-foreground">Need Review</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">{health.pending}</p>
                  <p className="text-xs text-muted-foreground">Pending</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Filters */}
          <Card className="p-4 mb-6">
            <div className="flex items-center gap-4">
              <Filter className="w-5 h-5 text-muted-foreground" />
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Documents</SelectItem>
                  <SelectItem value="completed">Reconciled</SelectItem>
                  <SelectItem value="failed">Review Needed</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
              <Input placeholder="Search documents..." className="max-w-xs" />
            </div>
          </Card>

          {/* Documents Timeline */}
          <div className="space-y-3">
            {filteredDocs.length > 0 ? (
              filteredDocs.map((doc, index) => {
                const badge = getStatusBadge(doc.ocr_status);
                const BadgeIcon = badge.icon;
                
                return (
                  <Card key={doc.doc_id} className="p-5 hover:shadow-md transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        {/* Date Badge */}
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {new Date(doc.upload_date).toLocaleDateString('en-US', { month: 'short' })}
                          </div>
                          <div className="text-2xl font-bold text-primary">
                            {new Date(doc.upload_date).getDate()}
                          </div>
                        </div>
                        
                        {/* Document Icon */}
                        <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                          <FileText className="w-6 h-6 text-slate-600" />
                        </div>
                        
                        {/* Document Info */}
                        <div className="flex-1">
                          <p className="font-medium text-primary mb-1">{doc.filename}</p>
                          <p className="text-sm text-muted-foreground capitalize">{doc.doc_type} • Uploaded {new Date(doc.upload_date).toLocaleTimeString()}</p>
                        </div>
                      </div>
                      
                      {/* Status & Actions */}
                      <div className="flex items-center gap-3">
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${badge.bg} ${badge.border}`}>
                          <BadgeIcon className={`w-4 h-4 ${badge.text_color}`} />
                          <span className={`text-xs font-medium ${badge.text_color}`}>{badge.text}</span>
                        </div>
                        
                        {doc.ocr_status === "failed" && (
                          <Button
                            size="sm"
                            className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full"
                            onClick={() => handleAIFix(doc)}
                          >
                            <Sparkles className="w-3 h-3 mr-2" />
                            Fix Now
                          </Button>
                        )}
                        
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Archive className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Audit Trail */}
                    {doc.ocr_status === "completed" && (
                      <div className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
                        Uploaded {new Date(doc.upload_date).toLocaleString()} → OCR complete → Reconciled
                      </div>
                    )}
                  </Card>
                );
              })
            ) : (
              <Card className="p-12 text-center">
                <FileText className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-primary mb-2">
                  {filterStatus === "all" ? "No documents yet" : "No documents match this filter"}
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Upload your first EOB or medical bill to get started
                </p>
                <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full" onClick={() => navigate("/upload")}>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Document
                </Button>
              </Card>
            )}
          </div>
        </main>
      </div>

      {/* AI Fix Assistant Modal */}
      <Dialog open={showAIFix} onOpenChange={setShowAIFix}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Sparkles className="w-6 h-6 text-secondary" />
              AI Fix Assistant
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="p-4 bg-secondary/5 border border-secondary/20 rounded-lg">
              <p className="text-sm text-primary mb-4">
                Hi {user?.name}, I found issues with <span className="font-semibold">"{selectedDoc?.filename}"</span>
              </p>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-border">
                  <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-accent">1</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-primary mb-2">OCR couldn't read some amounts clearly</p>
                    <div className="flex items-center gap-2 text-xs text-secondary mb-3">
                      <Sparkles className="w-3 h-3" />
                      <span>AI Suggestion: Try re-uploading a clearer image or enter amounts manually</span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="rounded-full" onClick={handleReupload}>
                        <RefreshCw className="w-3 h-3 mr-2" />
                        Re-upload
                      </Button>
                      <Button size="sm" variant="outline" className="rounded-full" onClick={handleManualEntry}>
                        Manual Entry
                      </Button>
                      <Button size="sm" variant="ghost" className="rounded-full" onClick={handleSkipForNow}>
                        Skip for now
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-border">
                  <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-accent">2</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-primary mb-2">$150 billed vs $75 allowed - DISCREPANCY</p>
                    <div className="flex items-center gap-2 text-xs text-secondary mb-3">
                      <Sparkles className="w-3 h-3" />
                      <span>AI Explanation: This is likely a contract adjustment. Your insurer only pays contracted rates.</span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full" onClick={handleGenerateDispute}>
                        Generate Dispute Letter
                      </Button>
                      <Button size="sm" variant="outline" className="rounded-full" onClick={handleAcceptAdjustment}>
                        Accept Adjustment
                      </Button>
                      <Button size="sm" variant="outline" className="rounded-full" onClick={handleEscalate}>
                        Escalate to Provider
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAIFix(false)}>Close</Button>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                Contact Support
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}