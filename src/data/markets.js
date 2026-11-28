export const INITIAL_MARKETS = [
  { symbol: 'BTC', name: 'Bitcoin', hue: 36, price: 59361.10, change: -0.21, volumeB: 718961.4, starred: true, spark: [26,26,26,26,26,26,26,26,26,26,26,26,2,2,2,2,2,2,2,2,2] },
  { symbol: 'ETH', name: 'Ethereum', hue: 225, price: 1649.47, change: -0.58, volumeB: 373875.9, starred: false, spark: [25.1,25.1,25.1,25.1,25.1,25.1,25.1,25.1,25.1,26,26,26,2,2,2,2,2,2,2,2,2] },
  { symbol: 'SOL', name: 'Solana', hue: 270, price: 70.69, change: -0.72, volumeB: 106958.8, starred: true, spark: [2,2,2,26,26,26,26,26,26,26,26,26,26,26,26,2,2,2,2,2,2] },
  { symbol: 'XRP', name: 'XRP', hue: 200, price: 0.9417, change: -0.02, volumeB: 58572.1, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'BNB', name: 'BNB', hue: 42, price: 552.20, change: 0.56, volumeB: 43948.2, starred: false, spark: [26,26,26,8,8,8,14,14,14,14,14,14,8,8,8,8,8,8,2,2,2] },
  { symbol: 'NEAR', name: 'NEAR Protocol', hue: 155, price: 2.968, change: -0.07, volumeB: 30930.4, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,2,2,2] },
  { symbol: 'TRX', name: 'TRON', hue: 350, price: 0.3003, change: -0.76, volumeB: 23192.0, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'UNI', name: 'Uniswap', hue: 265, price: 4.686, change: -0.89, volumeB: 21747.6, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,2,2,2,2,2,2,2,2,2] },
  { symbol: 'DOGE', name: 'Dogecoin', hue: 38, price: 0.0566, change: -0.94, volumeB: 16851.7, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,2,2,2,2,2,2] },
  { symbol: 'LTC', name: 'Litecoin', hue: 210, price: 44.21, change: 1.61, volumeB: 13733.9, starred: false, spark: [14,14,14,2,2,2,2,2,2,2,2,2,14,14,14,26,26,26,26,26,26] },
  { symbol: 'SUI', name: 'Sui', hue: 190, price: 0.6626, change: -0.01, volumeB: 13593.3, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,2,2,2,2,2,2] },
  { symbol: 'LINK', name: 'Chainlink', hue: 222, price: 9.158, change: -0.79, volumeB: 10179.6, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'ADA', name: 'Cardano', hue: 215, price: 0.1460, change: -1.28, volumeB: 8047.4, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'AVAX', name: 'Avalanche', hue: 355, price: 6.476, change: -1.57, volumeB: 5161.6, starred: false, spark: [2,2,2,2,2,2,2,2,2,26,26,26,26,26,26,2,2,2,2,2,2] },
  { symbol: 'INJ', name: 'Injective', hue: 235, price: 6.203, change: -1.04, volumeB: 4912.8, starred: false, spark: [26,26,26,10,10,10,10,10,10,10,10,10,2,2,2,2,2,2,2,2,2] },
  { symbol: 'XLM', name: 'Stellar', hue: 195, price: 0.1237, change: -1.75, volumeB: 4519.3, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'BCH', name: 'Bitcoin Cash', hue: 145, price: 205.80, change: 1.13, volumeB: 3992.0, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'ICP', name: 'Internet Computer', hue: 220, price: 1.941, change: -2.41, volumeB: 3716.3, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'FIL', name: 'Filecoin', hue: 185, price: 0.5041, change: -2.96, volumeB: 2986.0, starred: false, spark: [2,2,2,2,2,2,2,2,2,2,2,2,26,26,26,26,26,26,26,26,26] },
  { symbol: 'SHIB', name: 'Shiba Inu', hue: 25, price: 0.000018, change: -0.55, volumeB: 2518.1, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'ARB', name: 'Arbitrum', hue: 215, price: 0.1118, change: -1.67, volumeB: 2370.2, starred: false, spark: [2,2,2,2,2,2,2,2,2,2,2,2,26,26,26,26,26,26,26,26,26] },
  { symbol: 'APT', name: 'Aptos', hue: 180, price: 0.3750, change: -0.32, volumeB: 2250.9, starred: false, spark: [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,26,26,26] },
  { symbol: 'DOT', name: 'Polkadot', hue: 320, price: 0.6430, change: -2.43, volumeB: 1972.5, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'OP', name: 'Optimism', hue: 5, price: 0.0679, change: -2.72, volumeB: 1574.3, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'ATOM', name: 'Cosmos', hue: 300, price: 1.189, change: -1.00, volumeB: 1357.6, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'ETC', name: 'Ethereum Classic', hue: 170, price: 5.750, change: -0.86, volumeB: 641.3, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
  { symbol: 'TON', name: 'Toncoin', hue: 205, price: 1.600, change: -0.19, volumeB: 434.3, starred: false, spark: [26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26] },
];

