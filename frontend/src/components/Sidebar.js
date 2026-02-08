import { NavLink } from "react-router-dom";
import { FileHeart, Home, Upload, Settings, User, Link2, BarChart3, Bell, HelpCircle, LogOut, FileText, Sparkles, MessageSquare, Shield, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Sidebar({ user, onLogout }) {
  const role = user?.role || "patient";
  
  const patientLinks = [
    { to: "/patient/dashboard", icon: Home, label: "Dashboard" },
    { to: "/upload", icon: Upload, label: "Upload Documents" },
    { to: "/patient/documents", icon: FileText, label: "My Documents" },
    { to: "/patient/claims", icon: BarChart3, label: "My Claims" },
    { to: "/patient/reconciliation", icon: Sparkles, label: "Reconciliation", badge: "AI" },
    { to: "/disputes", icon: MessageSquare, label: "Disputes" },
    { to: "/patient/connections", icon: Link2, label: "Connections", badge: "Pro" },
    { to: "/notifications", icon: Bell, label: "Notifications" },
    { to: "/profile", icon: User, label: "Profile" },
    { to: "/settings", icon: Settings, label: "Settings" },
  ];
  
  const providerLinks = [
    { to: "/provider/dashboard", icon: Home, label: "Dashboard" },
    { to: "/upload", icon: Upload, label: "Upload" },
    { to: "/disputes", icon: MessageSquare, label: "Disputes" },
    { to: "/provider/connections", icon: Link2, label: "Integrations", badge: "Pro" },
    { to: "/notifications", icon: Bell, label: "Notifications" },
    { to: "/profile", icon: User, label: "Profile" },
    { to: "/settings", icon: Settings, label: "Settings" },
  ];
  
  const payerLinks = [
    { to: "/payer/dashboard", icon: Home, label: "Dashboard" },
    { to: "/payer/analytics", icon: BarChart3, label: "Analytics" },
    { to: "/disputes", icon: MessageSquare, label: "Disputes" },
    { to: "/payer/connections", icon: Link2, label: "Integrations", badge: "Pro" },
    { to: "/notifications", icon: Bell, label: "Notifications" },
    { to: "/profile", icon: User, label: "Profile" },
    { to: "/settings", icon: Settings, label: "Settings" },
  ];
  
  const links = role === "provider" ? providerLinks : role === "payer" ? payerLinks : patientLinks;
  
  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-white border-r border-border flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-2">
          <FileHeart className="w-8 h-8 text-secondary" />
          <div>
            <h1 className="text-xl font-heading font-bold text-primary">HealthFinance AI</h1>
            {user?.tier === "pro" && (
              <span className="text-xs text-secondary font-medium">Pro Plan</span>
            )}
          </div>
        </div>
      </div>
      
      {/* User Info */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={user?.picture} />
            <AvatarFallback className="bg-secondary/10 text-secondary">
              {user?.name?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-primary truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground capitalize">{role}</p>
          </div>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4">
        <div className="space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-secondary/10 text-secondary"
                    : "text-muted-foreground hover:bg-slate-50 hover:text-primary"
                }`
              }
            >
              <link.icon className="w-5 h-5" />
              <span className="flex-1">{link.label}</span>
              {link.badge && (
                <span className="text-xs px-2 py-0.5 bg-accent/10 text-accent rounded-full font-medium">
                  {link.badge}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
      
      {/* Footer */}
      <div className="p-4 border-t border-border space-y-2">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground hover:text-primary"
        >
          <HelpCircle className="w-4 h-4 mr-2" />
          Help & Support
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground hover:text-accent"
          onClick={onLogout}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Logout
        </Button>
      </div>
    </div>
  );
}