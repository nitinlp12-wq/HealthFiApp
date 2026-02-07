import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import Sidebar from "@/components/Sidebar";
import { Bell, Mail, Shield } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function SettingsPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`, { withCredentials: true });
      setUser(response.data);
    } catch (error) {
      console.error("Load error:", error);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4">
            <h1 className="text-2xl font-heading font-bold text-primary">Settings</h1>
            <p className="text-sm text-muted-foreground">Manage your preferences and notifications</p>
          </div>
        </header>

        <main className="p-8 max-w-3xl">
          <Card className="p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Bell className="w-5 h-5 text-secondary" />
              <h2 className="text-lg font-heading font-semibold text-primary">Notifications</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">New Bills & EOBs</p>
                  <p className="text-xs text-muted-foreground">Get notified when new documents are available</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Payment Due Reminders</p>
                  <p className="text-xs text-muted-foreground">Reminders 7 days before payment due date</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Claim Denials</p>
                  <p className="text-xs text-muted-foreground">Immediate notification of denied claims</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Discrepancy Alerts</p>
                  <p className="text-xs text-muted-foreground">Notify when reconciliation finds issues</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </Card>

          <Card className="p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Mail className="w-5 h-5 text-secondary" />
              <h2 className="text-lg font-heading font-semibold text-primary">Email Preferences</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Weekly Summary</p>
                  <p className="text-xs text-muted-foreground">Weekly digest of your healthcare finances</p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Product Updates</p>
                  <p className="text-xs text-muted-foreground">New features and improvements</p>
                </div>
                <Switch />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Shield className="w-5 h-5 text-secondary" />
              <h2 className="text-lg font-heading font-semibold text-primary">Privacy & Security</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Two-Factor Authentication</p>
                  <p className="text-xs text-muted-foreground">Add an extra layer of security</p>
                </div>
                <Button variant="outline" size="sm" className="rounded-full">
                  Enable
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Session Management</p>
                  <p className="text-xs text-muted-foreground">View and manage active sessions</p>
                </div>
                <Button variant="outline" size="sm" className="rounded-full">
                  Manage
                </Button>
              </div>
            </div>
          </Card>
        </main>
      </div>
    </div>
  );
}