import initSqlJs from 'sql.js';

const STORAGE_KEY = 'fc_sqlite_db_v2';
const SESSION_KEY = 'fc_session_email';

let dbPromise = null;

function uint8ToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function hashPassword(password) {
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fc_salt:${password}`));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `plain:${password}`;
}

export function saveDatabase(db) {
  try {
    localStorage.setItem(STORAGE_KEY, uint8ToBase64(db.export()));
  } catch {
    // Ignore storage quota errors
  }
}

export async function getDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = (async () => {
    const SQL = await initSqlJs({
      locateFile: (file) => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${file}`,
    });

    const saved = localStorage.getItem(STORAGE_KEY);
    const db = saved ? new SQL.Database(base64ToUint8(saved)) : new SQL.Database();

    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS balances (
        user_email TEXT NOT NULL,
        asset TEXT NOT NULL,
        amount REAL NOT NULL DEFAULT 0,
        PRIMARY KEY (user_email, asset)
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_email TEXT NOT NULL,
        type TEXT NOT NULL,
        detail TEXT NOT NULL,
        amount TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_email TEXT NOT NULL,
        pair TEXT NOT NULL,
        side TEXT NOT NULL,
        order_type TEXT NOT NULL,
        price REAL NOT NULL,
        amount REAL NOT NULL,
        total_usdt REAL NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);

    const existingAdmin = db.exec("SELECT id FROM users WHERE email = 'admin@futurecapital-trade.com'");
    if (!existingAdmin.length || !existingAdmin[0].values.length) {
      const adminHash = await hashPassword('admin123');
      db.run(
        'INSERT OR IGNORE INTO users (email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
        ['admin@futurecapital-trade.com', 'Money', adminHash, 'admin', new Date().toISOString()]
      );
      db.run(
        'INSERT OR IGNORE INTO balances (user_email, asset, amount) VALUES (?, ?, ?)',
        ['admin@futurecapital-trade.com', 'USDT', 10000]
      );
      db.run(
        'INSERT INTO transactions (user_email, type, detail, amount, created_at) VALUES (?, ?, ?, ?, ?)',
        ['admin@futurecapital-trade.com', 'Account', 'Admin spot account initialized', '+$10,000.00', 'Just now']
      );
      saveDatabase(db);
    }

    return db;
  })();

  return dbPromise;
}

export async function restoreSession() {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  const db = await getDatabase();
  const stmt = db.prepare('SELECT email, name, role FROM users WHERE email = ?');
  stmt.bind([email]);
  let user = null;
  if (stmt.step()) {
    user = stmt.getAsObject();
  }
  stmt.free();
  return user;
}

export function setSessionEmail(email) {
  if (email) localStorage.setItem(SESSION_KEY, email);
  else localStorage.removeItem(SESSION_KEY);
}

export async function authenticateUser(email, password) {
  const db = await getDatabase();
  const stmt = db.prepare('SELECT email, name, password_hash, role FROM users WHERE email = ?');
  stmt.bind([email]);
  if (!stmt.step()) {
    stmt.free();
    return { error: 'No account found for this email.' };
  }
  const row = stmt.getAsObject();
  stmt.free();
  const inputHash = await hashPassword(password);
  if (row.password_hash !== inputHash) {
    return { error: 'Incorrect password.' };
  }
  setSessionEmail(row.email);
  return { user: { email: row.email, name: row.name, role: row.role } };
}

export async function registerUser(email, password, name) {
  const db = await getDatabase();
  const displayName = name || email.split('@')[0];
  const existing = db.prepare('SELECT id FROM users WHERE email = ?');
  existing.bind([email]);
  const exists = existing.step();
  existing.free();
  if (exists) {
    return { error: 'An account with this email already exists.' };
  }

  const pwHash = await hashPassword(password);
  db.run(
    'INSERT INTO users (email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
    [email, displayName, pwHash, 'user', new Date().toISOString()]
  );
  db.run('INSERT OR IGNORE INTO balances (user_email, asset, amount) VALUES (?, ?, ?)', [email, 'USDT', 1000]);
  db.run(
    'INSERT INTO transactions (user_email, type, detail, amount, created_at) VALUES (?, ?, ?, ?, ?)',
    [email, 'Welcome Bonus', 'Starter spot balance', '+$1,000.00', 'Just now']
  );
  saveDatabase(db);
  setSessionEmail(email);
  return { user: { email, name: displayName, role: 'user' } };
}

