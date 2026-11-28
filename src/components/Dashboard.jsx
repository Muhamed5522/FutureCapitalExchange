import React, { useState, useMemo } from 'react';
import { formatPrice, formatVolume } from '../data/markets.js';
import TradeTerminal from './TradeTerminal.jsx';

const NAV_GROUPS = [
  {
    label: 'Browse',
    items: [
      { id: 'home', label: 'Home', icon: 'home' },
      { id: 'markets', label: 'Markets', icon: 'markets' },
      { id: 'trade', label: 'Trade', icon: 'trade' },
      { id: 'arbitrage', label: 'AI Arbitrage', icon: 'bot' },
    ],
  },
  {
    label: 'My wallet',
    items: [
      { id: 'assets', label: 'Assets', icon: 'assets' },
      { id: 'deposit', label: 'Deposit', icon: 'deposit' },
      { id: 'loans', label: 'Loans', icon: 'loans' },
      { id: 'withdraw', label: 'Withdraw', icon: 'withdraw' },
      { id: 'history', label: 'History', icon: 'history' },
    ],
  },
  {
    label: 'Help & Support',
    items: [{ id: 'support', label: 'Contact Support', icon: 'support' }],
  },
];

function NavIcon({ name }) {
  switch (name) {
    case 'home':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
          <path d="M10 21v-6h4v6" />
        </svg>
      );
    case 'markets':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="M7 15l4-4 3 3 5-6" />
        </svg>
      );
    case 'trade':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 4l-3 8 3 8" />
          <path d="M17 4l3 8-3 8" />
          <path d="M4 12h3M17 12h3" />
        </svg>
      );
    case 'bot':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="8" width="16" height="12" rx="3" />
          <path d="M12 8V4M9 4h6" />
          <path d="M9 14h.01M15 14h.01" />
          <path d="M9.5 17.5h5" />
        </svg>
      );
    case 'assets':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M9 7V5a3 3 0 0 1 6 0v2" />
          <circle cx="12" cy="13.5" r="1.6" />
        </svg>
      );
    case 'deposit':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v11" />
          <path d="M8 10l4 4 4-4" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
      );
    case 'loans':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 9l9-5 9 5" />
          <path d="M5 9v9M9.5 9v9M14.5 9v9M19 9v9" />
          <path d="M3 20h18" />
        </svg>
      );
    case 'withdraw':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20V9" />
          <path d="M8 13l4-4 4 4" />
          <path d="M4 5V3a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2" />
        </svg>
      );
    case 'history':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 4v4h4" />
          <path d="M12 8v4l3 2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 13a8 8 0 0 1 16 0" />
          <rect x="3" y="13" width="4" height="6" rx="2" />
          <rect x="17" y="13" width="4" height="6" rx="2" />
          <path d="M19 19a3 3 0 0 1-3 3h-2" />
        </svg>
      );
  }
}

