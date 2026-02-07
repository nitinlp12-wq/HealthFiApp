import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { FileHeart, Shield, TrendingUp, Users, Check, Zap, ArrowRight } from "lucide-react";

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-2">
              <FileHeart className="w-8 h-8 text-secondary" />
              <span className="text-2xl font-heading font-bold text-primary">HealthFinance AI</span>
            </div>
            <div className="flex gap-3">
              <Button
                data-testid="header-login-btn"
                variant="outline"
                className="rounded-full"
                onClick={() => navigate("/login")}
              >
                Log In
              </Button>
              <Button
                data-testid="header-signup-btn"
                className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full"
                onClick={() => navigate("/register")}
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1759270463243-414a287681be"
            alt="Abstract medical technology"
            className="w-full h-full object-cover opacity-10"
          />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-primary tracking-tight mb-6">
              Healthcare Billing,{" "}
              <span className="text-secondary">Finally Clear</span>
            </h1>
            <p className="text-lg leading-relaxed text-slate-600 mb-8 max-w-2xl mx-auto">
              AI-powered reconciliation for patients, providers, and payers. Understand every claim, catch every discrepancy, and reduce billing stress.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Button
                data-testid="hero-get-started-btn"
                size="lg"
                className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-8 rounded-full font-medium transition-all shadow-md hover:shadow-lg"
                onClick={() => navigate("/register")}
              >
                Get Started Free
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
              <Button
                data-testid="hero-learn-more-btn"
                size="lg"
                variant="outline"
                className="h-12 px-8 rounded-full font-medium"
              >
                Learn More
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-semibold text-primary tracking-tight mb-4">
              Built for Everyone in Healthcare Finance
            </h2>
            <p className="text-base text-slate-600 max-w-2xl mx-auto">
              One platform, three powerful experiences
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* For Patients */}
            <div className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all p-8">
              <div className="mb-6">
                <img
                  src="https://images.unsplash.com/photo-1767411354923-b22cb2e02ea2"
                  alt="Happy family"
                  className="w-full h-48 object-cover rounded-xl mb-6"
                />
                <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center mb-4">
                  <FileHeart className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="text-2xl font-heading font-semibold text-primary mb-3">
                  For Patients & Families
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Simple dashboards that track your out-of-pocket spend, deductibles, and claim status in plain English.
                </p>
              </div>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Household spending tracker</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Deductible progress</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">AI explains every bill</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Smart notifications</span>
                </li>
              </ul>
            </div>

            {/* For Providers */}
            <div className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all p-8">
              <div className="mb-6">
                <img
                  src="https://images.unsplash.com/photo-1758691461888-b74515208d7a"
                  alt="Doctor consulting"
                  className="w-full h-48 object-cover rounded-xl mb-6"
                />
                <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="text-2xl font-heading font-semibold text-primary mb-3">
                  For Healthcare Providers
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Work queues for denials, underpayments, and discrepancies. Speed up reimbursement with smart analytics.
                </p>
              </div>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Outstanding balance tracking</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Denial management</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Automated reconciliation</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Analytics & reporting</span>
                </li>
              </ul>
            </div>

            {/* For Payers */}
            <div className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all p-8">
              <div className="mb-6">
                <div className="w-full h-48 bg-gradient-to-br from-primary/5 to-secondary/5 rounded-xl mb-6 flex items-center justify-center">
                  <Users className="w-20 h-20 text-secondary/20" />
                </div>
                <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="text-2xl font-heading font-semibold text-primary mb-3">
                  For Insurance Payers
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Population-level insights, denial patterns, and collaborative tools to work with providers seamlessly.
                </p>
              </div>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Claim trend analytics</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Denial pattern detection</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Provider collaboration</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Overpayment recovery</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-semibold text-primary tracking-tight mb-4">
              Pricing That Works For Everyone
            </h2>
            <p className="text-base text-slate-600">
              From solo practitioners to large enterprises - we've got you covered
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* FREE Plan */}
            <div className="bg-white rounded-2xl border border-border shadow-sm p-8">
              <div className="mb-6">
                <h3 className="text-2xl font-heading font-semibold text-primary mb-2">FREE</h3>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-bold text-primary">$0</span>
                  <span className="text-muted-foreground">/forever</span>
                </div>
                <p className="text-sm text-muted-foreground">For patients & solo providers</p>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">10 document uploads/month</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Basic reconciliation</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Simple dashboards</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Mobile app access</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Email support</span>
                </li>
              </ul>
              <Button
                data-testid="free-plan-btn"
                className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-full h-11"
                onClick={() => navigate("/register")}
              >
                Start Free Forever
              </Button>
            </div>

            {/* Pro Plan */}
            <div className="bg-primary text-primary-foreground rounded-2xl border-2 border-secondary shadow-lg p-8 relative">
              <div className="absolute -top-4 right-8">
                <span className="bg-accent text-accent-foreground px-4 py-1 rounded-full text-sm font-medium">
                  Most Popular
                </span>
              </div>
              <div className="mb-6">
                <h3 className="text-2xl font-heading font-semibold mb-2">Pro</h3>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-bold">$19</span>
                  <span className="text-primary-foreground/70">/month</span>
                </div>
                <p className="text-xs text-primary-foreground/60 mb-4">Providers \u2022 $9.99/mo for patient families</p>
                <p className="text-sm text-primary-foreground/80">Full power for growing practices</p>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Unlimited uploads</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">API auto-fetch (EOBs, bills)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Advanced analytics & AI</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Real-time eligibility checks</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Denial prediction & AI scrubbing</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Priority support</span>
                </li>
              </ul>
              <Button
                data-testid="pro-plan-btn"
                className="w-full bg-white text-primary hover:bg-white/90 rounded-full h-11 font-semibold"
                onClick={() => navigate("/register")}
              >
                <Zap className="w-4 h-4 mr-2" />
                Start Pro
              </Button>
            </div>

            {/* Enterprise Plan */}
            <div className="bg-white rounded-2xl border border-border shadow-sm p-8">
              <div className="mb-6">
                <h3 className="text-2xl font-heading font-semibold text-primary mb-2">Enterprise</h3>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-bold text-primary">Custom</span>
                </div>
                <p className="text-sm text-muted-foreground">For large organizations</p>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Everything in Pro</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">SSO/SAML authentication</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Custom integrations</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Dedicated instance</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">24/7 dedicated support</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">HIPAA BAA included</span>
                </li>
              </ul>
              <Button
                data-testid="enterprise-plan-btn"
                variant="outline"
                className="w-full rounded-full h-11 border-primary text-primary hover:bg-primary hover:text-primary-foreground"
              >
                Contact Sales
              </Button>
            </div>
          </div>
        </div>
      </section>
                  <span className="text-sm">Unlimited document uploads</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Choose AI model (GPT-5.2, Claude, Gemini)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Advanced reconciliation with ML</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">EHR/Practice Management integrations</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Auto-reconciliation alerts</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Priority support</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                  <span className="text-sm">Export & API access</span>
                </li>
              </ul>
              <Button
                data-testid="pro-plan-btn"
                className="w-full bg-white text-primary hover:bg-white/90 rounded-full h-11 font-semibold"
                onClick={() => navigate("/register")}
              >
                <Zap className="w-4 h-4 mr-2" />
                Start Pro
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-primary to-secondary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-white tracking-tight mb-6">
            Ready to Transform Your Healthcare Billing?
          </h2>
          <p className="text-lg text-white/90 mb-8">
            Join thousands of patients, providers, and payers who trust HealthFinance AI
          </p>
          <Button
            data-testid="cta-get-started-btn"
            size="lg"
            className="bg-white text-primary hover:bg-white/90 h-12 px-8 rounded-full font-semibold shadow-lg"
            onClick={() => navigate("/register")}
          >
            Get Started Now
            <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-primary text-primary-foreground py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <FileHeart className="w-6 h-6 text-secondary" />
              <span className="text-xl font-heading font-bold">HealthFinance AI</span>
            </div>
            <p className="text-sm text-primary-foreground/70">
              © 2026 HealthFinance AI. Transforming healthcare billing with AI.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}