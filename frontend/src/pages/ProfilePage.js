import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Sidebar from "@/components/Sidebar";
import { User, Mail, Shield, Building } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ProfilePage() {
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
            <h1 className="text-2xl font-heading font-bold text-primary">Profile</h1>
            <p className="text-sm text-muted-foreground">Manage your account information</p>
          </div>
        </header>

        <main className="p-8 max-w-3xl">
          <Card className="p-6">
            <div className="space-y-6">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <div className="relative mt-2">
                  <User className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="name"
                    className="pl-10"
                    value={user?.name || ""}
                    disabled
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email</Label>
                <div className="relative mt-2">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    className="pl-10"
                    value={user?.email || ""}
                    disabled
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="role">Role</Label>
                <div className="relative mt-2">
                  <Shield className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="role"
                    className="pl-10 capitalize"
                    value={user?.role || ""}
                    disabled
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="tier">Plan</Label>
                <div className="relative mt-2">
                  <Building className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="tier"
                    className="pl-10 capitalize"
                    value={user?.tier || ""}
                    disabled
                  />
                </div>
              </div>
            </div>
          </Card>

          {user?.tier !== "pro" && (
            <Card className="mt-6 p-6 bg-gradient-to-br from-primary to-secondary text-white">
              <h3 className="text-lg font-heading font-bold mb-2">Upgrade to Pro</h3>
              <p className="text-sm text-white/90 mb-4">
                Unlock unlimited uploads, AI model choice, and automatic integrations
              </p>
              <Button className="bg-white text-primary hover:bg-white/90 rounded-full">
                Upgrade Now - $99/month
              </Button>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}