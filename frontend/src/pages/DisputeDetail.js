import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import Sidebar from "@/components/Sidebar";
import { MessageSquare, Send, CheckCircle, Clock, AlertCircle, ArrowLeft, User, Building2, Shield } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function DisputeDetail() {
  const navigate = useNavigate();
  const { disputeId } = useParams();
  const [user, setUser] = useState(null);
  const [dispute, setDispute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => { loadData(); }, [disputeId]);

  const loadData = async () => {
    try {
      const [userRes, dispRes] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/disputes/${disputeId}`, { withCredentials: true }),
      ]);
      setUser(userRes.data);
      setDispute(dispRes.data);
    } catch (error) {
      if (error.response?.status === 404) toast.error("Dispute not found");
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try { await axios.post(`${API}/auth/logout`, {}, { withCredentials: true }); navigate("/login"); } catch(e) {}
  };

  const sendMessage = async () => {
    if (!message.trim()) return;
    setSending(true);
    try {
      await axios.post(`${API}/disputes/${disputeId}/message`, { message: message.trim() }, { withCredentials: true });
      setMessage("");
      toast.success("Message sent");
      loadData();
    } catch (error) {
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const resolveDispute = async (resolution) => {
    try {
      await axios.put(`${API}/disputes/${disputeId}/resolve`, { resolution }, { withCredentials: true });
      toast.success(`Dispute ${resolution}`);
      loadData();
    } catch (error) {
      toast.error("Failed to resolve dispute");
    }
  };

  const roleIcon = (role) => {
    if (role === "patient") return <User className="w-4 h-4" />;
    if (role === "provider") return <Building2 className="w-4 h-4" />;
    return <Shield className="w-4 h-4" />;
  };

  const roleColor = (role) => {
    if (role === "patient") return "bg-blue-500";
    if (role === "provider") return "bg-secondary";
    return "bg-purple-500";
  };

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
    </div>
  );

  return (
    <div data-testid="dispute-detail-page" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4">
            <Button variant="ghost" size="sm" className="mb-2" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4 mr-1" /> Back
            </Button>
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-heading font-bold text-primary">Dispute: {dispute?.claim_number}</h1>
                <div className="flex items-center gap-3 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${dispute?.status === "open" ? "bg-amber-100 text-amber-700" : "bg-secondary/10 text-secondary"}`}>{dispute?.status}</span>
                  <span className="text-xs text-muted-foreground">Created {new Date(dispute?.created_at).toLocaleDateString()}</span>
                  {dispute?.disputed_amount > 0 && <span className="text-xs font-mono text-accent">Disputed: ${dispute.disputed_amount.toFixed(2)}</span>}
                </div>
              </div>
              {dispute?.status === "open" && (
                <div className="flex gap-2">
                  <Button data-testid="resolve-btn" size="sm" className="bg-secondary text-secondary-foreground rounded-full" onClick={() => resolveDispute("resolved")}>
                    <CheckCircle className="w-3 h-3 mr-1" /> Resolve
                  </Button>
                  <Button data-testid="reject-btn" size="sm" variant="outline" className="rounded-full text-accent" onClick={() => resolveDispute("rejected")}>
                    Reject
                  </Button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="p-8 max-w-3xl">
          {/* Reason */}
          {dispute?.reason && (
            <Card className="p-4 mb-6 bg-slate-50 border-slate-200">
              <p className="text-sm font-medium text-primary mb-1">Dispute Reason</p>
              <p className="text-sm text-muted-foreground">{dispute.reason}</p>
            </Card>
          )}

          {/* Messages Thread */}
          <div className="space-y-4 mb-6">
            {dispute?.messages?.map((msg) => {
              const isMe = msg.sender_id === user?.user_id;
              return (
                <div key={msg.msg_id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-lg ${isMe ? "items-end" : "items-start"}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white ${roleColor(msg.sender_role)}`}>
                        {roleIcon(msg.sender_role)}
                      </div>
                      <span className="text-xs font-medium text-primary">{msg.sender_name}</span>
                      <span className="text-xs text-muted-foreground capitalize">({msg.sender_role})</span>
                    </div>
                    <div className={`p-3 rounded-xl ${isMe ? "bg-secondary/10 border-secondary/20" : "bg-white border-border"} border`}>
                      <p className="text-sm text-primary">{msg.content}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(msg.created_at).toLocaleString()}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Message Input */}
          {dispute?.status === "open" && (
            <Card className="p-4">
              <div className="flex gap-3">
                <Textarea
                  data-testid="dispute-message-input"
                  placeholder="Type your message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="min-h-[60px]"
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }}}
                />
                <Button data-testid="send-message-btn" className="bg-secondary text-secondary-foreground self-end rounded-full" onClick={sendMessage} disabled={sending || !message.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
