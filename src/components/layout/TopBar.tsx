import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Bell,
  User,
  LogOut,
  Sun,
  Moon,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { useTheme } from '../../context/ThemeContext';

interface TopBarProps {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  loading?: boolean;
}

const TopBar: React.FC<TopBarProps> = ({
  title,
  subtitle,
  onRefresh,
  loading = false,
}) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [menuOpen, setMenuOpen] =
    useState(false);

  const {
    theme,
    toggleTheme,
  } = useTheme();

  const handleSignOut = async () => {
    await logout();
  };

  return (
    <header
      className="h-[72px] sticky top-0 z-40 flex items-center justify-between px-5 lg:px-7"
      style={{
        background:
          'linear-gradient(180deg,var(--bg-secondary) 0%,color-mix(in srgb,var(--bg-secondary) 92%,transparent) 100%)',
        borderBottom:
          '1px solid var(--border)',
        backdropFilter: 'blur(18px)',
      }}
    >
      <div className="pl-12 lg:pl-0 min-w-0">
        <div className="flex items-center gap-2">
          <span
            className="hidden sm:block w-1.5 h-5 rounded-full"
            style={{
              background: 'var(--accent)',
            }}
          />

          <h2
            className="text-[17px] font-semibold truncate"
            style={{
              color: 'var(--text)',
            }}
          >
            {title}
          </h2>
        </div>

        {subtitle && (
          <p
            className="text-xs mt-0.5 truncate max-w-[70vw]"
            style={{
              color: 'var(--text-muted)',
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh data"
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all disabled:opacity-40"
            style={{
              color: 'var(--text-muted)',
              background:
                'var(--bg-elevated)',
              border:
                '1px solid var(--border)',
            }}
          >
            <RefreshCw
              size={15}
              className={
                loading
                  ? 'animate-spin'
                  : ''
              }
            />
          </button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          title={
            theme === 'dark'
              ? 'Switch to light mode'
              : 'Switch to dark mode'
          }
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
          style={{
            color: 'var(--text-muted)',
            background:
              'var(--bg-elevated)',
            border:
              '1px solid var(--border)',
          }}
        >
          {theme === 'dark' ? (
            <Sun size={15} />
          ) : (
            <Moon size={15} />
          )}
        </button>

        <button
          type="button"
          title="Notifications"
          className="hidden sm:flex w-9 h-9 rounded-xl items-center justify-center relative"
          style={{
            color: 'var(--text-muted)',
            background:
              'var(--bg-elevated)',
            border:
              '1px solid var(--border)',
          }}
          onClick={() =>
            window.alert(
              'Notifications are not connected yet.'
            )
          }
        >
          <Bell size={15} />

          <span
            className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
            style={{
              background: 'var(--accent)',
            }}
          />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setMenuOpen(
                (value) => !value
              )
            }
            className="h-9 rounded-xl px-2.5 flex items-center gap-2"
            style={{
              color: 'var(--text)',
              background:
                'var(--bg-elevated)',
              border:
                '1px solid var(--border)',
            }}
          >
            <span
              className="w-6 h-6 rounded-lg flex items-center justify-center"
              style={{
                background:
                  'var(--accent)',
                color: '#fff',
              }}
            >
              <User size={13} />
            </span>

            <ChevronDown
              size={13}
              style={{
                color: 'var(--text-muted)',
              }}
            />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() =>
                  setMenuOpen(false)
                }
              />

              <div
                className="absolute right-0 mt-2 w-48 rounded-xl overflow-hidden z-50"
                style={{
                  background:
                    'var(--bg-secondary)',
                  border:
                    '1px solid var(--border)',
                  boxShadow:
                    '0 18px 45px rgba(0,0,0,.25)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/app/account');
                  }}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-left"
                  style={{
                    color: 'var(--text)',
                  }}
                >
                  <User size={14} />
                  Account
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/app/billing');
                  }}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-left"
                  style={{
                    color: 'var(--text)',
                  }}
                >
                  <CreditCardIcon />
                  Billing
                </button>

                <div
                  style={{
                    borderTop:
                      '1px solid var(--border)',
                  }}
                />

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-left"
                  style={{
                    color: '#f87171',
                  }}
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

const CreditCardIcon = () => (
  <span className="text-[13px]">▣</span>
);

export default TopBar;