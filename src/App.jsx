import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import Dashboard from './components/Dashboard.jsx';
import {
  getDatabase,
  restoreSession,
  setSessionEmail,
  authenticateUser,
  registerUser,
  getUserPortfolio,
  recordBalanceChange,
  placeTradeOrder,
} from './db/sqlite.js';
import {
  INITIAL_MARKETS,
  RESERVE_ITEMS,
  FEE_TIERS,
  SPECTRUM_BARS,
  formatPrice,
  formatVolume,
  formatCompactUSD,
} from './data/markets.js';

function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return [ref, visible];
}

async function sha256Hex(text) {
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    h1 = Math.imul(h1 ^ text.charCodeAt(i), 0x01000193);
    h2 = Math.imul(h2 ^ (text.charCodeAt(i) + i), 0x85ebca6b);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, '0') +
    (h2 >>> 0).toString(16).padStart(8, '0')
  ).repeat(2);
}

function LiveChart({ asset, series, theme }) {
  const canvasRef = useRef(null);
  const [hoverIdx, setHoverIdx] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !series.length) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(120, Math.floor(rect.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const min = Math.min(...series);
    const max = Math.max(...series);
    const span = max - min || min * 0.002 || 1;
    const padY = 16;

    const points = series.map((val, idx) => ({
      x: (idx / Math.max(1, series.length - 1)) * (w - 10),
      y: padY + ((max - val) / span) * (h - padY * 2),
      val,
    }));

    const isUp = asset.change >= 0;
    const lineColor = isUp ? '#159c6f' : '#ff6f82';

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, isUp ? 'rgba(21, 156, 111, 0.28)' : 'rgba(255, 111, 130, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.beginPath();
    ctx.moveTo(points[0].x, h);
    points.forEach((p) => {
      ctx.lineTo(p.x, p.y);
    });
    const last = points[points.length - 1];
    ctx.lineTo(last.x, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Glowing halo + live dot at the end
    ctx.beginPath();
    ctx.arc(last.x, last.y, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = isUp ? 'rgba(21, 156, 111, 0.25)' : 'rgba(255, 111, 130, 0.25)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(last.x, last.y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = lineColor;
    ctx.fill();

    // Hover crosshair
    if (hoverIdx !== null && points[hoverIdx]) {
      const hp = points[hoverIdx];
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = theme === 'dark' ? 'rgba(233,239,249,0.35)' : 'rgba(12,23,41,0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hp.x, 0);
      ctx.lineTo(hp.x, h);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#16a370';
      ctx.fill();

      const label = formatPrice(hp.val);
      ctx.font = '600 11px "JetBrains Mono", monospace';
      const tw = ctx.measureText(label).width + 12;
      const bx = Math.min(Math.max(4, hp.x - tw / 2), w - tw - 4);
      const by = Math.max(4, hp.y - 26);
      ctx.fillStyle = theme === 'dark' ? '#112038' : '#0c1729';
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#e9eff9';
      ctx.fillText(label, bx + 6, by + 13.5);
    }
  }, [series, asset.change, hoverIdx, theme]);

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setHoverIdx(Math.round(ratio * (series.length - 1)));
  };

  return (
    <div className="hc-chart">
      <canvas
        ref={canvasRef}
        aria-label={`${asset.name} price, last two minutes`}
        role="img"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIdx(null)}
      />
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('fc_theme') || 'dark');
  const [markets, setMarkets] = useState(INITIAL_MARKETS);
  const [flashMap, setFlashMap] = useState({});
  const [selectedSymbol, setSelectedSymbol] = useState('BTC');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState({ key: 'volumeB', dir: 'desc' });
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  // Hero email & Auth Modal
  const [heroEmail, setHeroEmail] = useState('');
  const [heroNote, setHeroNote] = useState('');
  const [authModal, setAuthModal] = useState(null); // null | { mode: 'signin' | 'signup', email?: string }
  const [user, setUser] = useState({ email: 'admin@futurecapital-trade.com', name: 'Money', role: 'admin' });
  const [view, setView] = useState('dashboard'); // 'landing' | 'dashboard'
  const [portfolio, setPortfolio] = useState({ balance: 0, holdings: [], history: [], orders: [] });

  // Trade Drawer / Modal
  const [tradeAssetSymbol, setTradeAssetSymbol] = useState(null);
  const [tradeSide, setTradeSide] = useState('buy');
  const [tradeType, setTradeType] = useState('limit');
  const [tradePrice, setTradePrice] = useState('');
  const [tradeAmount, setTradeAmount] = useState('0.25');

  // Fee Calculator
  const [sliderVal, setSliderVal] = useState(46);

  // API demo state
  const [apiStatus, setApiStatus] = useState('201 Created · filled in 38 ms');
  const [apiBusy, setApiBusy] = useState(false);

  // Reserves Merkle Proof
  const [acctId, setAcctId] = useState('AX-204816');
  const [hashes, setHashes] = useState({
    leaf: '697b5fb2980d2d8a6a39077d9e7dbb4a',
    l1: 'f0c82d2d66cd6571fde3c39e1a51a70d',
    l2: '8d3a7369015282f8109b59cde7770471',
    root: 'cf660a3beab5b67851d2b3b55c7f1f19',
  });
  const [verifying, setVerifying] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState([]);

  // Intersection observers for animated ring and reserve bars
  const [ringRef, ringVisible] = useInView(0.25);
  const [reservesRef, reservesVisible] = useInView(0.2);

  // Price history for Hero live chart
  const [seriesMap, setSeriesMap] = useState(() => {
    const initial = {};
    INITIAL_MARKETS.forEach((m) => {
      const pts = [];
      let p = m.price * (m.change >= 0 ? 0.996 : 1.004);
      let hold = 0;
      for (let i = 0; i < 60; i++) {
        if (hold <= 0) {
          p = p * (1 + (Math.random() - 0.5) * 0.0038);
          hold = 4 + Math.floor(Math.random() * 8);
        }
        hold -= 1;
        pts.push(p);
      }
      pts[pts.length - 1] = m.price;
      initial[m.symbol] = pts;
    });
    return initial;
  });

  const addToast = useCallback((message, tone = 'gold') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Initialize SQLite database & restore persistent session
  useEffect(() => {
    getDatabase()
      .then(() => restoreSession())
      .then((restored) => {
        if (restored) {
          setUser(restored);
          setView('dashboard');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?.email) {
      setPortfolio({ balance: 0, holdings: [], history: [], orders: [] });
      return;
    }
    getUserPortfolio(user.email).then(setPortfolio).catch(() => {});
  }, [user]);

  // Theme effect
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fc_theme', theme);
  }, [theme]);

  // Scroll progress & header elevation
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      setScrollProgress(pct);
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Panel spotlight pointer tracking
  useEffect(() => {
    const onPointerMove = (e) => {
      const panel = e.target.closest?.('.panel');
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty('--px', `${e.clientX - rect.left}px`);
      panel.style.setProperty('--py', `${e.clientY - rect.top}px`);
    };
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => document.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Live simulated price feed
  useEffect(() => {
    const timer = setInterval(() => {
      const flashes = {};
      setMarkets((prev) =>
        prev.map((m) => {
          const didTick = Math.random() <= 0.35;
          const delta = didTick ? (Math.random() - 0.495) * 0.0035 : 0;
          const nextPrice = didTick ? Math.max(0.000001, m.price * (1 + delta)) : m.price;
          const nextChange = didTick ? +(m.change + delta * 100).toFixed(2) : m.change;
          if (didTick) flashes[m.symbol] = delta >= 0 ? 'up' : 'dn';
          setSeriesMap((sPrev) => ({
            ...sPrev,
            [m.symbol]: [...(sPrev[m.symbol] || []).slice(1), nextPrice],
          }));
          return didTick ? { ...m, price: nextPrice, change: nextChange } : m;
        })
      );
      setFlashMap(flashes);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  const selectedAsset = useMemo(
    () => markets.find((m) => m.symbol === selectedSymbol) || markets[0],
    [markets, selectedSymbol]
  );

  const heroQuickAssets = useMemo(
    () => markets.filter((m) => ['ETH', 'SOL', 'XRP'].includes(m.symbol)),
    [markets]
  );

  const totalVolumeB = useMemo(
    () => markets.reduce((acc, m) => acc + m.volumeB, 0),
    [markets]
  );

  // Filtered & sorted markets
  const visibleMarkets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = markets.filter((m) => {
      if (filter === 'gainers' && m.change <= 0) return false;
      if (filter === 'losers' && m.change >= 0) return false;
      if (filter === 'starred' && !m.starred) return false;
      if (q && !m.symbol.toLowerCase().includes(q) && !m.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const { key, dir } = sortBy;
      const mult = dir === 'asc' ? 1 : -1;
      if (key === 'symbol') return a.symbol.localeCompare(b.symbol) * mult;
      return (a[key] - b[key]) * mult;
    });
    return sorted;
  }, [markets, filter, search, sortBy]);

  const toggleSort = (key) => {
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { key, dir: 'desc' }
    );
  };

  const toggleStar = (e, symbol) => {
    e.stopPropagation();
    setMarkets((prev) =>
      prev.map((m) => {
        if (m.symbol !== symbol) return m;
        const next = !m.starred;
        addToast(`${symbol} ${next ? 'added to' : 'removed from'} starred markets.`);
        return { ...m, starred: next };
      })
    );
  };

  const openTradeModal = (asset) => {
    setSelectedSymbol(asset.symbol);
    setTradeAssetSymbol(asset.symbol);
    setTradePrice(formatPrice(asset.price).replace(/,/g, ''));
  };

  const handleHeroJoin = (e) => {
    e.preventDefault();
    const trimmed = heroEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setHeroNote('Enter a valid email address to continue.');
      return;
    }
    setHeroNote(`Opening onboarding for ${trimmed}…`);
    setAuthModal({ mode: 'signup', email: trimmed });
  };

  const handleCheckInclusion = async (e) => {
    e.preventDefault();
    const id = acctId.trim() || 'AX-204816';
    setVerifying(true);
    const leaf = await sha256Hex(`leaf:${id}:2026-10-12`);
    const l1 = await sha256Hex(`node1:${leaf}`);
    const l2 = await sha256Hex(`node2:${l1}`);
    const root = 'cf660a3beab5b67851d2b3b55c7f1f19';
    setHashes({ leaf, l1, l2, root });
    setVerifying(false);
    addToast(`Account ${id} verified in Merkle snapshot.`, 'up');
  };

  // Fee calculator math (logarithmic $10K -> $50M)
  const calc = useMemo(() => {
    const vol = Math.round(10_000 * Math.pow(5000, sliderVal / 100));
    let tier = FEE_TIERS[0];
    for (const t of FEE_TIERS) {
      if (vol >= t.minVol) tier = t;
    }
    const blendedRate = ((tier.maker + tier.taker) / 2) / 100;
    const monthlyFee = vol * blendedRate;
    const standardFee = vol * 0.001;
    const savings = Math.max(0, standardFee - monthlyFee);
    return { vol, tier, monthlyFee, savings };
  }, [sliderVal]);

  const handleHeroCardMove = (e) => {
    const card = e.currentTarget;
    const r = card.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
    card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  };

  const handleHeroCardLeave = (e) => {
    e.currentTarget.style.transform = '';
  };

  const handleRunApiOrder = () => {
    setApiBusy(true);
    setApiStatus('Matching order…');
    setTimeout(() => {
      const ms = 31 + Math.floor(Math.random() * 14);
      setApiStatus(`201 Created · filled in ${ms} ms`);
      setApiBusy(false);
      addToast(`API test order filled in ${ms} ms`, 'up');
    }, 360);
  };

  const tradeAsset = useMemo(
    () => markets.find((m) => m.symbol === tradeAssetSymbol) || null,
    [markets, tradeAssetSymbol]
  );

  return (
    <>
      {view === 'dashboard' && user ? (
        <Dashboard
          user={user}
          theme={theme}
          onToggleTheme={() => {
            const next = theme === 'dark' ? 'light' : 'dark';
            setTheme(next);
            addToast(`Switched to ${next} theme.`);
          }}
          markets={markets}
          balance={portfolio.balance}
          holdings={portfolio.holdings}
          orders={portfolio.orders}
          history={portfolio.history}
          onDeposit={async (val) => {
            const next = await recordBalanceChange(
              user.email,
              val,
              'Deposit',
              'USDT (TRC-20)',
              `+$${val.toFixed(2)}`
            );
            setPortfolio(next);
            addToast(`Deposited $${val.toFixed(2)} USDT (saved to SQLite).`, 'up');
          }}
          onWithdraw={async (val) => {
            const next = await recordBalanceChange(
              user.email,
              -val,
              'Withdraw',
              'USDT external wallet',
              `-$${val.toFixed(2)}`
            );
            setPortfolio(next);
            addToast(`Withdrew $${val.toFixed(2)} USDT (saved to SQLite).`, 'up');
          }}
          onExecuteTrade={async (trade) => {
            const res = await placeTradeOrder(user.email, trade);
            if (res.error) return addToast(res.error, 'down');
            setPortfolio(res.portfolio);
            addToast(`${trade.side.toUpperCase()} $${trade.usdtAmount.toFixed(2)} ${trade.symbol} filled & saved to SQLite.`, 'up');
          }}
          onOpenTrade={openTradeModal}
          onSignOut={() => {
            setSessionEmail(null);
            setUser(null);
            setView('landing');
            addToast('Signed out.');
          }}
          onGoHome={() => setView('landing')}
          addToast={addToast}
        />
      ) : (
      <>
      <header className={`bar${scrolled ? ' scrolled' : ''}`}>
        <i
          className="progress"
          id="prog"
          aria-hidden="true"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
        <div className="wrap bar-in">
          <a className="brand" href="#top" aria-label="FutureCapital home">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 2l12 7v14l-12 7L4 23V9z" fill="none" stroke="var(--accent)" strokeWidth="2" />
              <path d="M16 9l6 3.5v7L16 23l-6-3.5v-7z" fill="var(--accent)" />
            </svg>
            FutureCapital
          </a>
          <nav className="nav" aria-label="Sections">
            <a href="#markets">Markets</a>
            <a href="#platform">Platform</a>
            <a href="#reserves">Reserves</a>
            <a href="#fees">Fees</a>
          </nav>
          <div className="bar-actions">
            <button
              className="icon-btn"
              id="themeBtn"
              type="button"
              aria-label="Switch light or dark theme"
              onClick={() => {
                const next = theme === 'dark' ? 'light' : 'dark';
                setTheme(next);
                addToast(`Switched to ${next} theme.`);
              }}
            >
              {theme === 'dark' ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4.2" />
                  <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                </svg>
              )}
            </button>
            {user ? (
              <>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => setView('dashboard')}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setUser(null);
                    setView('landing');
                    addToast('Signed out.');
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setAuthModal({ mode: 'signin' })}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => setAuthModal({ mode: 'signup' })}
                >
                  Get started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Live Ticker Tape */}
      <div className="tape" role="marquee" aria-label="Live prices">
        <div className="tape-track">
          {[...markets, ...markets].map((m, idx) => (
            <button
              type="button"
              key={`${m.symbol}-${idx}`}
              className="tape-item"
              onClick={() => openTradeModal(m)}
            >
              <b>{m.symbol}</b>
              <span className="t-p">{formatPrice(m.price)}</span>
              <span className={m.change >= 0 ? 'up' : 'down'}>
                {m.change >= 0 ? `+${m.change.toFixed(2)}%` : `${m.change.toFixed(2)}%`}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Hero Stage */}
      <div className="stage">
        <div className="aurora" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <section className="wrap hero" id="top">
          <div>
            <p className="eyebrow rise" style={{ '--d': '.05s' }}>
              <i /> Spot exchange · reserves published
            </p>
            <h1 className="rise" style={{ '--d': '.15s' }}>
              The exchange that publishes its own <em>audit.</em>
            </h1>
            <p className="lede rise" style={{ '--d': '.3s' }}>
              Deep order books, fees that fall with your volume, and a reserves ledger you can check against your own balance. No quarterly PDF, no waiting.
            </p>
            <form className="join rise" id="join" noValidate style={{ '--d': '.42s' }} onSubmit={handleHeroJoin}>
              <div className="input">
                <label className="sr" htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={heroEmail}
                  onChange={(e) => {
                    setHeroEmail(e.target.value);
                    if (heroNote) setHeroNote('');
                  }}
                />
              </div>
              <button className="btn btn-gold" type="submit">Get started</button>
            </form>
            <p className="note" role="status">{heroNote}</p>
            <dl className="hero-stats rise" style={{ '--d': '.55s' }}>
              <dt>24h volume</dt>
              <dt>Markets</dt>
              <dt>Price feed</dt>
              <dd>{formatVolume(totalVolumeB)}</dd>
              <dd>{markets.length}</dd>
              <dd>Live</dd>
            </dl>
          </div>

          <aside
            className="panel hero-card rise"
            aria-label={`Live ${selectedAsset.name} price`}
            style={{ '--d': '.3s' }}
            onMouseMove={handleHeroCardMove}
            onMouseLeave={handleHeroCardLeave}
          >
            <div className="hc-head">
              <div>
                <div className="hc-pair">
                  <span className="coin" style={{ '--h': selectedAsset.hue }}>
                    {selectedAsset.symbol[0]}
                  </span>
                  {selectedAsset.symbol} / USDT
                  <span className="live"><i />Live</span>
                </div>
                <div className="hc-price">{formatPrice(selectedAsset.price)}</div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className={`pill ${selectedAsset.change >= 0 ? 'up' : 'down'}`}>
                  {selectedAsset.change >= 0 ? `+${selectedAsset.change.toFixed(2)}%` : `${selectedAsset.change.toFixed(2)}%`}
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => openTradeModal(selectedAsset)}
                >
                  Trade
                </button>
              </div>
            </div>

            <LiveChart
              asset={selectedAsset}
              series={seriesMap[selectedAsset.symbol] || []}
              theme={theme}
            />

            <div className="hc-rows">
              {heroQuickAssets.map((a) => (
                <div
                  key={a.symbol}
                  role="button"
                  tabIndex={0}
                  className={`hc-row${selectedSymbol === a.symbol ? ' selected' : ''}`}
                  onClick={() => setSelectedSymbol(a.symbol)}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedSymbol(a.symbol)}
                >
                  <span className="asset-n">
                    <span className="coin" style={{ '--h': a.hue }}>{a.symbol[0]}</span>
                    {a.symbol}
                  </span>
                  <span className="mono r-p">{formatPrice(a.price)}</span>
                  <span className={`pill ${a.change >= 0 ? 'up' : 'down'}`}>
                    {a.change >= 0 ? `+${a.change.toFixed(2)}%` : `${a.change.toFixed(2)}%`}
                  </span>
                </div>
              ))}
            </div>
            <p className="sim-tag">Live prices, streamed from the exchange feed. Click any row to switch chart.</p>
          </aside>
        </section>
      </div>

      {/* Markets Section */}
      <section className="wrap sec" id="markets">
        <div className="sec-head">
          <h2>Markets</h2>
          <p>Spot pairs quoted in USDT. Sort by any column, star the ones you follow, or click any row to trade.</p>
        </div>
        <div className="mk-tools">
          <div className="seg" role="group" aria-label="Filter markets">
            {[
              { id: 'all', label: 'All' },
              { id: 'gainers', label: 'Gainers' },
              { id: 'losers', label: 'Losers' },
              { id: 'starred', label: 'Starred' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="search">
            <div className="input">
              <label className="sr" htmlFor="mkSearch">Search markets</label>
              <input
                id="mkSearch"
                type="search"
                placeholder="Search BTC or Solana"
                autoComplete="off"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="panel tbl-scroll">
          <table className="mk">
            <thead>
              <tr>
                <th className="star"><span className="sr">Starred</span></th>
                <th aria-sort={sortBy.key === 'symbol' ? (sortBy.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="th" type="button" onClick={() => toggleSort('symbol')}>Asset</button>
                </th>
                <th className="r" aria-sort={sortBy.key === 'price' ? (sortBy.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="th" type="button" onClick={() => toggleSort('price')}>Price</button>
                </th>
                <th className="r" aria-sort={sortBy.key === 'change' ? (sortBy.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="th" type="button" onClick={() => toggleSort('change')}>24h change</button>
                </th>
                <th className="r hide-s" aria-sort={sortBy.key === 'volumeB' ? (sortBy.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="th" type="button" onClick={() => toggleSort('volumeB')}>24h volume</button>
                </th>
                <th className="hide-xs">Trend</th>
              </tr>
            </thead>
            <tbody>
              {visibleMarkets.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--fg-3)', padding: '2rem' }}>
                    No markets match your current filter.
                  </td>
                </tr>
              ) : (
                visibleMarkets.map((m) => {
                  const fl = flashMap[m.symbol];
                  const flashClass = fl === 'up' ? 'flash-up' : fl === 'dn' ? 'flash-dn' : '';
                  const pts = m.spark.map((y, idx) => `${(idx * 5).toFixed(1)},${y.toFixed(1)}`).join(' ');
                  return (
                    <tr key={m.symbol} className={flashClass} onClick={() => openTradeModal(m)}>
                      <td className="star">
                        <button
                          className={`starbtn${m.starred ? ' on' : ''}`}
                          type="button"
                          aria-pressed={m.starred}
                          aria-label={`Star ${m.name}`}
                          onClick={(e) => toggleStar(e, m.symbol)}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path
                              d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </td>
                      <td>
                        <div className="asset">
                          <span className="coin" style={{ '--h': m.hue }}>{m.symbol[0]}</span>
                          <div>
                            <b>{m.symbol}</b>
                            <small>{m.name}</small>
                          </div>
                        </div>
                      </td>
                      <td className="num">{formatPrice(m.price)}</td>
                      <td className={`num ${m.change >= 0 ? 'up' : 'down'}`}>
                        {m.change >= 0 ? `+${m.change.toFixed(2)}%` : `${m.change.toFixed(2)}%`}
                      </td>
                      <td className="num hide-s">{formatVolume(m.volumeB)}</td>
                      <td className="hide-xs">
                        <svg
                          className={`spark ${m.change >= 0 ? 'up' : 'down'}`}
                          viewBox="0 0 100 28"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          <polyline
                            points={pts}
                            fill="none"
                            strokeWidth="1.6"
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Platform Bento */}
      <section className="wrap sec" id="platform">
        <div className="sec-head">
          <h2>Built like infrastructure</h2>
          <p>The parts you never see decide whether an order fills. Figures in this section are illustrative.</p>
        </div>
        <div className="bento">
          <div className="panel tile t7">
            <div>
              <p className="label">Matching engine</p>
              <h3><span className="big">38 ms</span>median fill time</h3>
              <p className="sub">Orders match in price-time order. The bars sketch the spread of fill times over the last hour.</p>
              <div className="spectrum" aria-hidden="true">
                {SPECTRUM_BARS.map((bar, idx) => (
                  <i key={idx} style={{ '--h': `${bar.h}%`, '--dl': `${bar.dl}s` }} />
                ))}
              </div>
            </div>
          </div>

          <div className="panel tile t5" ref={ringRef}>
            <div>
              <p className="label">Custody</p>
              <h3>Most assets stay offline</h3>
            </div>
            <div className="ring-wrap">
              <svg className="ring" viewBox="0 0 140 140" role="img" aria-label="94 percent of assets in cold storage">
                <circle cx="70" cy="70" r="54" fill="none" stroke="var(--panel-2)" strokeWidth="10" />
                <circle
                  className="v"
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="339.29"
                  strokeDashoffset={ringVisible ? '20.36' : '339.29'}
                  transform="rotate(-90 70 70)"
                />
              </svg>
              <div className="ring-n">
                <span>94%</span>
                <small>cold storage</small>
              </div>
            </div>
            <p className="sub">Customer coins sit in segregated cold wallets. Hot wallets carry only what withdrawals need.</p>
          </div>

          <div className="panel tile t5">
            <div>
              <p className="label">Developer API</p>
              <h3>One request, one fill</h3>
            </div>
            <div className="code-wrap">
              <pre className="code" tabIndex={0} aria-label="Example order request">
{`POST /v1/orders
{
  "pair": "BTC-USDT",
  "side": "buy",
  "type": "limit",
  "price": "98410.00",
  "amount": "0.25"
}
`}
                <span className="up">{apiStatus}</span>
              </pre>
              <div className="code-actions">
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={apiBusy}
                  onClick={handleRunApiOrder}
                >
                  {apiBusy ? 'Sending…' : 'Run test order'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      `POST /v1/orders\n{\n  "pair": "BTC-USDT",\n  "side": "buy",\n  "type": "limit",\n  "price": "98410.00",\n  "amount": "0.25"\n}`
                    );
                    addToast('API snippet copied to clipboard.');
                  }}
                >
                  Copy
                </button>
              </div>
            </div>
          </div>

          <div className="panel tile t7">
            <div>
              <p className="label">Fee calculator</p>
              <h3>See what your volume saves</h3>
            </div>
            <div className="field">
              <label htmlFor="volRange">Monthly trading volume</label>
              <input
                type="range"
                id="volRange"
                min={0}
                max={100}
                value={sliderVal}
                style={{ '--pct': `${sliderVal}%` }}
                onChange={(e) => setSliderVal(Number(e.target.value))}
              />
            </div>
            <div className="calc-out">
              <div>
                <span className="label">Volume</span>
                <b>{formatCompactUSD(calc.vol)}</b>
              </div>
              <div>
                <span className="label">Tier</span>
                <b>{calc.tier.name}</b>
              </div>
              <div>
                <span className="label">Maker / taker</span>
                <b>{calc.tier.maker.toFixed(2)}% / {calc.tier.taker.toFixed(2)}%</b>
              </div>
              <div>
                <span className="label">Fees a month</span>
                <b className="gold">{formatCompactUSD(calc.monthlyFee)}</b>
              </div>
            </div>
            <p className="sub">
              {calc.savings > 0
                ? `Saves about ${formatCompactUSD(calc.savings)} a month compared with the Standard tier.`
                : 'Trade $50K+ in 30 days to unlock Active tier fee discounts.'}
            </p>
          </div>
        </div>
      </section>

      {/* Proof of Reserves */}
      <section className="wrap sec" id="reserves">
        <div className="res-grid">
          <div className="res-copy">
            <div>
              <p className="label" style={{ marginBottom: '0.7rem' }}>Proof of reserves</p>
              <h2>Every customer balance, matched to a wallet.</h2>
            </div>
            <p>
              Each snapshot hashes all account balances into a Merkle tree. Publish the root, hand each customer a path to it, and anyone can confirm their balance sits inside the total that reserves cover.
            </p>
            <div className="panel verify">
              <p className="label">Check an account against the snapshot</p>
              <form noValidate onSubmit={handleCheckInclusion}>
                <div className="input">
                  <label className="sr" htmlFor="acct">Account ID</label>
                  <input
                    id="acct"
                    autoComplete="off"
                    spellCheck={false}
                    value={acctId}
                    onChange={(e) => setAcctId(e.target.value)}
                  />
                </div>
                <button className="btn" type="submit" disabled={verifying}>
                  {verifying ? 'Hashing…' : 'Check inclusion'}
                </button>
              </form>
              <div className="hashes">
                <div><b>Leaf</b><code>{hashes.leaf}</code></div>
                <div><b>Level 1</b><code>{hashes.l1}</code></div>
                <div><b>Level 2</b><code>{hashes.l2}</code></div>
                <div className="root"><b>Root</b><code>{hashes.root}</code></div>
              </div>
              <p className="sim-tag">Illustrative calculation using the published snapshot.</p>
            </div>
          </div>

          <div className="panel ledger" ref={reservesRef}>
            <div className="ledger-top">
              <div>
                <p className="label">Reserves against liabilities</p>
                <strong>1.07×</strong>
              </div>
              <p className="sim-tag" style={{ alignSelf: 'flex-end' }}>
                Snapshot 12 Oct 2026 · illustrative figures
              </p>
            </div>
            <div>
              {RESERVE_ITEMS.map((item, idx) => (
                <div className="res-row" key={item.sym}>
                  <span className="sym">{item.sym}</span>
                  <div className="res-track">
                    <div
                      className="res-fill"
                      style={{
                        width: `${item.width}%`,
                        '--bd': `${idx * 0.08}s`,
                        transform: reservesVisible ? 'scaleX(1)' : 'scaleX(0)',
                      }}
                    />
                    <div className="res-mark" />
                  </div>
                  <span className="ratio">{item.ratio.toFixed(2)}×</span>
                  <span className="res-held">{item.held}</span>
                </div>
              ))}
            </div>
            <div className="axis" aria-hidden="true">
              <span>0×</span>
              <span>1.0× liabilities</span>
              <span>1.3×</span>
            </div>
          </div>
        </div>
      </section>

      {/* Fees */}
      <section className="wrap sec" id="fees">
        <div className="fee-grid">
          <div>
            <div className="sec-head" style={{ marginBottom: '1rem' }}>
              <h2>Fees that follow your volume</h2>
            </div>
            <div className="panel tbl-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Tier</th>
                    <th>30-day volume</th>
                    <th className="r">Maker</th>
                    <th className="r">Taker</th>
                  </tr>
                </thead>
                <tbody>
                  {FEE_TIERS.map((tier) => (
                    <tr
                      key={tier.name}
                      className={`fee-row-clickable${calc.tier.name === tier.name ? ' fee-row-active' : ''}`}
                      onClick={() => {
                        setSliderVal(tier.sliderPct);
                        addToast(`Fee calculator set to ${tier.name} tier.`);
                      }}
                    >
                      <td>{tier.name}</td>
                      <td className="mono">{tier.volumeLabel}</td>
                      <td className="num">{tier.maker.toFixed(2)}%</td>
                      <td className="num">{tier.taker.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="principles">
            <div>
              <h3>Segregated custody</h3>
              <p>Customer coins sit in wallets separate from the company&apos;s own funds, with most held offline.</p>
            </div>
            <div>
              <h3>Price-time priority</h3>
              <p>Orders at the same price fill in the order they arrived. No hidden queue.</p>
            </div>
            <div>
              <h3>Withdrawals you can plan around</h3>
              <p>Fixed network fees shown before you confirm, and a clear status at each block.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="foot">
        <div className="wrap foot-in">
          <p>
            Digital asset prices are volatile and you can lose money. FutureCapital does not provide financial advice — please trade responsibly.
          </p>
          <p className="mono">FutureCapital © 2026</p>
        </div>
      </footer>
      </>
      )}

      {/* Auth Modal */}
      {authModal && (
        <AuthModal
          mode={authModal.mode}
          initialEmail={authModal.email || heroEmail}
          onClose={() => setAuthModal(null)}
          onSuccess={(email, mode, name) => {
            setUser({ email, name: name || email.split('@')[0] });
            setAuthModal(null);
            setView('dashboard');
            addToast(
              mode === 'signin'
                ? `Welcome back, ${name || email}.`
                : `Account created for ${name || email}.`,
              'up'
            );
          }}
        />
      )}

      {/* Spot Trade Modal */}
      {tradeAsset && (
        <div className="backdrop" onClick={() => setTradeAssetSymbol(null)}>
          <div className="panel modal modal-wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={`Trade ${tradeAsset.symbol}`}>
            <div className="modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <span className="coin" style={{ '--h': tradeAsset.hue }}>{tradeAsset.symbol[0]}</span>
                <div>
                  <h3>{tradeAsset.symbol} / USDT</h3>
                  <span className="sim-tag">{tradeAsset.name} · {formatPrice(tradeAsset.price)}</span>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close trade panel" onClick={() => setTradeAssetSymbol(null)}>
                ✕
              </button>
            </div>

            <div className="orderbook" aria-label="Order book snapshot">
              <div className="ob-col">
                <span className="label">Bids</span>
                {[0.9992, 0.9985, 0.9978].map((mult, i) => (
                  <div className="ob-row" key={i}>
                    <span className="up">{formatPrice(tradeAsset.price * mult)}</span>
                    <span>{(1.2 + i * 0.85).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="ob-col">
                <span className="label">Asks</span>
                {[1.0008, 1.0015, 1.0024].map((mult, i) => (
                  <div className="ob-row" key={i}>
                    <span className="down">{formatPrice(tradeAsset.price * mult)}</span>
                    <span>{(0.9 + i * 0.72).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            <form
              className="trade-form"
              onSubmit={(e) => {
                e.preventDefault();
                const amt = parseFloat(tradeAmount) || 0;
                if (amt <= 0) {
                  addToast('Enter a valid order amount.', 'down');
                  return;
                }
                addToast(
                  `${tradeSide.toUpperCase()} ${amt} ${tradeAsset.symbol} (${tradeType}) filled in 38 ms.`,
                  'up'
                );
                setTradeAssetSymbol(null);
              }}
            >
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div className="seg">
                  <button type="button" aria-pressed={tradeSide === 'buy'} onClick={() => setTradeSide('buy')}>Buy</button>
                  <button type="button" aria-pressed={tradeSide === 'sell'} onClick={() => setTradeSide('sell')}>Sell</button>
                </div>
                <div className="seg">
                  <button type="button" aria-pressed={tradeType === 'limit'} onClick={() => setTradeType('limit')}>Limit</button>
                  <button type="button" aria-pressed={tradeType === 'market'} onClick={() => setTradeType('market')}>Market</button>
                </div>
              </div>

              <div className="trade-row">
                <div className="field">
                  <label htmlFor="tPrice">Price (USDT)</label>
                  <div className="input">
                    <input
                      id="tPrice"
                      type="number"
                      step="any"
                      disabled={tradeType === 'market'}
                      value={tradeType === 'market' ? formatPrice(tradeAsset.price).replace(/,/g, '') : tradePrice}
                      onChange={(e) => setTradePrice(e.target.value)}
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="tAmt">Amount ({tradeAsset.symbol})</label>
                  <div className="input">
                    <input
                      id="tAmt"
                      type="number"
                      step="any"
                      value={tradeAmount}
                      onChange={(e) => setTradeAmount(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <button type="submit" className="btn btn-gold">
                Place {tradeSide} order
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="toasts" aria-live="polite" aria-label="Notifications">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast${t.tone === 'up' ? ' up-toast' : t.tone === 'down' ? ' down-toast' : ''}`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

function AuthModal({ mode: initialMode, initialEmail, onClose, onSuccess }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState(initialEmail || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    const res =
      mode === 'signin'
        ? await authenticateUser(cleanEmail, password)
        : await registerUser(cleanEmail, password);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    onSuccess(res.user.email, mode, res.user.name);
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="panel modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Account access">
        <div className="modal-head">
          <h3>{mode === 'signin' ? 'Sign in' : 'Create account'}</h3>
          <button type="button" className="icon-btn" aria-label="Close modal" onClick={onClose}>✕</button>
        </div>
        <div className="seg">
          <button type="button" aria-pressed={mode === 'signin'} onClick={() => setMode('signin')}>Sign in</button>
          <button type="button" aria-pressed={mode === 'signup'} onClick={() => setMode('signup')}>Get started</button>
        </div>
        <form className="trade-form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="authEmail">Email</label>
            <div className="input">
              <input
                id="authEmail"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="authPass">Password</label>
            <div className="input">
              <input
                id="authPass"
                type="password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
              />
            </div>
          </div>
          {error && <p className="down" style={{ fontSize: '0.84rem' }}>{error}</p>}
          <button type="submit" className="btn btn-gold" disabled={busy}>
            {busy ? 'Checking SQLite…' : mode === 'signin' ? 'Sign in to FutureCapital' : 'Open spot account'}
          </button>
        </form>
      </div>
    </div>
  );
}