function HeroCoinArt() {
  const row1 = Array.from({ length: 12 }, (_, i) => 56 + i * 44.4167);
  const row3 = [
    { x: 56, w: 59.125 },
    ...Array.from({ length: 10 }, (_, i) => ({ x: 120.125 + i * 44.4167, w: 39.4167 })),
    { x: 564.2917, w: 59.125 },
  ];

  return (
    <div className="dash-hero-art" aria-hidden="true">
      <svg className="dash-hero-art-svg" viewBox="0 0 640 320" preserveAspectRatio="xMaxYMid meet" role="img">
        <defs>
          <radialGradient id="rimGlow" cx="0.5" cy="0.42" r="0.65">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb,var(--accent) 55%,transparent)' }} />
            <stop offset="0.5" style={{ stopColor: 'color-mix(in srgb,var(--accent) 22%,transparent)' }} />
            <stop offset="1" style={{ stopColor: 'transparent' }} />
          </radialGradient>
          <radialGradient id="goldMetal" cx="0.36" cy="0.3" r="0.95">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb,var(--accent) 45%,white)' }} />
            <stop offset="0.22" style={{ stopColor: 'color-mix(in srgb,var(--accent) 74%,white)' }} />
            <stop offset="0.5" style={{ stopColor: 'var(--accent)' }} />
            <stop offset="0.78" style={{ stopColor: 'color-mix(in srgb,var(--accent) 64%,black)' }} />
            <stop offset="0.94" style={{ stopColor: 'color-mix(in srgb,var(--accent) 36%,black)' }} />
            <stop offset="1" style={{ stopColor: 'color-mix(in srgb,var(--accent) 22%,black)' }} />
          </radialGradient>
          <linearGradient id="rimStroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb,var(--accent) 42%,white)' }} />
            <stop offset="0.5" style={{ stopColor: 'color-mix(in srgb,var(--accent) 72%,black)' }} />
            <stop offset="1" style={{ stopColor: 'color-mix(in srgb,var(--accent) 38%,black)' }} />
          </linearGradient>
          <radialGradient id="recess" cx="0.45" cy="0.4" r="0.9">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb,var(--accent) 22%,black)' }} />
            <stop offset="1" style={{ stopColor: 'color-mix(in srgb,var(--accent) 8%,black)' }} />
          </radialGradient>
          <linearGradient id="bGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb,var(--accent) 72%,black)' }} />
            <stop offset="0.55" style={{ stopColor: 'color-mix(in srgb,var(--accent) 46%,black)' }} />
            <stop offset="1" style={{ stopColor: 'color-mix(in srgb,var(--accent) 30%,black)' }} />
          </linearGradient>
          <radialGradient id="coinShade" cx="0.5" cy="0.4" r="0.55">
            <stop offset="0" stopColor="rgba(8,4,0,0)" />
            <stop offset="0.72" stopColor="rgba(22,11,0,0.2)" />
            <stop offset="1" stopColor="rgba(6,3,0,0.58)" />
          </radialGradient>
          <radialGradient id="gloss" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="rgba(255,255,255,0.85)" />
            <stop offset="1" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
          <linearGradient id="capG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb,var(--fg) 12%,var(--panel-2))' }} />
            <stop offset="0.55" style={{ stopColor: 'var(--panel-2)' }} />
            <stop offset="1" style={{ stopColor: 'color-mix(in srgb,var(--bg) 60%,black)' }} />
          </linearGradient>
          <linearGradient id="plank" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--panel-2)' }} />
            <stop offset="1" style={{ stopColor: 'color-mix(in srgb,var(--bg) 70%,black)' }} />
          </linearGradient>
          <linearGradient id="warmGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'color-mix(in srgb,var(--accent) 22%,transparent)' }} />
            <stop offset="1" style={{ stopColor: 'transparent' }} />
          </linearGradient>
          <filter id="soft" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <filter id="softSm" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <circle cx="400" cy="124" r="150" fill="url(#rimGlow)" filter="url(#soft)" />
        <rect x="40" y="190" width="560" height="118" rx="20" fill="url(#plank)" strokeWidth="1.5" style={{ stroke: 'var(--line)' }} />
        {row1.map((x, i) => (
          <rect key={`r1-${i}`} x={x} y="200" width="39.42" height="24" rx="5" fill="url(#capG)" strokeWidth="1" style={{ stroke: 'var(--line)' }} />
        ))}
        {row1.map((x, i) => (
          <rect key={`r2-${i}`} x={x} y="230" width="39.42" height="24" rx="5" fill="url(#capG)" strokeWidth="1" style={{ stroke: 'var(--line)' }} />
        ))}
        {row3.map((k, i) => (
          <rect key={`r3-${i}`} x={k.x} y="260" width={k.w} height="24" rx="5" fill="url(#capG)" strokeWidth="1" style={{ stroke: 'var(--line)' }} />
        ))}
        <rect x="40" y="190" width="560" height="110" rx="20" fill="url(#warmGlow)" />
        <ellipse cx="400" cy="212" rx="84" ry="16" fill="rgba(4,5,10,0.62)" filter="url(#softSm)" />
        <g>
          <circle cx="400" cy="120" r="96" fill="url(#goldMetal)" />
          <circle cx="400" cy="120" r="96" fill="none" stroke="url(#rimStroke)" strokeWidth="3" />
          <circle cx="400" cy="120" r="91" fill="none" strokeWidth="1" style={{ stroke: 'color-mix(in srgb,var(--accent) 34%,transparent)' }} />
          <circle cx="400" cy="120" r="85" fill="none" strokeWidth="1.2" style={{ stroke: 'color-mix(in srgb,var(--accent) 42%,black)' }} />
          <circle cx="400" cy="120" r="81" fill="url(#recess)" />
          <g transform="translate(400 120) scale(6) translate(-12 -12)">
            <path
              d="M17.06 11.57A3.9 3.9 0 0 0 18 9c0-1.86-1.27-3.43-3-3.87V3h-2v2h-2V3H9v2H6v2h2v10H6v2h3v2h2v-2h2v2h2v-2c2.21 0 4-1.79 4-4c0-1.45-.78-2.73-1.94-3.43M10 7h4c1.1 0 2 .9 2 2s-.9 2-2 2h-4zm5 10h-5v-4h5c1.1 0 2 .9 2 2s-.9 2-2 2"
              transform="translate(0 2)"
              style={{ fill: 'color-mix(in srgb,var(--accent) 20%,black)' }}
            />
            <path
              d="M17.06 11.57A3.9 3.9 0 0 0 18 9c0-1.86-1.27-3.43-3-3.87V3h-2v2h-2V3H9v2H6v2h2v10H6v2h3v2h2v-2h2v2h2v-2c2.21 0 4-1.79 4-4c0-1.45-.78-2.73-1.94-3.43M10 7h4c1.1 0 2 .9 2 2s-.9 2-2 2h-4zm5 10h-5v-4h5c1.1 0 2 .9 2 2s-.9 2-2 2"
              fill="url(#bGold)"
              strokeWidth="0.5"
              style={{ stroke: 'color-mix(in srgb,var(--accent) 50%,white)' }}
            />
          </g>
          <circle cx="400" cy="120" r="96" fill="url(#coinShade)" />
          <ellipse cx="362" cy="80" rx="52" ry="33" fill="url(#gloss)" opacity="0.55" transform="rotate(-24 362 80)" />
        </g>
      </svg>
    </div>
  );
}

