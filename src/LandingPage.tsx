import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart2,
  BookOpen,
  Check,
  CheckCircle,
  ChevronRight,
  CircleDollarSign,
  Globe2,
  LineChart,
  Menu,
  Shield,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';

const useCountUp = (
  end: number,
  duration: number = 1800,
  start: boolean = false
) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!start) return;

    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;

      const progress = Math.min(
        (timestamp - startTime) / duration,
        1
      );

      const eased = 1 - Math.pow(1 - progress, 3);

      setCount(Math.floor(eased * end));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [end, duration, start]);

  return count;
};

const currencies = [
  { flag: '🇺🇸', code: 'USD', score: 78, bias: 'Bullish', color: '#22C55E' },
  { flag: '🇪🇺', code: 'EUR', score: 63, bias: 'Bullish', color: '#22C55E' },
  { flag: '🇬🇧', code: 'GBP', score: 58, bias: 'Bullish', color: '#22C55E' },
  { flag: '🇯🇵', code: 'JPY', score: 45, bias: 'Bearish', color: '#EF4444' },
  { flag: '🇦🇺', code: 'AUD', score: 44, bias: 'Bearish', color: '#EF4444' },
  { flag: '🇳NZ', code: 'NZD', score: 41, bias: 'Neutral', color: '#94A3B8' },
  { flag: '🇨🇦', code: 'CAD', score: 38, bias: 'Neutral', color: '#94A3B8' },
  { flag: '🇨🇭', code: 'CHF', score: 32, bias: 'Neutral', color: '#94A3B8' },
];

