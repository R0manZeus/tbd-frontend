import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  Mail,
  Shield,
  User,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import TopBar from '../components/layout/TopBar';
import { useAuth } from '../auth/AuthProvider';

export default function Account() {
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const { profile, entitlements, email: authEmail, isAdmin } = useAuth();
  const [plan, setPlan] = useState('free');
  const [admin, setAdmin] = useState(false);
  const [since, setSince] = useState('');

  const [notifications, setNotifications] =
    useState({
      cot: true,
      cb: true,
      macro: false,
      digest: true,
    });

  useEffect(() => {
    setEmail(profile?.email || authEmail || '');
    setPlan(entitlements?.plan || profile?.plan || 'free');
    setAdmin(isAdmin);
    setSince('—');
    setLoading(false);
  }, [profile, entitlements, authEmail, isAdmin]);

  if (loading) {
    return (
      <div className="min-h-screen">
        <TopBar
          title="Account"
          subtitle="Profile, preferences and account access"
        />

        <div
          className="p-6 text-sm"
          style={{ color: 'var(--text-muted)' }}
        >
          Loading…
        </div>
      </div>
    );
  }

  const toggles = [
    [
      'cot',
      'Weekly COT updates',
      'New institutional positioning data',
    ],
    [
      'cb',
      'Central bank decisions',
      'Rate decisions and policy updates',
    ],
    [
      'macro',
      'Major macro releases',
      'Inflation, GDP and labour releases',
    ],
    [
      'digest',
      'Weekly digest',
      'A compact summary of important score changes',
    ],
  ];

  return (
    <div className="min-h-screen">
      <TopBar
        title="Account"
        subtitle="Profile, preferences and account access"
      />

      <div className="p-5 lg:p-6 max-w-5xl space-y-5">
        <div className="grid lg:grid-cols-[1.4fr_.8fr] gap-4">
          <div
            className="rounded-2xl p-6"
            style={{
              background:
                'linear-gradient(135deg,var(--bg-secondary),var(--bg-elevated))',
              border: '1px solid var(--border)',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-blue-500/10 text-blue-400">
                <User size={19} />
              </div>

              <div>
                <p className="text-sm font-semibold text-foreground">
                  Account profile
                </p>

                <p
                  className="text-xs"
                  style={{
                    color: 'var(--text-muted)',
                  }}
                >
                  Your TradedByDesign membership
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mt-6">
              {[
                ['Email', email],
                ['Member since', since],
                ['Plan', plan],
                [
                  'Role',
                  admin ? 'Administrator' : 'Trader',
                ],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="rounded-xl p-4"
                  style={{
                    background:
                      'var(--bg-primary)',
                    border:
                      '1px solid var(--border)',
                  }}
                >
                  <p
                    className="text-[11px] uppercase tracking-wider"
                    style={{
                      color: 'var(--text-muted)',
                    }}
                  >
                    {label}
                  </p>

                  <p className="text-sm font-semibold mt-1 text-foreground break-all capitalize">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div
            className="rounded-2xl p-6"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <Wallet
              size={18}
              className="text-blue-400"
            />

            <p className="text-sm font-semibold mt-3 text-foreground">
              Membership
            </p>

            <p
              className="text-xs mt-1"
              style={{
                color: 'var(--text-muted)',
              }}
            >
              Manage your current plan and access.
            </p>

            <Link
              to="/app/billing"
              className="mt-5 block rounded-xl py-2.5 text-center text-sm font-semibold bg-blue-500 text-foreground hover:bg-blue-400 transition"
            >
              Manage billing
            </Link>
          </div>
        </div>

        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
          }}
        >
          <div
            className="p-5 flex items-center gap-3"
            style={{
              borderBottom:
                '1px solid var(--border)',
            }}
          >
            <Bell
              size={17}
              className="text-blue-400"
            />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Notifications
              </p>

              <p
                className="text-xs"
                style={{
                  color: 'var(--text-muted)',
                }}
              >
                Visual preferences for future alerts
              </p>
            </div>
          </div>

          <div className="p-5">
            {toggles.map(([key, label, description]) => {
              const enabled =
                notifications[
                  key as keyof typeof notifications
                ];

              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 py-4"
                  style={{
                    borderBottom:
                      '1px solid var(--border)',
                  }}
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {label}
                    </p>

                    <p
                      className="text-xs mt-1"
                      style={{
                        color: 'var(--text-muted)',
                      }}
                    >
                      {description}
                    </p>
                  </div>

                  <button
                    onClick={() =>
                      setNotifications((current) => ({
                        ...current,
                        [key]: !enabled,
                      }))
                    }
                    className="w-11 h-6 rounded-full relative shrink-0 transition"
                    style={{
                      background: enabled
                        ? '#3b82f6'
                        : 'var(--bg-elevated)',
                      border:
                        '1px solid var(--border)',
                    }}
                  >
                    <span
                      className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"
                      style={{
                        left: enabled
                          ? '24px'
                          : '4px',
                      }}
                    />
                  </button>
                </div>
              );
            })}

            <p
              className="text-[11px] mt-4"
              style={{
                color: 'var(--text-muted)',
              }}
            >
              Notification controls are currently
              UI-only and are not persisted.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div
            className="rounded-2xl p-5"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <div className="flex items-center gap-2">
              <Shield
                size={16}
                className="text-green-400"
              />

              <p className="text-sm font-semibold text-foreground">
                Security
              </p>
            </div>

            <Link
              to="/forgot-password"
              className="mt-4 flex items-center justify-between p-3 rounded-xl hover:bg-white/[.03]"
            >
              <span className="text-sm text-foreground">
                Change password
              </span>

              <ExternalLink
                size={14}
                style={{
                  color: 'var(--text-muted)',
                }}
              />
            </Link>
          </div>

          <div
            className="rounded-2xl p-5"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <div className="flex items-center gap-2">
              <Mail
                size={16}
                className="text-blue-400"
              />

              <p className="text-sm font-semibold text-foreground">
                Data sources
              </p>
            </div>

            <div className="mt-4 space-y-2">
              {[
                'CFTC — COT positioning',
                'World Bank / FRED — macro data',
                'Central bank statements — policy context',
              ].map((source) => (
                <div
                  key={source}
                  className="flex items-center gap-2 text-xs"
                  style={{
                    color: 'var(--text-secondary)',
                  }}
                >
                  <CheckCircle2
                    size={13}
                    className="text-green-400"
                  />

                  {source}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}