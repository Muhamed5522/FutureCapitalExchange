import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatPrice, formatVolume } from '../data/markets.js';

const TIMEFRAMES = ['1m', '15m', '30m', '1h', '4h', '1d'];

function generateCandles(basePrice, count = 84) {
  const candles = [];
  let p = basePrice * 1.018;
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const drop = i === 18 ? -0.022 : (Math.random() - 0.505) * 0.0065;
    const open = p;
    const close = Math.max(0.00001, open * (1 + drop));
    const spread = Math.abs(close - open) + open * (0.001 + Math.random() * 0.0025);
    const high = Math.max(open, close) + spread * (0.3 + Math.random() * 0.7);
    const low = Math.min(open, close) - spread * (0.3 + Math.random() * 0.7);
    const vol = (i === 18 ? 1400 : 80 + Math.random() * 340) * (i === 48 ? 2.5 : 1);
    candles.push({
      t: now - (count - i) * 15 * 60 * 1000,
      open,
      high,
      low,
      close,
      vol,
    });
    p = close;
  }
  candles[candles.length - 1].close = basePrice;
  return candles;
}

export default function TradeTerminal({
  markets,
  selectedSymbol,
  onSelectSymbol,
  balance,
  holdings,
  orders,
  onExecuteTrade,
  theme,
  addToast,
}) {
  const [tf, setTf] = useState('15m');
  const [candles, setCandles] = useState([]);
  const [sourceTag, setSourceTag] = useState('Binance feed');
  const [hoverIdx, setHoverIdx] = useState(null);
  const [usdtAmt, setUsdtAmt] = useState('250');
  const [duration, setDuration] = useState('30s');
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef(null);

  const asset = useMemo(
    () => markets.find((m) => m.symbol === selectedSymbol) || markets[0],
    [markets, selectedSymbol]
  );

  // Fetch live Binance klines with seamless fallback
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(
          `https://api.binance.com/api/v3/klines?symbol=${asset.symbol}USDT&interval=${tf}&limit=84`
        );
        if (!res.ok) throw new Error('HTTP error');
        const raw = await res.json();
        if (cancelled || !Array.isArray(raw) || raw.length < 10) return;
        const parsed = raw.map((k) => ({
          t: k[0],
          open: parseFloat(k[1]),
          high: parseFloat(k[2]),
          low: parseFloat(k[3]),
          close: parseFloat(k[4]),
          vol: parseFloat(k[5]),
        }));
        setCandles(parsed);
        setSourceTag('Binance Live');
      } catch {
        if (!cancelled) {
          setCandles(generateCandles(asset.price));
          setSourceTag('Indicative feed');
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [asset.symbol, tf]);

  // Draw Candlestick + Volume chart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !candles.length) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const rightAxisW = 68;
    const bottomAxisH = 24;
    const plotW = w - rightAxisW;
    const priceH = Math.floor((h - bottomAxisH) * 0.72);
    const volTop = priceH + 8;
    const volH = h - bottomAxisH - volTop;

    const highs = candles.map((c) => c.high);
    const lows = candles.map((c) => c.low);
    const maxP = Math.max(...highs);
    const minP = Math.min(...lows);
    const spanP = maxP - minP || 1;
    const maxV = Math.max(...candles.map((c) => c.vol)) || 1;

    const yForPrice = (p) => 12 + ((maxP - p) / spanP) * (priceH - 20);

    // Grid lines
    ctx.strokeStyle = theme === 'dark' ? 'rgba(233,239,249,0.06)' : 'rgba(12,23,41,0.07)';
    ctx.lineWidth = 1;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = theme === 'dark' ? '#7186a6' : '#647896';

    for (let i = 0; i <= 5; i++) {
      const val = minP + (spanP * i) / 5;
      const y = yForPrice(val);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();
      ctx.fillText(formatPrice(val), plotW + 6, y + 3);
    }

    const step = plotW / candles.length;
    const barW = Math.max(2, Math.floor(step * 0.62));

    candles.forEach((c, i) => {
      const cx = i * step + step / 2;
      const isUp = c.close >= c.open;
      const color = isUp ? '#159c6f' : '#ff6f82';

      // Wick
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, yForPrice(c.high));
      ctx.lineTo(cx, yForPrice(c.low));
      ctx.stroke();

      // Body
      const yOpen = yForPrice(c.open);
      const yClose = yForPrice(c.close);
      const bodyTop = Math.min(yOpen, yClose);
      const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
      ctx.fillStyle = color;
      ctx.fillRect(cx - barW / 2, bodyTop, barW, bodyH);

      // Volume bar
      const vh = (c.vol / maxV) * (volH - 6);
      ctx.fillStyle = isUp ? 'rgba(21, 156, 111, 0.42)' : 'rgba(255, 111, 130, 0.42)';
      ctx.fillRect(cx - barW / 2, volTop + volH - vh, barW, vh);
    });

    // Current price dashed line & axis tag
    const last = candles[candles.length - 1];
    const lastY = yForPrice(last.close);
    const lastColor = last.close >= last.open ? '#159c6f' : '#ff6f82';
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = lastColor;
    ctx.beginPath();
    ctx.moveTo(0, lastY);
    ctx.lineTo(plotW, lastY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = lastColor;
    ctx.fillRect(plotW + 2, lastY - 9, rightAxisW - 4, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(formatPrice(last.close), plotW + 6, lastY + 3.5);

    // Bottom time labels
    ctx.fillStyle = theme === 'dark' ? '#7186a6' : '#647896';
    for (let i = 6; i < candles.length; i += 14) {
      const d = new Date(candles[i].t);
      const label = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      ctx.fillText(label, i * step, h - 7);
    }

    // Hover crosshair
    if (hoverIdx !== null && candles[hoverIdx]) {
      const hc = candles[hoverIdx];
      const hx = hoverIdx * step + step / 2;
      const hy = yForPrice(hc.close);
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = theme === 'dark' ? 'rgba(233,239,249,0.4)' : 'rgba(12,23,41,0.35)';
      ctx.beginPath();
      ctx.moveTo(hx, 0);
      ctx.lineTo(hx, h - bottomAxisH);
      ctx.moveTo(0, hy);
      ctx.lineTo(plotW, hy);
      ctx.stroke();
      ctx.restore();
    }
  }, [candles, hoverIdx, theme]);

  const activeCandle = hoverIdx !== null && candles[hoverIdx] ? candles[hoverIdx] : candles[candles.length - 1];
  const high24 = candles.length ? Math.max(...candles.map((c) => c.high)) : asset.price * 1.02;
  const low24 = candles.length ? Math.min(...candles.map((c) => c.low)) : asset.price * 0.98;
  const heldAsset = holdings.find((h) => h.asset === asset.symbol)?.amount || 0;

  const handleTrade = async (side) => {
    const val = parseFloat(usdtAmt) || 0;
    if (val <= 0) return addToast('Enter a valid USDT amount.', 'down');
    setBusy(true);
    const livePrice = activeCandle?.close || asset.price;
    await onExecuteTrade({
      symbol: asset.symbol,
      side,
      orderType: `Spot (${duration})`,
      price: livePrice,
      usdtAmount: val,
    });
    setBusy(false);
  };

  return (
    <div className="terminal">
      <div className="term-top">
        <select
          className="term-pair-select"
          aria-label="Select trading pair"
          value={asset.symbol}
          onChange={(e) => onSelectSymbol(e.target.value)}
        >
          {markets.map((m) => (
            <option key={m.symbol} value={m.symbol}>
              {m.symbol} / USDT
            </option>
          ))}
        </select>

        <div className="term-price">{formatPrice(activeCandle?.close || asset.price)}</div>
        <span className={`pill ${asset.change >= 0 ? 'up' : 'down'}`}>
          {asset.change >= 0 ? `+${asset.change.toFixed(2)}%` : `${asset.change.toFixed(2)}%`}
        </span>

        <div className="term-metrics">
          <div className="term-metric">
            <span>24h High</span>
            <b>{formatPrice(high24)}</b>
          </div>
          <div className="term-metric">
            <span>24h Low</span>
            <b>{formatPrice(low24)}</b>
          </div>
          <div className="term-metric">
            <span>24h Volume</span>
            <b>{formatVolume(asset.volumeB)}</b>
          </div>
        </div>

        <div className="term-links">
          <a
            className="btn btn-sm"
            href={`https://www.binance.com/en/trade/${asset.symbol}_USDT`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Binance ↗
          </a>
          <a
            className="btn btn-sm"
            href={`https://www.tradingview.com/chart/?symbol=BINANCE:${asset.symbol}USDT`}
            target="_blank"
            rel="noopener noreferrer"
          >
            TradingView ↗
          </a>
        </div>
      </div>

      <div className="term-chart-card">
        <div className="term-toolbar">
          <div className="term-tf-group">
            {TIMEFRAMES.map((item) => (
              <button
                key={item}
                type="button"
                className={`term-tf${tf === item ? ' active' : ''}`}
                onClick={() => setTf(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <span className="live"><i />{sourceTag}</span>
        </div>

        {activeCandle && (
          <div className="term-ohlc">
            <strong>{asset.name} / TetherUS · {tf}</strong>
            <span>O <b className="up">{formatPrice(activeCandle.open)}</b></span>
            <span>H <b className="up">{formatPrice(activeCandle.high)}</b></span>
            <span>L <b className="down">{formatPrice(activeCandle.low)}</b></span>
            <span>C <b>{formatPrice(activeCandle.close)}</b></span>
            <span>Vol <b className="gold">{activeCandle.vol.toFixed(1)}</b></span>
          </div>
        )}

        <div className="term-chart-body">
          <div className="term-rail" aria-hidden="true">
            {['✛', '╱', '☰', '✎', 'T', '☺', '📏', '🔍', '🧲'].map((icon, i) => (
              <button key={i} type="button" className={i === 0 ? 'active' : ''} tabIndex={-1}>
                {icon}
              </button>
            ))}
          </div>
          <div className="term-canvas-wrap">
            <canvas
              ref={canvasRef}
              onMouseMove={(e) => {
                if (!candles.length) return;
                const r = e.currentTarget.getBoundingClientRect();
                const plotW = Math.max(1, r.width - 68);
                const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / plotW));
                setHoverIdx(Math.min(candles.length - 1, Math.floor(ratio * candles.length)));
              }}
              onMouseLeave={() => setHoverIdx(null)}
            />
          </div>
        </div>
      </div>

      <div className="term-bottom">
        <div className="dash-card" style={{ display: 'grid', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="label">Execute Spot Trade</span>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--fg-2)' }}>
              USDT: <b>${balance.toFixed(2)}</b> · {asset.symbol}: <b>{heldAsset.toFixed(4)}</b>
            </span>
          </div>

          <div className="field">
            <label htmlFor="termAmt">Enter Amount (USDT)</label>
            <div className="input">
              <input
                id="termAmt"
                type="number"
                min="1"
                step="any"
                value={usdtAmt}
                onChange={(e) => setUsdtAmt(e.target.value)}
              />
            </div>
          </div>

          <div className="term-dur-row" role="group" aria-label="Execution window">
            {['30s', '60s', '90s'].map((d) => (
              <button
                key={d}
                type="button"
                className="term-dur-btn"
                aria-pressed={duration === d}
                onClick={() => setDuration(d)}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="term-side-btns">
            <button type="button" className="btn btn-up" disabled={busy} onClick={() => handleTrade('buy')}>
              Buy {asset.symbol}
            </button>
            <button type="button" className="btn btn-down" disabled={busy} onClick={() => handleTrade('sell')}>
              Sell {asset.symbol}
            </button>
          </div>
        </div>

        <div className="dash-card" style={{ display: 'grid', gap: '0.75rem' }}>
          <span className="label">Recent SQLite Orders</span>
          {orders.length === 0 ? (
            <p className="sub">No orders placed yet. Buy or sell {asset.symbol} to record your first SQLite trade.</p>
          ) : (
            <div className="tbl-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Pair</th>
                    <th>Side</th>
                    <th className="r">Amount</th>
                    <th className="r">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map((o) => (
                    <tr key={o.id}>
                      <td>{o.pair}</td>
                      <td className={o.side === 'BUY' ? 'up' : 'down'}>{o.side}</td>
                      <td className="num" style={{ textAlign: 'right' }}>{Number(o.amount).toFixed(4)}</td>
                      <td className="num" style={{ textAlign: 'right' }}>${Number(o.total_usdt).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