export default function Dashboard({
  user,
  theme,
  onToggleTheme,
  markets,
  balance,
  holdings = [],
  orders = [],
  history,
  onDeposit,
  onWithdraw,
  onExecuteTrade,
  onOpenTrade,
  onSignOut,
  onGoHome,
  addToast,
}) {
  const [activeTab, setActiveTab] = useState('home');
  const [tradeSymbol, setTradeSymbol] = useState('BTC');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [depositAmt, setDepositAmt] = useState('1000');
  const [withdrawAmt, setWithdrawAmt] = useState('250');
  const [botRunning, setBotRunning] = useState(false);

  const displayName = user?.name || (user?.email ? user.email.split('@')[0] : 'Money');
  const avatarLetter = displayName[0]?.toUpperCase() || 'M';

  const topMovers = useMemo(() => {
    const picks = ['BCH', 'BNB', 'TON'];
    return picks.map((s) => markets.find((m) => m.symbol === s)).filter(Boolean);
  }, [markets]);

  const activeTitle = useMemo(() => {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => i.id === activeTab);
      if (found) return found.label;
    }
    return 'Home';
  }, [activeTab]);

  const selectTab = (id) => {
    setActiveTab(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="dash">
      {mobileNavOpen && <div className="dash-nav-backdrop" onClick={() => setMobileNavOpen(false)} />}
      <nav className={`dash-nav${mobileNavOpen ? ' open' : ''}`} aria-label="Dashboard">
        <a
          className="brand dash-side-brand"
          href="#top"
          aria-label="FutureCapital home"
          onClick={(e) => {
            e.preventDefault();
            onGoHome();
          }}
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 2l12 7v14l-12 7L4 23V9z" fill="none" stroke="var(--accent)" strokeWidth="2" />
            <path d="M16 9l6 3.5v7L16 23l-6-3.5v-7z" fill="var(--accent)" />
          </svg>
          FutureCapital
        </a>

        <div className="dash-nav-items">
          {NAV_GROUPS.map((group) => (
            <div className="dash-nav-group" key={group.label}>
              <span className="dash-nav-group-label">{group.label}</span>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={activeTab === item.id ? 'true' : 'false'}
                  onClick={() => selectTab(item.id)}
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="dash-side-foot">
          <button
            type="button"
            className="dash-side-user"
            onClick={() => selectTab('profile')}
          >
            <span className="dash-avatar">{avatarLetter}</span>
            <span className="dash-side-user-meta">
              <strong>{displayName}</strong>
              <small>View profile</small>
            </span>
          </button>
          <button type="button" className="dash-side-signout" onClick={onSignOut}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <path d="M10 17l5-5-5-5" />
              <path d="M15 12H3" />
            </svg>
            <span>Sign out</span>
          </button>
        </div>
      </nav>

      <header className="dash-top">
        <div className="wrap dash-top-in">
          <button
            type="button"
            className="dash-iconbtn dash-nav-toggle"
            aria-label="Open navigation"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <a
            className="brand dash-top-brand"
            href="#top"
            aria-label="FutureCapital home"
            onClick={(e) => {
              e.preventDefault();
              onGoHome();
            }}
          >
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 2l12 7v14l-12 7L4 23V9z" fill="none" stroke="var(--accent)" strokeWidth="2" />
              <path d="M16 9l6 3.5v7L16 23l-6-3.5v-7z" fill="var(--accent)" />
            </svg>
            FutureCapital
          </a>
          <h2 className="dash-top-title">{activeTitle}</h2>
          <div className="dash-actions">
            <button
              type="button"
              className="dash-iconbtn"
              aria-label="Switch theme"
              title="Switch theme"
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4.2" />
                  <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                </svg>
              )}
            </button>
            <button
              type="button"
              className="dash-iconbtn dash-support-btn"
              aria-label="Contact support"
              title="Contact support"
              onClick={() => selectTab('support')}
            >
              <NavIcon name="support" />
            </button>
            <div className="notif-wrap">
              <button
                type="button"
                className="dash-iconbtn"
                aria-label="Notifications"
                aria-haspopup="true"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((v) => !v)}
              >
                <span className="notif-dot" />
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </button>
              {notifOpen && (
                <div className="panel notif-pop">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="label">Notifications</span>
                    <button type="button" className="btn btn-sm" onClick={() => setNotifOpen(false)}>Close</button>
                  </div>
                  <div className="notif-item">Proof of reserves snapshot 12 Oct 2026 verified (1.07×).</div>
                  <div className="notif-item">Signed in as <strong>{displayName}</strong>.</div>
                </div>
              )}
            </div>
            <button
              type="button"
              className="dash-user dash-top-user"
              onClick={() => selectTab('profile')}
            >
              <span className="dash-avatar">{avatarLetter}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main">
        <div className="dash-pad">
          {activeTab === 'home' && (
            <>
              <section className="dash-hero">
                <div className="dash-hero-copy">
                  <p className="eyebrow dash-hero-eyebrow"><i /> Portfolio overview</p>
                  <h1>Good to see you, {displayName}.</h1>
                  <p>Here&apos;s what&apos;s happening with your portfolio.</p>
                </div>
                <HeroCoinArt />
              </section>

              <section className="dash-card dash-balance">
                <div className="dash-balance-label">Total balance</div>
                <div className="dash-balance-value">
                  ≈ ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="dash-balance-meta">
                  <span className="chg up">+0.00%</span>
                  <span>24h</span>
                </div>
                <div className="dash-balance-actions">
                  <button type="button" className="btn btn-gold" onClick={() => selectTab('deposit')}>Deposit</button>
                  <button type="button" className="btn btn-ghost" onClick={() => selectTab('withdraw')}>Withdraw</button>
                </div>
              </section>

              <section className="dash-stats">
                <div className="dash-card dash-stat">
                  <span className="dash-stat-label">24h volume</span>
                  <span className="dash-stat-value">$1255M</span>
                </div>
                <div className="dash-card dash-stat">
                  <span className="dash-stat-label">Markets</span>
                  <span className="dash-stat-value">{markets.length}</span>
                </div>
              </section>

              <section className="dash-card">
                <h2 className="dash-sec-title">Top movers</h2>
                <ul className="dash-movers">
                  {topMovers.map((m) => {
                    const pts = m.spark.map((y, idx) => `${(idx * 5).toFixed(1)},${(y + 4).toFixed(1)}`).join(' ');
                    return (
                      <li key={m.symbol} onClick={() => onOpenTrade(m)}>
                        <span className="dash-coin">
                          <i className="coin" style={{ background: `hsl(${m.hue} 68% 48%)` }}>{m.symbol[0]}</i>
                          <span>
                            <b>{m.symbol}</b>
                            <small>{m.name}</small>
                          </span>
                        </span>
                        <svg className="spark" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
                          <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2" />
                        </svg>
                        <span className="dash-movers-price">{formatPrice(m.price)}</span>
                        <span className={`chg ${m.change >= 0 ? 'up' : 'down'}`}>
                          {m.change >= 0 ? `+${m.change.toFixed(2)}%` : `${m.change.toFixed(2)}%`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}

          {activeTab === 'markets' && (
            <section className="dash-card tbl-scroll">
              <h2 className="dash-sec-title">All Spot Markets ({markets.length})</h2>
              <table className="mk">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th className="r">Price</th>
                    <th className="r">24h</th>
                    <th className="r">Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {markets.map((m) => (
                    <tr key={m.symbol} onClick={() => onOpenTrade(m)}>
                      <td>
                        <div className="asset">
                          <span className="coin" style={{ '--h': m.hue }}>{m.symbol[0]}</span>
                          <div><b>{m.symbol}</b><small>{m.name}</small></div>
                        </div>
                      </td>
                      <td className="num">{formatPrice(m.price)}</td>
                      <td className={`num ${m.change >= 0 ? 'up' : 'down'}`}>
                        {m.change >= 0 ? `+${m.change.toFixed(2)}%` : `${m.change.toFixed(2)}%`}
                      </td>
                      <td className="num">{formatVolume(m.volumeB)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {activeTab === 'deposit' && (
            <section className="dash-card" style={{ display: 'grid', gap: '1rem', maxWidth: '520px' }}>
              <h2 className="dash-sec-title" style={{ marginBottom: 0 }}>Deposit USDT</h2>
              <p className="sub">Instant simulated deposit into your segregated FutureCapital wallet.</p>
              <div className="field">
                <label htmlFor="depAmt">Amount (USDT)</label>
                <div className="input">
                  <input id="depAmt" type="number" value={depositAmt} onChange={(e) => setDepositAmt(e.target.value)} />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-gold"
                onClick={async () => {
                  const val = parseFloat(depositAmt) || 0;
                  if (val <= 0) return addToast('Enter a positive amount.', 'down');
                  await onDeposit(val);
                  selectTab('home');
                }}
              >
                Confirm Deposit
              </button>
            </section>
          )}

          {activeTab === 'withdraw' && (
            <section className="dash-card" style={{ display: 'grid', gap: '1rem', maxWidth: '520px' }}>
              <h2 className="dash-sec-title" style={{ marginBottom: 0 }}>Withdraw USDT</h2>
              <p className="sub">Available balance: ${balance.toFixed(2)}</p>
              <div className="field">
                <label htmlFor="wdAmt">Amount (USDT)</label>
                <div className="input">
                  <input id="wdAmt" type="number" value={withdrawAmt} onChange={(e) => setWithdrawAmt(e.target.value)} />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-gold"
                onClick={async () => {
                  const val = parseFloat(withdrawAmt) || 0;
                  if (val <= 0 || val > balance) return addToast('Insufficient balance for withdrawal.', 'down');
                  await onWithdraw(val);
                  selectTab('home');
                }}
              >
                Request Withdrawal
              </button>
            </section>
          )}

          {activeTab === 'arbitrage' && (
            <section className="dash-card" style={{ display: 'grid', gap: '1rem' }}>
              <h2 className="dash-sec-title" style={{ marginBottom: 0 }}>AI Arbitrage Engine</h2>
              <p className="sub">Automated cross-venue spread capture with 38 ms median execution.</p>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => {
                    setBotRunning((r) => !r);
                    addToast(botRunning ? 'AI Arbitrage paused.' : 'AI Arbitrage strategy started.', 'up');
                  }}
                >
                  {botRunning ? 'Pause Strategy' : 'Start AI Arbitrage'}
                </button>
                <span className={`pill ${botRunning ? 'up' : ''}`}>{botRunning ? 'Running · 0.04% avg spread' : 'Idle'}</span>
              </div>
            </section>
          )}

          {activeTab === 'trade' && (
            <TradeTerminal
              markets={markets}
              selectedSymbol={tradeSymbol}
              onSelectSymbol={setTradeSymbol}
              balance={balance}
              holdings={holdings}
              orders={orders}
              onExecuteTrade={onExecuteTrade}
              theme={theme}
              addToast={addToast}
            />
          )}

          {['assets', 'loans', 'history', 'support', 'profile'].includes(activeTab) && (
            <section className="dash-card" style={{ display: 'grid', gap: '1rem' }}>
              <h2 className="dash-sec-title" style={{ marginBottom: 0 }}>{activeTitle}</h2>
              {activeTab === 'history' ? (
                <div className="tbl-scroll">
                  <table>
                    <thead><tr><th>Type</th><th>Detail</th><th className="r">Amount</th><th className="r">Time</th></tr></thead>
                    <tbody>
                      {history.map((row) => (
                        <tr key={row.id}>
                          <td>{row.type}</td>
                          <td>{row.detail}</td>
                          <td className="num" style={{ textAlign: 'right' }}>{row.amount}</td>
                          <td className="num" style={{ textAlign: 'right', color: 'var(--fg-3)' }}>{row.time}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : activeTab === 'assets' ? (
                <div className="tbl-scroll">
                  <table>
                    <thead><tr><th>Asset</th><th className="r">Balance</th></tr></thead>
                    <tbody>
                      <tr>
                        <td><b>USDT</b></td>
                        <td className="num" style={{ textAlign: 'right' }}>${balance.toFixed(2)}</td>
                      </tr>
                      {holdings.map((h) => (
                        <tr key={h.asset}>
                          <td><b>{h.asset}</b></td>
                          <td className="num" style={{ textAlign: 'right' }}>{h.amount.toFixed(6)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="sub">
                  {activeTab === 'profile'
                    ? `Signed in as ${displayName} (${user?.email || 'admin@futurecapital-trade.com'}) · Role: ${user?.role || 'user'}.`
                    : `Your ${activeTitle.toLowerCase()} workspace is active. Available balance: $${balance.toFixed(2)} USDT.`}
                </p>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