const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingAnnual, setBillingAnnual] = useState(true);
  const [statsVisible, setStatsVisible] = useState(false);

  const statsRef = useRef<HTMLDivElement>(null);

  const currenciesCount = useCountUp(8, 1500, statsVisible);
  const layersCount = useCountUp(3, 1500, statsVisible);
  const pairsCount = useCountUp(28, 1500, statsVisible);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsVisible(true);
        }
      },
      { threshold: 0.25 }
    );

    if (statsRef.current) {
      observer.observe(statsRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const starterPrice = billingAnnual ? 24 : 29;
  const proPrice = billingAnnual ? 41 : 49;

  return (
    <div
      className="min-h-screen text-white antialiased overflow-x-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% -10%, rgba(30,64,175,0.22), transparent 35%), #050914',
        fontFamily:
          "'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* =========================================================
          NAVIGATION
      ========================================================== */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md border-b border-slate-800/60 bg-[#050914]/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 h-20 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 font-bold text-lg">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
              style={{
                background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
              }}
            >
              <BarChart2 size={18} />
            </div>
            Traded<span style={{ color: '#3B82F6' }}>byDesign</span>
          </a>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium" style={{ color: '#94A3B8' }}>
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-4 text-sm font-semibold">
            <a
              href="/login"
              className="px-4 py-2 rounded-lg transition-colors hover:text-white"
              style={{ color: '#94A3B8' }}
            >
              Sign In
            </a>
            <a
              href="/signup"
              className="px-5 py-2.5 rounded-xl transition-all hover:scale-[1.02]"
              style={{
                background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
                boxShadow: '0 4px 14px rgba(37,99,235,0.3)',
              }}
            >
              Get Started
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white focus:outline-none"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-slate-800 bg-[#050914] px-5 py-6 space-y-4">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-slate-300 hover:text-white"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-slate-300 hover:text-white"
            >
              How It Works
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-slate-300 hover:text-white"
            >
              Pricing
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-slate-300 hover:text-white"
            >
              FAQ
            </a>
            <div className="pt-4 border-t border-slate-800 flex flex-col gap-3">
              <a
                href="/login"
                className="text-center py-2 text-sm font-semibold text-slate-300"
              >
                Sign In
              </a>
              <a
                href="/signup"
                className="text-center py-3 rounded-xl text-sm font-semibold text-white"
                style={{
                  background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
                }}
              >
                Get Started
              </a>
            </div>
          </div>
        )}
      </nav>

      {/* =========================================================
          HERO
      ========================================================== */}
      <section className="relative pt-32 sm:pt-40 pb-20 px-5 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute -top-32 left-[18%] w-[650px] h-[650px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(37,99,235,0.20), transparent 68%)',
              filter: 'blur(20px)',
            }}
          />

          <div
            className="absolute top-72 right-[-180px] w-[500px] h-[500px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(6,182,212,0.10), transparent 68%)',
              filter: 'blur(30px)',
            }}
          />

          <div
            className="absolute inset-x-0 bottom-0 h-40"
            style={{
              background:
                'linear-gradient(to bottom, transparent, #050914)',
            }}
          />
        </div>

        <div className="max-w-7xl mx-auto relative">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-16 items-center">
            {/* HERO COPY */}
            <div className="text-center lg:text-left">
              <div
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 mb-7 text-xs font-semibold"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(59,130,246,0.12), rgba(6,182,212,0.08))',
                  border:
                    '1px solid rgba(59,130,246,0.35)',
                  color: '#93C5FD',
                  boxShadow:
                    '0 0 30px rgba(59,130,246,0.08)',
                }}
              >
                <Sparkles size={13} />
                Fundamental FX bias, scored automatically
              </div>

              <h1
                className="font-bold tracking-[-0.045em] leading-[0.98] mb-7"
                style={{
                  fontSize:
                    'clamp(3rem, 6vw, 5.5rem)',
                }}
              >
                Know the
                <br />
                fundamental
                <br />
                <span
                  style={{
                    background:
                      'linear-gradient(100deg, #60A5FA 0%, #3B82F6 38%, #06B6D4 70%, #22C55E 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  bias before
                  <br />
                  you trade.
                </span>
              </h1>

              <p
                className="text-base sm:text-lg max-w-xl mx-auto lg:mx-0 leading-relaxed mb-8"
                style={{ color: '#94A3B8' }}
              >
                TradedbyDesign scores the 8 major currencies from
                central bank stance, macro data, and COT positioning
                — giving you a systematic fundamental view before
                you make your technical decision.
              </p>

              <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-3 mb-5">
                <a
                  href="/signup"
                  className="px-7 py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
                  style={{
                    background:
                      'linear-gradient(135deg, #3B82F6, #2563EB)',
                    boxShadow:
                      '0 14px 40px rgba(37,99,235,0.35)',
                  }}
                >
                  Start free — GBP &amp; USD
                  <ChevronRight size={18} />
                </a>

                <a
                  href="#how-it-works"
                  className="px-7 py-4 rounded-xl font-medium flex items-center justify-center gap-2"
                  style={{
                    backgroundColor:
                      'rgba(15,23,42,0.55)',
                    border:
                      '1px solid rgba(71,85,105,0.7)',
                    color: '#E2E8F0',
                  }}
                >
                  How it works
                  <ArrowRight size={16} />
                </a>
              </div>

              <div className="flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-xs">
                <span style={{ color: '#64748B' }}>
                  No card required
                </span>
                <span style={{ color: '#334155' }}>•</span>
                <span style={{ color: '#64748B' }}>
                  Free plan forever
                </span>
                <span style={{ color: '#334155' }}>•</span>
                <span style={{ color: '#64748B' }}>
                  30–90 day outlook
                </span>
              </div>
            </div>

            {/* HERO PRODUCT SNAPSHOT */}
            <div className="relative">
              <div
                className="absolute -inset-8 rounded-[40px] opacity-40"
                style={{
                  background:
                    'radial-gradient(circle at center, rgba(59,130,246,0.18), transparent 65%)',
                  filter: 'blur(30px)',
                }}
              />

              <div
                className="relative rounded-3xl p-5 sm:p-6"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(17,28,49,0.98), rgba(9,16,30,0.98))',
                  border:
                    '1px solid rgba(71,85,105,0.65)',
                  boxShadow:
                    '0 35px 90px rgba(0,0,0,0.55), inset 0 1px rgba(255,255,255,0.04)',
                }}
              >
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p
                      className="text-xs font-semibold uppercase tracking-widest"
                      style={{ color: '#64748B' }}
                    >
                      Live bias snapshot
                    </p>
                    <p className="text-base font-bold text-white mt-1">
                      GBP / USD
                    </p>
                  </div>

                  <span
                    className="text-xs font-bold px-3 py-1.5 rounded-full"
                    style={{
                      background:
                        'rgba(34,197,94,0.13)',
                      color: '#22C55E',
                      border:
                        '1px solid rgba(34,197,94,0.20)',
                    }}
                  >
                    Long bias
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    {
                      flag: '🇬🇧',
                      code: 'GBP',
                      country: 'GB',
                      score: 68,
                      bias: 'Bullish',
                      color: '#22C55E',
                    },
                    {
                      flag: '🇺🇸',
                      code: 'USD',
                      country: 'US',
                      score: 42,
                      bias: 'Bearish',
                      color: '#EF4444',
                    },
                  ].map(currency => (
                    <div
                      key={currency.code}
                      className="rounded-2xl p-4"
                      style={{
                        background:
                          'linear-gradient(145deg, #202D43, #172235)',
                        border:
                          '1px solid rgba(100,116,139,0.45)',
                      }}
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xl">
                          {currency.flag}
                        </span>
                        <div>
                          <p className="text-[10px] text-slate-500">
                            {currency.country}
                          </p>
                          <p className="text-sm font-bold text-white">
                            {currency.code}
                          </p>
                        </div>
                      </div>

                      <p className="text-3xl font-bold tabular-nums">
                        {currency.score}
                      </p>

                      <p
                        className="text-xs font-semibold mt-1"
                        style={{ color: currency.color }}
                      >
                        {currency.bias}
                      </p>
                    </div>
                  ))}
                </div>

                <div
                  className="rounded-2xl p-4 mb-4"
                  style={{
                    background:
                      'linear-gradient(145deg, #172235, #111B2D)',
                    border:
                      '1px solid rgba(100,116,139,0.35)',
                  }}
                >
                  <div className="flex justify-between text-xs mb-2">
                    <span style={{ color: '#64748B' }}>
                      Score divergence
                    </span>

                    <span className="font-semibold text-white">
                      26 pts · High
                    </span>
                  </div>

                  <div
                    className="h-2 rounded-full overflow-hidden"
                    style={{
                      backgroundColor: '#09111F',
                    }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: '72%',
                        background:
                          'linear-gradient(90deg, #3B82F6, #06B6D4, #22C55E)',
                        boxShadow:
                          '0 0 12px rgba(34,197,94,0.35)',
                      }}
                    />
                  </div>
                </div>


              </div>

              <div
                className="absolute -bottom-5 -left-4 sm:-left-7 hidden sm:flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: '#0D1728',
                  border:
                    '1px solid rgba(59,130,246,0.45)',
                  boxShadow:
                    '0 15px 35px rgba(0,0,0,0.35)',
                }}
              >
                <Activity
                  size={14}
                  style={{ color: '#38BDF8' }}
                />
                Updated with CB · Macro · COT
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          STAT STRIP
      ========================================================== */}
      <section
        ref={statsRef}
        className="py-8 border-y"
        style={{
          background:
            'linear-gradient(90deg, rgba(15,23,42,0.65), rgba(8,47,73,0.35), rgba(15,23,42,0.65))',
          borderColor: 'rgba(51,65,85,0.55)',
        }}
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-6">
          <div className="grid grid-cols-3 divide-x divide-slate-800">
            {[
              {
                value: currenciesCount,
                label: 'Major currencies',
              },
              {
                value: layersCount,
                label: 'Fundamental layers',
              },
              {
                value: pairsCount,
                label: 'Cross pairs',
              },
            ].map(item => (
              <div
                key={item.label}
                className="text-center px-4"
              >
                <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {item.value}
                </p>
                <p
                  className="text-[10px] sm:text-xs mt-1"
                  style={{ color: '#64748B' }}
                >
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          COMPLETE PICTURE
      ========================================================== */}
      <section
        id="features"
        className="relative py-24 sm:py-32 px-5 sm:px-6 overflow-hidden"
      >
        <div
          className="absolute right-[-250px] top-20 w-[550px] h-[550px] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(6,182,212,0.08), transparent 68%)',
            filter: 'blur(30px)',
          }}
        />

        <div className="max-w-7xl mx-auto relative">
          <div className="grid lg:grid-cols-[0.75fr_1.25fr] gap-12 lg:gap-20 items-center">
            <div>
              <span
                className="inline-flex px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-5"
                style={{
                  color: '#38BDF8',
                  background:
                    'rgba(14,165,233,0.08)',
                  border:
                    '1px solid rgba(14,165,233,0.22)',
                }}
              >
                The complete picture
              </span>

              <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05] mb-5">
                Three powerful
                <br />
                analyses.
                <br />
                <span style={{ color: '#3B82F6' }}>
                  One clear bias.
                </span>
              </h2>

              <p
                className="text-base leading-relaxed max-w-lg mb-8"
                style={{ color: '#94A3B8' }}
              >
                Instead of jumping between central-bank
                statements, economic calendars and COT reports,
                TradedbyDesign brings the fundamental picture
                together into a repeatable currency-strength
                framework.
              </p>

              <div className="space-y-4">
                {[
                  {
                    icon: Shield,
                    color: '#3B82F6',
                    title: 'Central Bank',
                    desc: 'Policy stance, rates and forward guidance.',
                  },
                  {
                    icon: BarChart2,
                    color: '#06B6D4',
                    title: 'Macro Data',
                    desc: 'Inflation, employment, GDP and more.',
                  },
                  {
                    icon: Users,
                    color: '#22C55E',
                    title: 'COT Positioning',
                    desc: 'See where speculative positioning sits.',
                  },
                ].map(item => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-4"
                    >
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          background:
                            `${item.color}12`,
                          border:
                            `1px solid ${item.color}35`,
                        }}
                      >
                        <Icon
                          size={19}
                          style={{ color: item.color }}
                        />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-white">
                          {item.title}
                        </p>
                        <p
                          className="text-xs mt-0.5"
                          style={{ color: '#64748B' }}
                        >
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PRODUCT MOCKUPS */}
            <div className="relative min-h-[430px]">
              {/* Currency strength */}
              <div
                className="absolute left-0 top-8 w-[70%] rounded-2xl p-5 z-20"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(17,30,50,0.98), rgba(8,16,30,0.98))',
                  border:
                    '1px solid rgba(59,130,246,0.38)',
                  boxShadow:
                    '0 25px 60px rgba(0,0,0,0.45)',
                  transform: 'rotate(-2deg)',
                }}
              >
                <div className="flex justify-between items-center mb-4">
                  <p className="text-sm font-semibold">
                    Currency Strength
                  </p>
                  <span
                    className="text-[10px]"
                    style={{ color: '#64748B' }}
                  >
                    Overall Score
                  </span>
                </div>

                <div className="space-y-2.5">
                  {currencies.slice(0, 6).map(currency => (
                    <div
                      key={currency.code}
                      className="flex items-center gap-2"
                    >
                      <span className="text-sm w-6">
                        {currency.flag}
                      </span>

                      <span className="text-xs font-semibold w-9">
                        {currency.code}
                      </span>

                      <div
                        className="h-2 rounded-full flex-1"
                        style={{
                          backgroundColor: '#0B1424',
                        }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${currency.score}%`,
                            background:
                              currency.score >= 55
                                ? 'linear-gradient(90deg, #2563EB, #22C55E)'
                                : currency.score >= 45
                                  ? '#64748B'
                                  : 'linear-gradient(90deg, #7F1D1D, #EF4444)',
                          }}
                        />
                      </div>

                      <span className="text-xs tabular-nums text-slate-400 w-6 text-right">
                        {currency.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Macro breakdown */}
              <div
                className="absolute right-0 top-0 w-[43%] rounded-2xl p-5 z-30"
                style={{
                  background:
                    'linear-gradient(145deg, #17243A, #0B1527)',
                  border:
                    '1px solid rgba(59,130,246,0.38)',
                  boxShadow:
                    '0 25px 60px rgba(0,0,0,0.45)',
                }}
              >
                <div className="flex justify-between items-center mb-4">
                  <p className="text-xs font-semibold">
                    Macro Breakdown
                  </p>
                  <span
                    className="text-[10px]"
                    style={{ color: '#64748B' }}
                  >
                    GBP
                  </span>
                </div>

                <div className="flex items-center justify-center mb-4">
                  <div
                    className="w-24 h-24 rounded-full flex items-center justify-center"
                    style={{
                      background:
                        'conic-gradient(#3B82F6 0 30%, #06B6D4 30% 60%, #22C55E 60% 88%, #1E293B 88% 100%)',
                      boxShadow:
                        '0 0 25px rgba(59,130,246,0.12)',
                    }}
                  >
                    <div
                      className="w-[72px] h-[72px] rounded-full flex flex-col items-center justify-center"
                      style={{
                        backgroundColor: '#101B2E',
                      }}
                    >
                      <span className="text-xl font-bold">
                        56
                      </span>
                      <span
                        className="text-[8px]"
                        style={{ color: '#64748B' }}
                      >
                        SCORE
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {[
                    ['CPI', '20%'],
                    ['Core Inflation', '30%'],
                    ['Unemployment', '30%'],
                    ['GDP Growth', '20%'],
                  ].map(item => (
                    <div
                      key={item[0]}
                      className="flex justify-between text-[10px]"
                    >
                      <span style={{ color: '#94A3B8' }}>
                        {item[0]}
                      </span>
                      <span className="text-slate-300">
                        {item[1]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Latest release */}
              <div
                className="absolute right-8 bottom-0 w-[50%] rounded-2xl p-4 z-40"
                style={{
                  background:
                    'linear-gradient(145deg, #101C30, #091321)',
                  border:
                    '1px solid rgba(59,130,246,0.38)',
                  boxShadow:
                    '0 25px 60px rgba(0,0,0,0.5)',
                  transform: 'rotate(1.5deg)',
                }}
              >
                <div className="flex justify-between items-center mb-3">
                  <span
                    className="text-[9px] uppercase tracking-widest"
                    style={{ color: '#64748B' }}
                  >
                    Latest Release
                  </span>

                  <span
                    className="text-[9px] font-semibold px-2 py-1 rounded-full"
                    style={{
                      color: '#22C55E',
                      background:
                        'rgba(34,197,94,0.12)',
                    }}
                  >
                    Hawkish
                  </span>
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">🇬🇧</span>
                  <div>
                    <p className="text-xs font-semibold">
                      GBP
                    </p>
                    <p
                      className="text-[10px]"
                      style={{ color: '#64748B' }}
                    >
                      BoE Rate Decision
                    </p>
                  </div>
                </div>

                <div
                  className="text-[10px]"
                  style={{ color: '#94A3B8' }}
                >
                  Rate: 4.50% · Prev: 4.25%
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          BIAS OVERVIEW
      ========================================================== */}
      <section
        className="py-24 sm:py-32 px-5 sm:px-6 border-y"
        style={{
          background:
            'linear-gradient(180deg, #070D19, #091221)',
          borderColor: 'rgba(51,65,85,0.45)',
        }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-8 items-center">
            {/* Currency dashboard */}
            <div
              className="rounded-3xl p-5 sm:p-7"
              style={{
                background:
                  'linear-gradient(145deg, rgba(13,24,41,0.98), rgba(6,14,27,0.98))',
                border:
                  '1px solid rgba(59,130,246,0.25)',
                boxShadow:
                  '0 30px 80px rgba(0,0,0,0.35)',
              }}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-sm font-bold">
                    Currency Bias Overview
                  </p>
                  <p
                    className="text-[10px] mt-1"
                    style={{ color: '#64748B' }}
                  >
                    Relative fundamental strength across the majors
                  </p>
                </div>

                <Globe2
                  size={18}
                  style={{ color: '#3B82F6' }}
                />
              </div>

              <div
                className="h-28 rounded-2xl mb-6 relative overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(37,99,235,0.13), transparent 65%), #07101E',
                  border:
                    '1px solid rgba(30,64,175,0.2)',
                }}
              >
                <div className="absolute inset-0 opacity-40">
                  <div className="absolute left-[8%] top-[25%] text-2xl">
                    · · · · · · · · · ·
                  </div>
                  <div className="absolute left-[15%] top-[48%] text-2xl">
                    · · · · · · · · · · ·
                  </div>
                  <div className="absolute left-[25%] top-[68%] text-xl">
                    · · · · · · · ·
                  </div>
                  <div className="absolute right-[15%] top-[35%] text-xl">
                    · · · · · · ·
                  </div>
                </div>

                <div
                  className="absolute left-[5%] right-[5%] bottom-5 h-px"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, #06B6D4, #3B82F6, transparent)',
                    boxShadow:
                      '0 0 12px rgba(6,182,212,0.5)',
                  }}
                />
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {currencies.map(currency => (
                  <div
                    key={currency.code}
                    className="rounded-xl p-2.5 text-center"
                    style={{
                      backgroundColor:
                        'rgba(15,23,42,0.85)',
                      border:
                        '1px solid rgba(51,65,85,0.7)',
                    }}
                  >
                    <div className="text-base mb-1">
                      {currency.flag}
                    </div>

                    <p className="text-[10px] font-bold">
                      {currency.code}
                    </p>

                    <p
                      className="text-lg font-bold mt-1"
                      style={{ color: currency.color }}
                    >
                      {currency.score}
                    </p>

                    <p
                      className="text-[8px]"
                      style={{ color: currency.color }}
                    >
                      {currency.bias}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-between mt-5 text-[9px] uppercase tracking-widest">
                <span style={{ color: '#475569' }}>
                  8 major currencies
                </span>
                <span style={{ color: '#475569' }}>
                  3 analyses
                </span>
                <span style={{ color: '#475569' }}>
                  1 systematic bias
                </span>
              </div>
            </div>

            {/* Insights */}
            <div>
              <span
                className="inline-flex px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-5"
                style={{
                  color: '#22D3EE',
                  background:
                    'rgba(6,182,212,0.08)',
                  border:
                    '1px solid rgba(6,182,212,0.20)',
                }}
              >
                Real market context
              </span>

              <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05] mb-5">
                See what moves
                <br />
                <span style={{ color: '#38BDF8' }}>
                  currencies.
                </span>
              </h2>

              <p
                className="leading-relaxed mb-7"
                style={{ color: '#94A3B8' }}
              >
                Know which releases and policy decisions are
                capable of changing the fundamental picture — so
                you're not reacting after the move.
              </p>

              <div className="space-y-2">
                {[
                  {
                    flag: '🇺🇸',
                    title: 'US CPI (YoY)',
                    date: 'Today · 12:30 GMT',
                    impact: 'High',
                    color: '#EF4444',
                  },
                  {
                    flag: '🇪🇺',
                    title: 'ECB Rate Decision',
                    date: 'Thu · 13:15 GMT',
                    impact: 'High',
                    color: '#EF4444',
                  },
                  {
                    flag: '🇨🇦',
                    title: 'BoC Interest Rate',
                    date: 'Fri · 15:00 GMT',
                    impact: 'Medium',
                    color: '#F59E0B',
                  },
                ].map(event => (
                  <div
                    key={event.title}
                    className="flex items-center gap-3 rounded-xl p-3.5"
                    style={{
                      backgroundColor:
                        'rgba(15,23,42,0.72)',
                      border:
                        '1px solid rgba(51,65,85,0.65)',
                    }}
                  >
                    <span className="text-lg">
                      {event.flag}
                    </span>

                    <div className="flex-1">
                      <p className="text-xs font-semibold">
                        {event.title}
                      </p>
                      <p
                        className="text-[10px] mt-0.5"
                        style={{ color: '#64748B' }}
                      >
                        {event.date}
                      </p>
                    </div>

                    <span
                      className="text-[9px] font-bold px-2 py-1 rounded-full"
                      style={{
                        color: event.color,
                        background:
                          `${event.color}12`,
                      }}
                    >
                      {event.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          WHY IT EXISTS
      ========================================================== */}
      <section className="py-24 sm:py-32 px-5 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-3xl mb-14">
            <span
              className="inline-flex px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-5"
              style={{
                color: '#60A5FA',
                background:
                  'rgba(59,130,246,0.08)',
                border:
                  '1px solid rgba(59,130,246,0.20)',
              }}
            >
              Built for the way traders actually work
            </span>

            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05] mb-5">
              Stop collecting data.
              <br />
              <span style={{ color: '#3B82F6' }}>
                Start building a bias.
              </span>
            </h2>

            <p
              className="text-base leading-relaxed"
              style={{ color: '#94A3B8' }}
            >
              The problem isn't that traders lack information.
              There's too much of it. TradedbyDesign turns the
              important pieces into a consistent framework you
              can actually use.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              {
                icon: Shield,
                number: '01',
                title: 'Central bank context',
                text: 'Understand whether policy is becoming more hawkish or dovish and how that changes relative currency strength.',
                color: '#3B82F6',
              },
              {
                icon: LineChart,
                number: '02',
                title: 'Macro confirmation',
                text: 'Inflation, employment and growth data are scored consistently so you can compare currencies on the same framework.',
                color: '#06B6D4',
              },
              {
                icon: Users,
                number: '03',
                title: 'Positioning context',
                text: 'COT positioning gives another layer of information about where speculative money is already positioned.',
                color: '#22C55E',
              },
            ].map(item => {
              const Icon = item.icon;

              return (
                <div
                  key={item.number}
                  className="group rounded-2xl p-6 transition-all"
                  style={{
                    background:
                      'linear-gradient(145deg, rgba(15,23,42,0.85), rgba(9,16,29,0.85))',
                    border:
                      '1px solid rgba(51,65,85,0.65)',
                  }}
                >
                  <div className="flex justify-between mb-8">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center"
                      style={{
                        background:
                          `${item.color}10`,
                        border:
                          `1px solid ${item.color}30`,
                      }}
                    >
                      <Icon
                        size={19}
                        style={{ color: item.color }}
                      />
                    </div>

                    <span
                      className="text-xs font-bold"
                      style={{ color: '#334155' }}
                    >
                      {item.number}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold mb-3">
                    {item.title}
                  </h3>

                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: '#64748B' }}
                  >
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          HOW IT WORKS
      ========================================================== */}
      <section
        id="how-it-works"
        className="py-24 sm:py-32 px-5 sm:px-6"
        style={{
          background:
            'linear-gradient(180deg, #080F1D, #060B15)',
        }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span
              className="inline-flex px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-5"
              style={{
                color: '#22D3EE',
                background:
                  'rgba(6,182,212,0.08)',
                border:
                  '1px solid rgba(6,182,212,0.20)',
              }}
            >
              The workflow
            </span>

            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-5">
              From data to direction.
            </h2>

            <p
              className="leading-relaxed"
              style={{ color: '#64748B' }}
            >
              A repeatable fundamental process designed for
              swing traders — not a day-trading signal machine.
            </p>
          </div>

          <div className="grid lg:grid-cols-4 gap-4">
            {[
              {
                step: '01',
                icon: Activity,
                title: 'Data updates',
                text: 'Macro releases, central-bank decisions and COT positioning feed the framework.',
              },
              {
                step: '02',
                icon: BarChart2,
                title: 'Scores update',
                text: 'Each currency receives a 0–100 fundamental score from the underlying inputs.',
              },
              {
                step: '03',
                icon: Target,
                title: 'Pairs diverge',
                text: 'Compare currencies to identify where fundamental strength is separating.',
              },
              {
                step: '04',
                icon: TrendingUp,
                title: 'You decide',
                text: 'Use the bias as context and let your own technical process determine execution.',
              },
            ].map(item => {
              const Icon = item.icon;

              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl p-6"
                  style={{
                    backgroundColor:
                      'rgba(15,23,42,0.72)',
                    border:
                      '1px solid rgba(51,65,85,0.65)',
                  }}
                >
                  <span
                    className="text-xs font-bold"
                    style={{ color: '#3B82F6' }}
                  >
                    {item.step}
                  </span>

                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center my-6"
                    style={{
                      background:
                        'rgba(59,130,246,0.10)',
                      border:
                        '1px solid rgba(59,130,246,0.25)',
                    }}
                  >
                    <Icon
                      size={18}
                      style={{ color: '#60A5FA' }}
                    />
                  </div>

                  <h3 className="font-bold mb-2">
                    {item.title}
                  </h3>

                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: '#64748B' }}
                  >
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          JOURNAL / PRODUCT PREVIEW
      ========================================================== */}
      <section className="py-24 sm:py-32 px-5 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-[0.75fr_1.25fr] gap-12 items-center">
            <div>
              <span
                className="inline-flex px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-5"
                style={{
                  color: '#A78BFA',
                  background:
                    'rgba(139,92,246,0.08)',
                  border:
                    '1px solid rgba(139,92,246,0.20)',
                }}
              >
                Pro workflow
              </span>

              <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05] mb-5">
                Don't just trade.
                <br />
                <span style={{ color: '#A78BFA' }}>
                  Review yourself.
                </span>
              </h2>

              <p
                className="leading-relaxed mb-7"
                style={{ color: '#94A3B8' }}
              >
                Keep your trading decisions, risk and results
                alongside the fundamental bias that existed when
                you took the trade.
              </p>

              <div className="space-y-3">
                {[
                  'Risk-based P&L calculations',
                  'R:R and outcome tracking',
                  'Bias alignment analytics',
                  'Performance history',
                ].map(item => (
                  <div
                    key={item}
                    className="flex items-center gap-3"
                  >
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center"
                      style={{
                        background:
                          'rgba(139,92,246,0.12)',
                        color: '#A78BFA',
                      }}
                    >
                      <Check size={12} />
                    </div>

                    <span
                      className="text-sm"
                      style={{ color: '#CBD5E1' }}
                    >
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Journal mockup */}
            <div
              className="rounded-3xl p-5 sm:p-7"
              style={{
                background:
                  'linear-gradient(145deg, rgba(17,27,46,0.98), rgba(7,13,25,0.98))',
                border:
                  '1px solid rgba(139,92,246,0.28)',
                boxShadow:
                  '0 35px 90px rgba(0,0,0,0.45)',
              }}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-sm font-bold">
                    Trading Journal
                  </p>
                  <p
                    className="text-[10px] mt-1"
                    style={{ color: '#64748B' }}
                  >
                    August performance
                  </p>
                </div>

                <span
                  className="text-xs font-bold px-3 py-1.5 rounded-full"
                  style={{
                    color: '#22C55E',
                    background:
                      'rgba(34,197,94,0.10)',
                  }}
                >
                  +4.82R
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-5">
                {[
                  ['Win rate', '67%'],
                  ['Trades', '18'],
                  ['Avg R:R', '1:2.1'],
                ].map(item => (
                  <div
                    key={item[0]}
                    className="rounded-xl p-3"
                    style={{
                      backgroundColor:
                        'rgba(15,23,42,0.85)',
                      border:
                        '1px solid rgba(51,65,85,0.65)',
                    }}
                  >
                    <p
                      className="text-[9px]"
                      style={{ color: '#64748B' }}
                    >
                      {item[0]}
                    </p>

                    <p className="text-lg font-bold mt-1">
                      {item[1]}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                {[
                  {
                    pair: 'GBP/USD',
                    result: '+1.8R',
                    bias: 'Aligned',
                    color: '#22C55E',
                  },
                  {
                    pair: 'EUR/JPY',
                    result: '+2.1R',
                    bias: 'Aligned',
                    color: '#22C55E',
                  },
                  {
                    pair: 'AUD/USD',
                    result: '-1.0R',
                    bias: 'Against',
                    color: '#EF4444',
                  },
                  {
                    pair: 'USD/CAD',
                    result: '+1.9R',
                    bias: 'Aligned',
                    color: '#22C55E',
                  },
                ].map(trade => (
                  <div
                    key={trade.pair}
                    className="flex items-center gap-3 rounded-xl p-3"
                    style={{
                      backgroundColor:
                        'rgba(15,23,42,0.7)',
                      border:
                        '1px solid rgba(51,65,85,0.55)',
                    }}
                  >
                    <div className="flex-1">
                      <p className="text-xs font-bold">
                        {trade.pair}
                      </p>

                      <p
                        className="text-[9px] mt-0.5"
                        style={{ color: '#64748B' }}
                      >
                        Fundamental bias: {trade.bias}
                      </p>
                    </div>

                    <span
                      className="text-xs font-bold"
                      style={{ color: trade.color }}
                    >
                      {trade.result}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          PRICING
      ========================================================== */}
      <section
        id="pricing"
        className="py-24 sm:py-32 px-5 sm:px-6"
        style={{
          background:
            'linear-gradient(180deg, #07101D, #050914)',
        }}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span
              className="inline-flex px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-5"
              style={{
                color: '#60A5FA',
                background:
                  'rgba(59,130,246,0.08)',
                border:
                  '1px solid rgba(59,130,246,0.20)',
              }}
            >
              Simple pricing
            </span>

            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
              Start with the bias.
              <br />
              Upgrade when you need more.
            </h2>

            <p
              className="mb-7"
              style={{ color: '#64748B' }}
            >
              No complicated tiers. No trial countdown.
            </p>

            <div
              className="inline-flex items-center gap-1 rounded-xl p-1"
              style={{
                backgroundColor:
                  'rgba(15,23,42,0.8)',
                border:
                  '1px solid rgba(51,65,85,0.7)',
              }}
            >
              <button
                onClick={() => setBillingAnnual(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  backgroundColor: !billingAnnual
                    ? '#3B82F6'
                    : 'transparent',
                  color: !billingAnnual
                    ? '#FFFFFF'
                    : '#94A3B8',
                }}
              >
                Monthly
              </button>

              <button
                onClick={() => setBillingAnnual(true)}
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{
                  backgroundColor: billingAnnual
                    ? '#3B82F6'
                    : 'transparent',
                  color: billingAnnual
                    ? '#FFFFFF'
                    : '#94A3B8',
                }}
              >
                Annual{' '}
                <span
                  className="text-xs ml-1"
                  style={{
                    color: billingAnnual
                      ? '#BBF7D0'
                      : '#22C55E',
                  }}
                >
                  save ~17%
                </span>
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {/* FREE */}
            <div
              className="rounded-2xl p-7 flex flex-col"
              style={{
                background:
                  'linear-gradient(145deg, #0E1829, #09111F)',
                border:
                  '1px solid rgba(51,65,85,0.7)',
              }}
            >
              <p
                className="text-sm font-semibold mb-2"
                style={{ color: '#64748B' }}
              >
                Free
              </p>

              <div className="flex items-end gap-1 mb-2">
                <span className="text-4xl font-bold">
                  $0
                </span>
                <span
                  className="text-xs mb-1"
                  style={{ color: '#64748B' }}
                >
                  forever
                </span>
              </div>

              <p
                className="text-sm mb-7"
                style={{ color: '#64748B' }}
              >
                See the framework with GBP &amp; USD.
              </p>

              <a
                href="/signup"
                className="w-full text-center py-3 rounded-xl text-sm font-semibold mb-7"
                style={{
                  border:
                    '1px solid rgba(71,85,105,0.7)',
                  color: '#E2E8F0',
                }}
              >
                Start free
              </a>

              <ul className="space-y-3">
                {[
                  'GBP & USD',
                  'Basic currency scores',
                  'Basic catalyst calendar',
                  'No credit card required',
                ].map(item => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-sm"
                    style={{ color: '#94A3B8' }}
                  >
                    <CheckCircle
                      size={15}
                      className="shrink-0 mt-0.5"
                      style={{ color: '#22C55E' }}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* STARTER */}
            <div
              className="rounded-2xl p-7 flex flex-col"
              style={{
                background:
                  'linear-gradient(145deg, #0E1A2D, #09111F)',
                border:
                  '1px solid rgba(59,130,246,0.30)',
              }}
            >
              <p
                className="text-sm font-semibold mb-2"
                style={{ color: '#60A5FA' }}
              >
                Starter
              </p>

              <div className="flex items-end gap-1 mb-1">
                <span className="text-4xl font-bold">
                  ${starterPrice}
                </span>
                <span
                  className="text-sm mb-1"
                  style={{ color: '#64748B' }}
                >
                  /mo
                </span>
              </div>

              {billingAnnual ? (
                <p
                  className="text-xs mb-4"
                  style={{ color: '#22C55E' }}
                >
                  $249/year billed annually
                </p>
              ) : (
                <div className="h-5 mb-4" />
              )}

              <p
                className="text-sm mb-7"
                style={{ color: '#64748B' }}
              >
                Full fundamental picture across all 8 majors.
              </p>

              <a
                href="/signup"
                className="w-full text-center py-3 rounded-xl text-sm font-semibold mb-7"
                style={{
                  background:
                    'rgba(59,130,246,0.10)',
                  border:
                    '1px solid rgba(59,130,246,0.35)',
                  color: '#93C5FD',
                }}
              >
                Get Starter
              </a>

              <ul className="space-y-3">
                {[
                  'All 8 currencies',
                  'Central bank analysis',
                  'Macro scoring',
                  'COT positioning',
                  'Pair comparison',
                  'Full catalyst calendar',
                ].map(item => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-sm"
                    style={{ color: '#94A3B8' }}
                  >
                    <CheckCircle
                      size={15}
                      className="shrink-0 mt-0.5"
                      style={{ color: '#22C55E' }}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* PRO */}
            <div
              className="rounded-2xl p-7 flex flex-col relative"
              style={{
                background:
                  'linear-gradient(145deg, #101E36, #091221)',
                border:
                  '1px solid rgba(59,130,246,0.85)',
                boxShadow:
                  '0 0 50px rgba(37,99,235,0.12), inset 0 1px rgba(255,255,255,0.04)',
              }}
            >
              <div className="absolute -top-3 left-6">
                <span
                  className="text-white text-[10px] font-bold px-3 py-1.5 rounded-full"
                  style={{
                    background:
                      'linear-gradient(135deg, #3B82F6, #2563EB)',
                  }}
                >
                  MOST POPULAR
                </span>
              </div>

              <p
                className="text-sm font-semibold mb-2"
                style={{ color: '#60A5FA' }}
              >
                Pro
              </p>

              <div className="flex items-end gap-1 mb-1">
                <span className="text-4xl font-bold">
                  ${proPrice}
                </span>
                <span
                  className="text-sm mb-1"
                  style={{ color: '#64748B' }}
                >
                  /mo
                </span>
              </div>

              {billingAnnual ? (
                <p
                  className="text-xs mb-4"
                  style={{ color: '#22C55E' }}
                >
                  $449/year billed annually
                </p>
              ) : (
                <div className="h-5 mb-4" />
              )}

              <p
                className="text-sm mb-7"
                style={{ color: '#64748B' }}
              >
                For traders who want analysis and journaling in
                one workflow.
              </p>

              <a
                href="/signup"
                className="w-full text-center py-3 rounded-xl text-sm font-semibold mb-7"
                style={{
                  background:
                    'linear-gradient(135deg, #3B82F6, #2563EB)',
                  boxShadow:
                    '0 10px 30px rgba(37,99,235,0.25)',
                }}
              >
                Get Pro
              </a>

              <ul className="space-y-3">
                {[
                  'Everything in Starter',
                  'Risk-based trading journal',
                  'R:R and P&L analytics',
                  'Journal history & stats',
                  'Historical data & charts',
                  'Pair analysis write-ups',
                ].map(item => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-sm"
                    style={{ color: '#CBD5E1' }}
                  >
                    <Check
                      size={15}
                      className="shrink-0 mt-0.5"
                      style={{ color: '#60A5FA' }}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p
            className="max-w-2xl mx-auto mt-10 text-center text-xs leading-relaxed"
            style={{ color: '#64748B' }}
          >
            Trading foreign exchange involves substantial risk of loss and is not
            suitable for every investor. TradedbyDesign is not investment or trading
            advice and is not a signal service. You are solely responsible for your
            own trading decisions.
          </p>
        </div>
      </section>

      {/* =========================================================
          FAQ
      ========================================================== */}
      <section
        id="faq"
        className="py-24 sm:py-32 px-5 sm:px-6"
      >
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <span
              className="inline-flex px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-5"
              style={{
                color: '#94A3B8',
                background:
                  'rgba(148,163,184,0.06)',
                border:
                  '1px solid rgba(148,163,184,0.15)',
              }}
            >
              Questions
            </span>

            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight">
              Frequently asked.
            </h2>
          </div>

          <div className="space-y-3">
            {[
              {
                q: 'Do I need to understand macro economics?',
                a: 'No. TradedbyDesign turns the underlying data into currency scores and relative bias so you can use the information without manually analysing every release.',
              },
              {
                q: 'What timeframe is this designed for?',
                a: 'The framework is designed around a roughly 30–90 day fundamental outlook. It is context for swing trading rather than an intraday signal service.',
              },
              {
                q: 'How often does the data update?',
                a: 'COT follows the weekly CFTC release. Macro scores change as relevant releases land, while central-bank analysis changes around policy decisions and meaningful guidance.',
              },
              {
                q: 'Which currencies are covered?',
                a: 'USD, EUR, GBP, JPY, AUD, NZD, CAD and CHF — the eight major currencies.',
              },
              {
                q: 'Is TradedbyDesign a signal service?',
                a: 'No. It provides a systematic framework for evaluating currency strength through central bank, macroeconomic and positioning analysis. Your own trading process determines entries, exits and risk.',
              },
              {
                q: 'Can I cancel my subscription?',
                a: 'Yes. Paid plans can be cancelled from your billing settings.',
              },
            ].map(item => (
              <div
                key={item.q}
                className="rounded-2xl p-5 sm:p-6"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(15,23,42,0.75), rgba(8,15,27,0.75))',
                  border:
                    '1px solid rgba(51,65,85,0.65)',
                }}
              >
                <p className="font-semibold text-white mb-2">
                  {item.q}
                </p>

                <p
                  className="text-sm leading-relaxed"
                  style={{ color: '#64748B' }}
                >
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          FINAL CTA
      ========================================================== */}
      <section className="relative py-28 sm:py-36 px-5 sm:px-6 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 100%, rgba(37,99,235,0.30), transparent 55%), linear-gradient(180deg, #07101E, #061329)',
          }}
        />

        <div
          className="absolute left-0 bottom-0 w-full h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent, #2563EB, #06B6D4, transparent)',
          }}
        />

        <div className="relative max-w-3xl mx-auto text-center">
          <span
            className="inline-flex px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-6"
            style={{
              color: '#67E8F9',
              background:
                'rgba(6,182,212,0.08)',
              border:
                '1px solid rgba(6,182,212,0.20)',
            }}
          >
            Your next trade starts here
          </span>

          <h2 className="text-4xl sm:text-6xl font-bold tracking-[-0.04em] leading-[1] mb-6">
            Turn fundamental data
            <br />
            <span
              style={{
                background:
                  'linear-gradient(100deg, #60A5FA, #22D3EE, #22C55E)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              into trading direction.
            </span>
          </h2>

          <p
            className="max-w-xl mx-auto mb-9 leading-relaxed"
            style={{ color: '#94A3B8' }}
          >
            Stop piecing together the fundamental picture
            manually. Build a repeatable currency bias and bring
            it into your own trading process.
          </p>

          <a
            href="/signup"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-semibold transition-all hover:scale-[1.02]"
            style={{
              background:
                'linear-gradient(135deg, #3B82F6, #06B6D4)',
              boxShadow:
                '0 15px 45px rgba(37,99,235,0.35)',
            }}
          >
            Start free — GBP &amp; USD
            <ChevronRight size={18} />
          </a>

          <p
            className="max-w-xl mx-auto mt-8 text-xs leading-relaxed"
            style={{ color: '#64748B' }}
          >
            FX trading involves substantial risk of loss. This is not investment
            advice and not a signal service. You are solely responsible for your
            decisions.
          </p>
        </div>
      </section>

      {/* =========================================================
          FOOTER
      ========================================================== */}
      <footer
        className="py-10 px-5 sm:px-6 border-t"
        style={{
          borderColor: '#172033',
          backgroundColor: '#040812',
        }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-5">
            <a
              href="/"
              className="flex items-center gap-2 font-bold"
            >
              <div
                className="w-7 h-7 rounded-md flex items-center justify-center"
                style={{
                  background:
                    'linear-gradient(135deg, #3B82F6, #06B6D4)',
                }}
              >
                <BarChart2 size={15} />
              </div>

              Traded<span style={{ color: '#3B82F6' }}>
                byDesign
              </span>
            </a>

            <div
              className="flex flex-wrap justify-center gap-6 text-xs"
              style={{ color: '#475569' }}
            >
              <a href="/privacy">Privacy</a>
              <a href="/login">Sign in</a>
              <a href="/signup">Sign up</a>
            </div>

          </div>

          <div
            className="mt-8 pt-6 border-t text-xs leading-relaxed max-w-3xl mx-auto text-center"
            style={{ borderColor: '#172033', color: '#64748B' }}
          >
            <p>
              Trading foreign exchange and related instruments involves substantial
              risk of loss and may not be suitable for all investors. You can lose
              some or all of the capital you risk. TradedbyDesign is not investment
              advice, trading advice, or a signal service. Nothing on this site or
              in the product is a recommendation to buy, sell, or hold any
              instrument. You are solely responsible for your trading decisions and
              for complying with applicable laws in your jurisdiction.
            </p>
            <p className="mt-3" style={{ color: '#475569' }}>
              © 2026 TradedbyDesign. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;