export async function getUserPortfolio(email) {
  const db = await getDatabase();
  const balStmt = db.prepare('SELECT asset, amount FROM balances WHERE user_email = ?');
  balStmt.bind([email]);
  let balance = 0;
  const holdings = [];
  while (balStmt.step()) {
    const row = balStmt.getAsObject();
    if (row.asset === 'USDT') balance = Number(row.amount) || 0;
    else if (Number(row.amount) > 0) holdings.push({ asset: row.asset, amount: Number(row.amount) });
  }
  balStmt.free();

  const txStmt = db.prepare('SELECT id, type, detail, amount, created_at AS time FROM transactions WHERE user_email = ? ORDER BY id DESC LIMIT 50');
  txStmt.bind([email]);
  const history = [];
  while (txStmt.step()) history.push(txStmt.getAsObject());
  txStmt.free();

  const ordStmt = db.prepare('SELECT id, pair, side, order_type, price, amount, total_usdt, status, created_at FROM orders WHERE user_email = ? ORDER BY id DESC LIMIT 20');
  ordStmt.bind([email]);
  const orders = [];
  while (ordStmt.step()) orders.push(ordStmt.getAsObject());
  ordStmt.free();

  return { balance, holdings, history, orders };
}

export async function recordBalanceChange(email, delta, type, detail, amountLabel) {
  const db = await getDatabase();
  db.run('INSERT OR IGNORE INTO balances (user_email, asset, amount) VALUES (?, ?, ?)', [email, 'USDT', 0]);
  db.run("UPDATE balances SET amount = MAX(0, amount + ?) WHERE user_email = ? AND asset = 'USDT'", [delta, email]);
  db.run(
    'INSERT INTO transactions (user_email, type, detail, amount, created_at) VALUES (?, ?, ?, ?, ?)',
    [email, type, detail, amountLabel, new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })]
  );
  saveDatabase(db);
  return getUserPortfolio(email);
}

export async function placeTradeOrder(email, { symbol, side, orderType, price, usdtAmount }) {
  const db = await getDatabase();
  const portfolio = await getUserPortfolio(email);
  const assetAmt = usdtAmount / price;
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (side === 'buy') {
    if (usdtAmount > portfolio.balance) {
      return { error: `Insufficient USDT balance ($${portfolio.balance.toFixed(2)} available).` };
    }
    db.run("UPDATE balances SET amount = amount - ? WHERE user_email = ? AND asset = 'USDT'", [usdtAmount, email]);
    db.run('INSERT OR IGNORE INTO balances (user_email, asset, amount) VALUES (?, ?, ?)', [email, symbol, 0]);
    db.run('UPDATE balances SET amount = amount + ? WHERE user_email = ? AND asset = ?', [assetAmt, email, symbol]);
  } else {
    const held = portfolio.holdings.find((h) => h.asset === symbol)?.amount || 0;
    if (assetAmt > held) {
      return { error: `Insufficient ${symbol} balance (${held.toFixed(4)} ${symbol} held).` };
    }
    db.run('UPDATE balances SET amount = amount - ? WHERE user_email = ? AND asset = ?', [assetAmt, email, symbol]);
    db.run('INSERT OR IGNORE INTO balances (user_email, asset, amount) VALUES (?, ?, ?)', [email, 'USDT', 0]);
    db.run("UPDATE balances SET amount = amount + ? WHERE user_email = ? AND asset = 'USDT'", [usdtAmount, email]);
  }

  db.run(
    'INSERT INTO orders (user_email, pair, side, order_type, price, amount, total_usdt, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [email, `${symbol}/USDT`, side.toUpperCase(), orderType, price, assetAmt, usdtAmount, 'Filled', now]
  );
  db.run(
    'INSERT INTO transactions (user_email, type, detail, amount, created_at) VALUES (?, ?, ?, ?, ?)',
    [
      email,
      `Trade (${side.toUpperCase()})`,
      `${assetAmt.toFixed(4)} ${symbol} @ ${price.toFixed(2)}`,
      side === 'buy' ? `-$${usdtAmount.toFixed(2)}` : `+$${usdtAmount.toFixed(2)}`,
      now,
    ]
  );
  saveDatabase(db);
  return { portfolio: await getUserPortfolio(email) };
}
