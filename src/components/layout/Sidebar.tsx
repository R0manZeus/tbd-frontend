import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart2,
  ArrowLeftRight,
  TrendingUp,
  History,
  CalendarClock,
  NotebookPen,
  CreditCard,
  UserCircle,
  Table2,
  Settings2,
  ChevronRight,
  Crown,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';


const TradedByDesignLogo = () => (
  <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg shadow-blue-500/20">
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
    >
      <defs>
        <linearGradient
          id="logo-bg"
          x1="0"
          y1="0"
          x2="1"
          y2="1"
        >
          <stop offset="0%" stopColor="#3182F6" />
          <stop offset="55%" stopColor="#3155E8" />
          <stop offset="100%" stopColor="#4930D9" />
        </linearGradient>

        <linearGradient
          id="logo-t"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#C9E3FF" />
        </linearGradient>

        <linearGradient
          id="logo-trend"
          x1="0"
          y1="1"
          x2="1"
          y2="0"
        >
          <stop offset="0%" stopColor="#38E0C1" />
          <stop offset="100%" stopColor="#6FFFA8" />
        </linearGradient>

        <filter
          id="logo-glow"
          x="-50%"
          y="-50%"
          width="200%"
          height="200%"
        >
          <feGaussianBlur
            stdDeviation="2.2"
            result="blur"
          />

          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* App icon background */}
      <rect
        width="100"
        height="100"
        rx="24"
        fill="url(#logo-bg)"
      />

      {/* Main T stem */}
      <path
        d="M31 35
           L58 35
           L51 44
           L47 44
           L47 75
           L38 75
           L38 44
           L31 44
           Z"
        fill="url(#logo-t)"
      />

      {/* Trend line flowing through the T */}
      <path
        d="M47 49
           L58 59
           L70 47
           L78 38"
        fill="none"
        stroke="url(#logo-trend)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#logo-glow)"
      />

      {/* Trend arrow */}
      <path
        d="M68 39
           L82 35
           L78 49
           L73 44
           Z"
        fill="url(#logo-trend)"
        filter="url(#logo-glow)"
      />

      {/* Small highlight on T */}
      <path
        d="M31 35
           L58 35
           L54 40
           L31 40
           Z"
        fill="#FFFFFF"
        opacity="0.95"
      />
    </svg>
  </div>
);



const navItems = [
  {
    path: '/app',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    path: '/app/scorecard',
    label: 'Scorecard',
    icon: BarChart2,
  },
  {
    path: '/app/pairs',
    label: 'Pair Comparison',
    icon: ArrowLeftRight,
  },
  {
    path: '/app/cot',
    label: 'COT Positioning',
    icon: TrendingUp,
  },
  {
    path: '/app/macro',
    label: 'Macro Data',
    icon: Table2,
  },
  {
    path: '/app/history',
    label: 'Historical Log',
    icon: History,
  },
  {
    path: '/app/catalysts',
    label: 'Catalyst Calendar',
    icon: CalendarClock,
  },
  {
    path: '/app/journal',
    label: 'Trade Journal',
    icon: NotebookPen,
  },
  {
    path: '/app/billing',
    label: 'Billing',
    icon: CreditCard,
  },
  {
    path: '/app/account',
    label: 'Account',
    icon: UserCircle,
  },
];

const Sidebar: React.FC = () => {
  const { isAdmin, plan } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);



  const visibleNavItems = isAdmin
    ? [
        ...navItems,
        {
          path: '/app/admin',
          label: 'Admin',
          icon: Settings2,
        },
      ]
    : navItems;

  const closeMobile = () => setMobileOpen(false);

  const sidebar = (
    <aside
      className="fixed left-0 top-0 h-screen w-[260px] flex flex-col z-[60]"
      style={{
        background:
          'linear-gradient(180deg,var(--bg-secondary),var(--bg-primary))',
        borderRight: '1px solid var(--border)',
      }}
    >
      <div
        className="px-5 py-5"
        style={{
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div className="flex items-center gap-3">
  <TradedByDesignLogo />

  <div>
    <h1
      className="text-[16px] font-bold tracking-tight"
      style={{ color: 'var(--text)' }}
    >
      Traded
      <span style={{ color: 'var(--accent)' }}>
        byDesign
      </span>
    </h1>

    <p
      className="text-[10px] mt-0.5 uppercase tracking-[0.12em]"
      style={{ color: 'var(--text-muted)' }}
    >
      Fundamental FX
    </p>
  </div>
</div>
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1">
        <p
          className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: 'var(--text-muted)' }}
        >
          Workspace
        </p>

        {visibleNavItems.map(
          ({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/app'}
              onClick={closeMobile}
              className="group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150"
              style={({ isActive }) => ({
                background: isActive
                  ? 'linear-gradient(90deg,#3b82f618,#3b82f605)'
                  : 'transparent',
                color: isActive
                  ? 'var(--text)'
                  : 'var(--text-muted)',
                border: isActive
                  ? '1px solid #3b82f625'
                  : '1px solid transparent',
              })}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full"
                      style={{
                        background: 'var(--accent)',
                      }}
                    />
                  )}

                  <Icon
                    size={17}
                    strokeWidth={isActive ? 2.2 : 1.8}
                    className="shrink-0"
                  />

                  <span className="flex-1">
                    {label}
                  </span>

                  {isActive && (
                    <ChevronRight
                      size={14}
                      style={{
                        color: 'var(--accent)',
                      }}
                    />
                  )}
                </>
              )}
            </NavLink>
          )
        )}
      </nav>

      <div
        className="px-3 pb-3"
        style={{
          borderTop: '1px solid var(--border)',
        }}
      >
        <NavLink
          to="/app/billing"
          onClick={closeMobile}
          className="block mt-3 rounded-xl p-3 transition-all"
          style={{
            background:
              'linear-gradient(135deg,#f59e0b10,#3b82f608)',
            border: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-2">
            <Crown
              size={14}
              style={{
                color:
                  plan === 'pro'
                    ? '#fbbf24'
                    : 'var(--accent)',
              }}
            />

            <p
              className="text-[10px] uppercase tracking-wider"
              style={{
                color: 'var(--text-muted)',
              }}
            >
              Current plan
            </p>
          </div>

          <p
            className="text-xs font-bold mt-1 capitalize"
            style={{
              color:
                plan === 'pro'
                  ? '#fbbf24'
                  : 'var(--accent)',
            }}
          >
            {plan === null
              ? 'Loading…'
              : plan === 'pro'
                ? 'Pro — Active'
                : plan}
          </p>
        </NavLink>
      </div>
    </aside>
  );

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation"
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-50 lg:hidden w-10 h-10 rounded-xl flex items-center justify-center"
        style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          color: 'var(--text)',
        }}
      >
        <span className="text-lg">☰</span>
      </button>

      <div className="hidden lg:block">
        {sidebar}
      </div>

      {mobileOpen && (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm"
            onClick={closeMobile}
          />

          <div className="relative z-[60]">
            {sidebar}
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;