export const RESERVE_ITEMS = [
  { sym: 'BTC', ratio: 1.09, width: 83.85, held: '61,240 BTC held' },
  { sym: 'ETH', ratio: 1.07, width: 82.31, held: '412,880 ETH held' },
  { sym: 'SOL', ratio: 1.12, width: 86.15, held: '3.1M SOL held' },
  { sym: 'USDT', ratio: 1.04, width: 80.0, held: '1.84B USDT held' },
  { sym: 'XRP', ratio: 1.06, width: 81.54, held: '690M XRP held' },
];

export const FEE_TIERS = [
  { name: 'Standard', volumeLabel: 'Under $50K', minVol: 0, maker: 0.10, taker: 0.10, sliderPct: 12 },
  { name: 'Active', volumeLabel: '$50K+', minVol: 50_000, maker: 0.06, taker: 0.08, sliderPct: 46 },
  { name: 'Pro', volumeLabel: '$1M+', minVol: 1_000_000, maker: 0.02, taker: 0.05, sliderPct: 72 },
  { name: 'Market maker', volumeLabel: '$25M+', minVol: 25_000_000, maker: 0.00, taker: 0.03, sliderPct: 96 },
];

export const SPECTRUM_BARS = [
  { h: 18, dl: 0.00 }, { h: 20, dl: 0.14 }, { h: 24, dl: 0.27 }, { h: 28, dl: 0.41 },
  { h: 33, dl: 0.55 }, { h: 38, dl: 0.69 }, { h: 42, dl: 0.82 }, { h: 44, dl: 0.96 },
  { h: 51, dl: 1.10 }, { h: 63, dl: 1.23 }, { h: 75, dl: 0.07 }, { h: 85, dl: 0.21 },
  { h: 90, dl: 0.34 }, { h: 89, dl: 0.48 }, { h: 83, dl: 0.62 }, { h: 78, dl: 0.76 },
  { h: 86, dl: 0.89 }, { h: 91, dl: 1.03 }, { h: 90, dl: 1.17 }, { h: 84, dl: 0.00 },
  { h: 74, dl: 0.14 }, { h: 62, dl: 0.28 }, { h: 49, dl: 0.41 }, { h: 45, dl: 0.55 },
  { h: 43, dl: 0.69 }, { h: 38, dl: 0.82 }, { h: 33, dl: 0.96 }, { h: 28, dl: 1.10 },
  { h: 24, dl: 1.24 }, { h: 20, dl: 0.07 }, { h: 18, dl: 0.21 }, { h: 17, dl: 0.35 },
  { h: 16, dl: 0.48 }, { h: 16, dl: 0.62 },
];

export function formatPrice(price) {
  if (price >= 1000) {
    return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (price >= 10) return price.toFixed(2);
  if (price >= 1) return price.toFixed(3);
  if (price >= 0.001) return price.toFixed(4);
  return price.toFixed(4);
}

export function formatVolume(volB) {
  return `$${volB.toFixed(1)}B`;
}

export function formatCompactUSD(val) {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${Math.round(val / 1_000)}K`;
  return `$${Math.round(val)}`;
}
