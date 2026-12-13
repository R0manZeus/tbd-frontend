import React, { useState } from 'react';
import TopBar from '../components/layout/TopBar';
import { CreditCard, User, Bell, Shield, ExternalLink } from 'lucide-react';

const Settings: React.FC = () => {
  const [notifications, setNotifications] = useState({
    cotUpdates: true,
    cbDecisions: true,
    macroReleases: false,
    weeklyDigest: true,
  });

  return (
    <div className="min-h-screen">
      <TopBar
        title="Settings"
        subtitle="Manage your account and preferences"
      />

      <div className="p-6 space-y-6 max-w-3xl">
        {/* Subscription */}
        <div className="bg-secondary border border-border rounded-xl overflow-hidden">
          <div className="p-5 border-b border-border flex items-center gap-3">
            <CreditCard size={16} className="text-accent" />
            <p className="text-sm font-semibold text-white">Subscription</p>
          </div>
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white">Pro Plan</p>
                <p className="text-xs text-muted mt-0.5">
                  Full access — CB divergence, COT positioning, AI pair conviction scores
                </p>
              </div>
              <span className="text-xs font-semibold text-bullish bg-bullish/10 px-3 py-1 rounded-full border border-bullish/20">
                Active
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-primary rounded-lg p-3">
                <p className="text-xs text-muted">Plan</p>
                <p className="text-sm font-semibold text-white mt-1">Pro — $79/month</p>
              </div>
              <div className="bg-primary rounded-lg p-3">
                <p className="text-xs text-muted">Next Renewal</p>
                <p className="text-sm font-semibold text-white mt-1">Aug 25, 2026</p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button className="px-4 py-2 text-xs font-medium text-white bg-accent rounded-lg hover:bg-accent/80 transition-all">
                Manage Billing
              </button>
              <button className="px-4 py-2 text-xs font-medium text-muted border border-border rounded-lg hover:text-white hover:border-accent/50 transition-all">
                Cancel Subscription
              </button>
            </div>
          </div>
        </div>

        {/* Plan Comparison */}
        <div className="bg-secondary border border-border rounded-xl overflow-hidden">
          <div className="p-5 border-b border-border">
            <p className="text-sm font-semibold text-white">Plan Features</p>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-3 gap-4">
              <div />
              <div className="text-center">
                <p className="text-sm font-semibold text-white">Starter</p>
                <p className="text-xs text-muted">$49/month</p>
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-accent">Pro</p>
                <p className="text-xs text-muted">$79/month</p>
              </div>
            </div>

            {[
              { feature: 'CB Divergence Scoring', starter: true, pro: true },
              { feature: 'Macro Economic Scores', starter: true, pro: true },
              { feature: 'Currency Rankings', starter: true, pro: true },
              { feature: 'Pair Bias Analysis', starter: true, pro: true },
              { feature: 'Historical Log', starter: true, pro: true },
              { feature: '7 Day Free Trial', starter: true, pro: true },
              { feature: 'COT Institutional Positioning', starter: false, pro: true },
              { feature: 'AI Pair Conviction Scores', starter: false, pro: true },
              { feature: 'Relative Strength Heatmap', starter: false, pro: true },
              { feature: 'Weekly COT Alerts', starter: false, pro: true },
            ].map(({ feature, starter, pro }) => (
              <div key={feature} className="grid grid-cols-3 gap-4 py-2 border-t border-border/50">
                <p className="text-xs text-muted">{feature}</p>
                <div className="text-center">
                  {starter
                    ? <span className="text-bullish text-sm">✓</span>
                    : <span className="text-border text-sm">—</span>
                  }
                </div>
                <div className="text-center">
                  {pro
                    ? <span className="text-bullish text-sm">✓</span>
                    : <span className="text-border text-sm">—</span>
                  }
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-secondary border border-border rounded-xl overflow-hidden">
          <div className="p-5 border-b border-border flex items-center gap-3">
            <Bell size={16} className="text-accent" />
            <p className="text-sm font-semibold text-white">Notifications</p>
          </div>
          <div className="p-5 space-y-4">
            {[
              { key: 'cotUpdates', label: 'Weekly COT Updates', desc: 'Get notified when new COT data is available every Friday' },
              { key: 'cbDecisions', label: 'Central Bank Decisions', desc: 'Alerts when a CB makes a rate decision or releases a statement' },
              { key: 'macroReleases', label: 'Major Macro Releases', desc: 'Inflation, GDP, unemployment and other high-impact data releases' },
              { key: 'weeklyDigest', label: 'Weekly Digest', desc: 'Summary of all score changes and top conviction pairs' },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">{label}</p>
                  <p className="text-xs text-muted mt-0.5">{desc}</p>
                </div>
                <button
                  onClick={() => setNotifications(prev => ({ ...prev, [key]: !prev[key as keyof typeof prev] }))}
                  className={`relative w-11 h-6 rounded-full transition-all duration-200 ${
                    notifications[key as keyof typeof notifications] ? 'bg-accent' : 'bg-border'
                  }`}
                >
                  <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-200 ${
                    notifications[key as keyof typeof notifications] ? 'left-6' : 'left-1'
                  }`} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Account */}
        <div className="bg-secondary border border-border rounded-xl overflow-hidden">
          <div className="p-5 border-b border-border flex items-center gap-3">
            <User size={16} className="text-accent" />
            <p className="text-sm font-semibold text-white">Account</p>
          </div>
          <div className="p-5 space-y-3">
            <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-primary transition-all">
              <span className="text-sm text-white">Change Password</span>
              <ExternalLink size={14} className="text-muted" />
            </button>
            <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-primary transition-all">
              <span className="text-sm text-white">Export Data</span>
              <ExternalLink size={14} className="text-muted" />
            </button>
            <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-primary transition-all">
              <span className="text-sm text-bearish">Delete Account</span>
              <ExternalLink size={14} className="text-muted" />
            </button>
          </div>
        </div>

        {/* Data Sources */}
        <div className="bg-secondary border border-border rounded-xl overflow-hidden">
          <div className="p-5 border-b border-border flex items-center gap-3">
            <Shield size={16} className="text-accent" />
            <p className="text-sm font-semibold text-white">Data Sources</p>
          </div>
          <div className="p-5 space-y-3">
            {[
              { name: 'CFTC', desc: 'COT positioning data — released weekly', status: 'Live' },
              { name: 'World Bank / FRED', desc: 'Macroeconomic data — headline/core inflation, GDP, unemployment', status: 'Live' },
              { name: 'Statement Analysis', desc: 'Central bank statement analysis', status: 'Live' },
            ].map(({ name, desc, status }) => (
              <div key={name} className="flex items-center justify-between p-3 bg-primary rounded-lg">
                <div>
                  <p className="text-sm font-medium text-white">{name}</p>
                  <p className="text-xs text-muted mt-0.5">{desc}</p>
                </div>
                <span className="text-xs text-bullish bg-bullish/10 px-2 py-1 rounded-full border border-bullish/20">
                  {status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;