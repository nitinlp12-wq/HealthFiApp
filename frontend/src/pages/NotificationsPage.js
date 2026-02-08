import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "@/components/Sidebar";
import { Bell, Check, AlertCircle, Clock, DollarSign, FileText } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [userRes, notifsRes] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/notifications`, { withCredentials: true }),
      ]);
      setUser(userRes.data);
      setNotifications(notifsRes.data);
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
    } catch (error) {
      console.error(error);
    }
  };

  const markAsRead = async (notifId) => {
    try {
      await axios.put(`${API}/notifications/${notifId}/read`, {}, { withCredentials: true });
      setNotifications(prev => prev.map(n => n.notif_id === notifId ? { ...n, read: true } : n));
    } catch (error) {
      toast.error("Failed to mark as read");
    }
  };

  const getIcon = (type) => {
    if (type?.includes("Denial") || type?.includes("Alert")) return <AlertCircle className="w-5 h-5 text-accent" />;
    if (type?.includes("Payment") || type?.includes("Due")) return <DollarSign className="w-5 h-5 text-amber-500" />;
    if (type?.includes("Document") || type?.includes("Processed")) return <FileText className="w-5 h-5 text-secondary" />;
    if (type?.includes("Escalation") || type?.includes("Connection") || type?.includes("Sync")) return <Check className="w-5 h-5 text-blue-500" />;
    return <Bell className="w-5 h-5 text-muted-foreground" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
      </div>
    );
  }

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div data-testid="notifications-page" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4">
            <h1 className="text-2xl font-heading font-bold text-primary">Notifications</h1>
            <p className="text-sm text-muted-foreground">{unread > 0 ? `${unread} unread` : "All caught up"}</p>
          </div>
        </header>
        <main className="p-8 max-w-3xl">
          <div className="space-y-3">
            {notifications.length > 0 ? notifications.map((notif) => (
              <Card
                key={notif.notif_id}
                data-testid={`notif-${notif.notif_id}`}
                className={`p-4 transition-all ${!notif.read ? "bg-secondary/5 border-secondary/20" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{getIcon(notif.type)}</div>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-primary">{notif.type}</p>
                    <p className="text-sm text-muted-foreground mt-1">{notif.message}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(notif.created_at).toLocaleString()}
                    </p>
                  </div>
                  {!notif.read && (
                    <Button variant="ghost" size="sm" onClick={() => markAsRead(notif.notif_id)}>
                      <Check className="w-4 h-4 mr-1" /> Mark read
                    </Button>
                  )}
                </div>
              </Card>
            )) : (
              <Card className="p-12 text-center">
                <Bell className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-primary mb-2">No notifications</h3>
                <p className="text-sm text-muted-foreground">You're all caught up</p>
              </Card>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
