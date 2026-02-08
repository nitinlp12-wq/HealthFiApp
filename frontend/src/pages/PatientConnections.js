import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import Sidebar from "@/components/Sidebar";
import { Check, Plus, Building2, Shield, RefreshCw, Wifi, WifiOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PatientConnections() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [insurance, setInsurance] = useState([]);
  const [providers, setProviders] = useState([]);
  const [syncSettings, setSyncSettings] = useState({
    auto_eob_fetch: false,
    auto_bill_fetch: false,
    auto_reconciliation: false,
  });
  const [connectingId, setConnectingId] = useState(null);
  const [syncingId, setSyncingId] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [userRes, connRes] = await Promise.all([
        axios.get(`${API}/auth/me`, { withCredentials: true }),
        axios.get(`${API}/connections`, { withCredentials: true }),
      ]);
      setUser(userRes.data);
      setInsurance(connRes.data.insurance);
      setProviders(connRes.data.providers);
      setSyncSettings(connRes.data.sync_settings);
    } catch (error) {
      console.error("Load error:", error);
      if (error.response?.status === 401) navigate("/login");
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

  const handleConnect = async (connectionId, name) => {
    if (user?.tier !== "pro" && user?.tier !== "enterprise") {
      toast.error("Upgrade to Pro to connect integrations");
      return;
    }
    setConnectingId(connectionId);
    try {
      await axios.post(`${API}/connections/${connectionId}/connect`, {}, { withCredentials: true });
      toast.success(`Connected to ${name}`);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || `Failed to connect to ${name}`);
    } finally {
      setConnectingId(null);
    }
  };

  const handleDisconnect = async (connectionId, name) => {
    setConnectingId(connectionId);
    try {
      await axios.delete(`${API}/connections/${connectionId}`, { withCredentials: true });
      toast.success(`Disconnected from ${name}`);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to disconnect");
    } finally {
      setConnectingId(null);
    }
  };

  const handleSync = async (connectionId, name) => {
    setSyncingId(connectionId);
    try {
      await axios.post(`${API}/connections/${connectionId}/sync`, {}, { withCredentials: true });
      toast.success(`Sync completed for ${name}`);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Sync failed");
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncSettingChange = async (key, value) => {
    const updated = { ...syncSettings, [key]: value };
    setSyncSettings(updated);
    try {
      await axios.put(`${API}/connections/sync-settings`, updated, { withCredentials: true });
      toast.success("Sync settings updated");
    } catch (error) {
      setSyncSettings(syncSettings);
      toast.error(error.response?.data?.detail || "Failed to update settings");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-secondary border-t-transparent" />
      </div>
    );
  }

  const isPro = user?.tier === "pro" || user?.tier === "enterprise";
  const totalConnected = [...insurance, ...providers].filter(c => c.connected).length;

  const renderConnectionCard = (conn) => (
    <Card key={conn.id} data-testid={`connection-${conn.id}`} className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            conn.connected ? "bg-secondary/10" : "bg-slate-100"
          }`}>
            {conn.connected ? (
              <Wifi className="w-6 h-6 text-secondary" />
            ) : (
              <Building2 className="w-6 h-6 text-slate-400" />
            )}
          </div>
          <div>
            <p className="font-medium text-primary">{conn.name}</p>
            <p className="text-sm text-muted-foreground">{conn.description}</p>
            {conn.connected && conn.connected_at && (
              <p className="text-xs text-secondary mt-1">
                Connected {new Date(conn.connected_at).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {conn.connected ? (
            <>
              <Button
                data-testid={`sync-${conn.id}`}
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={syncingId === conn.id}
                onClick={() => handleSync(conn.id, conn.name)}
              >
                {syncingId === conn.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-1" />
                )}
                Sync
              </Button>
              <Button
                data-testid={`disconnect-${conn.id}`}
                variant="outline"
                size="sm"
                className="rounded-full text-accent border-accent/30 hover:bg-accent/5"
                disabled={connectingId === conn.id}
                onClick={() => handleDisconnect(conn.id, conn.name)}
              >
                {connectingId === conn.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <WifiOff className="w-4 h-4 mr-1" />
                )}
                Disconnect
              </Button>
            </>
          ) : (
            <Button
              data-testid={`connect-${conn.id}`}
              size="sm"
              className="bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full"
              disabled={connectingId === conn.id || !isPro}
              onClick={() => handleConnect(conn.id, conn.name)}
            >
              {connectingId === conn.id ? (
                <Loader2 className="w-4 h-4 animate-spin mr-1" />
              ) : (
                <Plus className="w-4 h-4 mr-1" />
              )}
              Connect
            </Button>
          )}
        </div>
      </div>
    </Card>
  );

  return (
    <div data-testid="connections-page" className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      <div className="flex-1 ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="px-8 py-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-heading font-bold text-primary">Connections & Integrations</h1>
                <p className="text-sm text-muted-foreground">
                  {totalConnected > 0 
                    ? `${totalConnected} active connection${totalConnected > 1 ? 's' : ''} - auto-syncing your data`
                    : "Connect your insurance and provider portals for automatic data sync"
                  }
                </p>
              </div>
              {totalConnected > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary/10 rounded-full">
                  <div className="w-2 h-2 bg-secondary rounded-full animate-pulse" />
                  <span className="text-xs font-medium text-secondary">{totalConnected} Active</span>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="p-8 max-w-5xl">
          {!isPro && (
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
            <div className="grid gap-3">
              {insurance.map(renderConnectionCard)}
            </div>
          </div>

          {/* Provider Portal Connections */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-heading font-bold text-primary">Provider Portals</h2>
                <p className="text-sm text-muted-foreground">Auto-fetch medical bills and statements</p>
              </div>
            </div>
            <div className="grid gap-3">
              {providers.map(renderConnectionCard)}
            </div>
          </div>

          {/* Auto-Sync Settings */}
          {isPro && (
            <Card data-testid="sync-settings" className="p-6">
              <h3 className="font-semibold text-primary mb-4">Auto-Sync Settings</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-primary">Automatic EOB Fetch</p>
                    <p className="text-xs text-muted-foreground">Fetch new EOBs daily from connected insurers</p>
                  </div>
                  <Switch
                    data-testid="toggle-auto-eob"
                    checked={syncSettings.auto_eob_fetch}
                    onCheckedChange={(v) => handleSyncSettingChange("auto_eob_fetch", v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-primary">Automatic Bill Fetch</p>
                    <p className="text-xs text-muted-foreground">Fetch new bills from connected providers</p>
                  </div>
                  <Switch
                    data-testid="toggle-auto-bill"
                    checked={syncSettings.auto_bill_fetch}
                    onCheckedChange={(v) => handleSyncSettingChange("auto_bill_fetch", v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-primary">Auto-Reconciliation</p>
                    <p className="text-xs text-muted-foreground">Automatically match and reconcile fetched documents</p>
                  </div>
                  <Switch
                    data-testid="toggle-auto-recon"
                    checked={syncSettings.auto_reconciliation}
                    onCheckedChange={(v) => handleSyncSettingChange("auto_reconciliation", v)}
                  />
                </div>
              </div>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
