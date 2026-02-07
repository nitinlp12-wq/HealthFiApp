import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import Sidebar from "@/components/Sidebar";
import { Link2, Check, X, Plus, Building2, Shield } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PatientConnections() {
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
      
      if (response.data.tier !== "pro") {
        toast.error("This feature is only available on Pro plan");
        setTimeout(() => navigate("/patient/dashboard"), 2000);
      }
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

  const insuranceProviders = [
    { id: "bluecross", name: "BlueCross BlueShield", connected: false, type: "Insurance" },
    { id: "aetna", name: "Aetna", connected: false, type: "Insurance" },
    { id: "cigna", name: "Cigna", connected: false, type: "Insurance" },
    { id: "united", name: "UnitedHealthcare", connected: false, type: "Insurance" },
  ];

  const providerPortals = [
    { id: "mychart", name: "MyChart", connected: false, type: "Provider Portal" },
    { id: "followmyhealth", name: "FollowMyHealth", connected: false, type: "Provider Portal" },
    { id: "patient_fusion", name: "Patient Fusion", connected: false, type: "Provider Portal" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4">
            <div>
              <h1 className="text-2xl font-heading font-bold text-primary">Connections & Integrations</h1>
              <p className="text-sm text-muted-foreground">Connect your insurance and provider portals for automatic data sync</p>
            </div>
          </div>
        </header>

        <main className="p-8 max-w-5xl">
          {/* Pro Feature Banner */}
          {user?.tier !== "pro" && (
            <Card className="p-6 bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20 mb-6">
              <div className="flex items-center gap-3">
                <Shield className="w-6 h-6 text-accent" />
                <div className="flex-1">
                  <h3 className="font-semibold text-primary">Pro Feature</h3>
                  <p className="text-sm text-muted-foreground">Upgrade to Pro to automatically fetch EOBs and bills from your insurance and providers</p>
                </div>
                <Button className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-full">
                  Upgrade to Pro
                </Button>
              </div>
            </Card>
          )}

          {/* Insurance Connections */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-secondary/10 rounded-xl flex items-center justify-center">
                <Shield className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <h2 className="text-xl font-heading font-bold text-primary">Insurance Payers</h2>
                <p className="text-sm text-muted-foreground">Auto-fetch EOBs and eligibility information</p>
              </div>
            </div>
            
            <div className="grid gap-4">
              {insuranceProviders.map((provider) => (
                <Card key={provider.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-slate-600" />
                      </div>
                      <div>
                        <p className="font-medium text-primary">{provider.name}</p>
                        <p className="text-sm text-muted-foreground">{provider.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {provider.connected ? (
                        <>
                          <span className="flex items-center gap-2 text-sm text-secondary">
                            <Check className="w-4 h-4" />
                            Connected
                          </span>
                          <Button variant="outline" size="sm" className="rounded-full">
                            Disconnect
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full">
                          <Plus className="w-4 h-4 mr-2" />
                          Connect
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Provider Portal Connections */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-heading font-bold text-primary">Provider Portals</h2>
                <p className="text-sm text-muted-foreground">Auto-fetch medical bills and statements</p>
              </div>
            </div>
            
            <div className="grid gap-4">
              {providerPortals.map((portal) => (
                <Card key={portal.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-slate-600" />
                      </div>
                      <div>
                        <p className="font-medium text-primary">{portal.name}</p>
                        <p className="text-sm text-muted-foreground">{portal.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {portal.connected ? (
                        <>
                          <span className="flex items-center gap-2 text-sm text-secondary">
                            <Check className="w-4 h-4" />
                            Connected
                          </span>
                          <Button variant="outline" size="sm" className="rounded-full">
                            Disconnect
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full">
                          <Plus className="w-4 h-4 mr-2" />
                          Connect
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Auto-Sync Settings */}
          <Card className="mt-8 p-6">
            <h3 className="font-semibold text-primary mb-4">Auto-Sync Settings</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Automatic EOB Fetch</p>
                  <p className="text-xs text-muted-foreground">Fetch new EOBs daily from connected insurers</p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Automatic Bill Fetch</p>
                  <p className="text-xs text-muted-foreground">Fetch new bills from connected providers</p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-primary">Auto-Reconciliation</p>
                  <p className="text-xs text-muted-foreground">Automatically match and reconcile fetched documents</p>
                </div>
                <Switch />
              </div>
            </div>
          </Card>
        </main>
      </div>
    </div>
  );
}