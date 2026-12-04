import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const WRANGLER_BIN = path.join(ROOT_DIR, 'node_modules', '.bin', 'wrangler');

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close(() => reject(new Error('Could not allocate ephemeral port')));
        return;
      }
      server.close(() => resolve(addr.port));
    });
  });
}

function runWrangler(args) {
  return execFileSync(WRANGLER_BIN, args, {
    cwd: ROOT_DIR,
    env: { ...process.env, CI: '1' },
    encoding: 'utf-8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function startWorkerRuntime(port, persistDir) {
  const child = spawn(
    WRANGLER_BIN,
    ['dev', '--port', String(port), '--ip', '127.0.0.1', '--persist-to', persistDir],
    {
      cwd: ROOT_DIR,
      env: { ...process.env, CI: '1' },
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );

  let logs = '';
  child.stdout?.on('data', (chunk) => {
    logs += chunk.toString();
  });
  child.stderr?.on('data', (chunk) => {
    logs += chunk.toString();
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 60; i += 1) {
    await new Promise((r) => setTimeout(r, 350));
    if (child.exitCode !== null) {
      throw new Error(`wrangler dev exited early (${child.exitCode}):\n${logs}`);
    }
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) {
        return { baseUrl, child, getLogs: () => logs };
      }
    } catch {
      // Wait for workerd to listen
    }
  }

  stopWorkerRuntime(child);
  throw new Error(`wrangler dev did not become ready in time:\n${logs}`);
}

function stopWorkerRuntime(child) {
  if (!child || !child.pid) return;
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    try {
      child.kill('SIGKILL');
    } catch {
      // Process already exited
    }
  }
}

async function apiJson(baseUrl, pathname, options = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, options);
  const contentType = res.headers.get('content-type') ?? '';
  const body = await res.json();
  return { status: res.status, headers: res.headers, contentType, body };
}

test('Teyra Cloudflare Worker + D1 integration suite', async (t) => {
  const persistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'teyra-d1-test-'));
  let port = await findFreePort();
  let worker = null;

  before(async () => {
    // Ensure Vite dist assets exist for static asset binding check
    if (!fs.existsSync(path.join(ROOT_DIR, 'dist', 'index.html'))) {
      execFileSync('npm', ['run', 'build'], { cwd: ROOT_DIR, stdio: 'pipe' });
    }
    runWrangler(['d1', 'migrations', 'apply', 'teyra-atm-db', '--local', '--persist-to', persistDir]);
    worker = await startWorkerRuntime(port, persistDir);
  });

  after(() => {
    if (worker?.child) {
      stopWorkerRuntime(worker.child);
    }
    fs.rmSync(persistDir, { recursive: true, force: true });
  });

  await t.test('serves the app shell, real 404s for unknown paths, and /api/health + /api/* 404', async () => {
    const home = await fetch(`${worker.baseUrl}/`);
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type') ?? '', /text\/html/i);

    // The app has no URL routes (navigation is component state), so an unknown path must
    // return a real 404 page instead of the app shell with 200.
    const unknownPage = await fetch(`${worker.baseUrl}/overview`);
    assert.equal(unknownPage.status, 404);
    assert.match(unknownPage.headers.get('content-type') ?? '', /text\/html/i);

    const missingAsset = await fetch(`${worker.baseUrl}/assets/does-not-exist.js`);
    assert.equal(missingAsset.status, 404);

    const health = await apiJson(worker.baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.match(health.contentType, /application\/json/i);
    assert.equal(health.headers.get('cache-control'), 'no-store, max-age=0');
    assert.deepEqual(health.body, {
      status: 'ok',
      ready: true,
      runtime: 'cloudflare-workers',
    });

    const missing = await apiJson(worker.baseUrl, '/api/nonexistent-route');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.errorCode, 'NOT_FOUND');

    const badJsonRes = await fetch(`${worker.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"accountId":"1001", bad-json}',
    });
    assert.equal(badJsonRes.status, 400);
    const badJson = await badJsonRes.json();
    assert.equal(badJson.errorCode, 'INVALID_INPUT');
  });

  await t.test('lists preserved demo cards 1001 and 1002 without sensitive data', async () => {
    const res = await apiJson(worker.baseUrl, '/api/auth/accounts');
    assert.equal(res.status, 200);
    assert.equal(res.body.accounts.length, 2);

    const [acc1, acc2] = res.body.accounts;
    assert.equal(acc1.accountId, '1001');
    assert.equal(acc1.holderNameEn, 'Yassin El-Masry');
    assert.equal(acc1.isLocked, false);
    assert.equal('pinHash' in acc1, false);
    assert.equal('balance' in acc1, false);

    assert.equal(acc2.accountId, '1002');
    assert.equal(acc2.holderNameEn, 'Nadia Mansour');
    assert.equal(acc2.isLocked, false);
    assert.equal('pinHash' in acc2, false);
    assert.equal('balance' in acc2, false);
  });

  await t.test('validates PIN format and rejects incorrect / cross-account PINs', async () => {
    for (const badPin of ['', '12', 'abcd', '12345']) {
      const fmt = await apiJson(worker.baseUrl, '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: '1001', pin: badPin }),
      });
      assert.equal(fmt.status, 400);
      assert.equal(fmt.body.errorCode, 'INVALID_PIN_FORMAT');
    }

    // Confirm format errors did not consume attempts
    const accountsAfterFmt = await apiJson(worker.baseUrl, '/api/auth/accounts');
    assert.equal(accountsAfterFmt.body.accounts[0].failedAttempts, 0);

    // Cross-account wrong PINs
    const wrong1001 = await apiJson(worker.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1001', pin: '5678' }),
    });
    assert.equal(wrong1001.status, 401);
    assert.equal(wrong1001.body.errorCode, 'INVALID_PIN');
    assert.equal(wrong1001.body.attemptsRemaining, 2);

    const wrong1002 = await apiJson(worker.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1002', pin: '1234' }),
    });
    assert.equal(wrong1002.status, 401);
    assert.equal(wrong1002.body.errorCode, 'INVALID_PIN');
    assert.equal(wrong1002.body.attemptsRemaining, 2);
  });

  await t.test('blocks all protected endpoints without a valid bearer token', async () => {
    const protectedCalls = [
      ['GET', '/api/account/overview'],
      ['GET', '/api/account/summary'],
      ['POST', '/api/account/change-pin', { currentPin: '1234', newPin: '4321', confirmPin: '4321' }],
      ['POST', '/api/transactions/deposit', { amount: 100 }],
      ['POST', '/api/transactions/withdraw', { amount: 100, isQuickCash: false }],
      ['GET', '/api/transactions'],
      ['GET', '/api/transactions/tx-seed-101'],
      ['GET', '/api/currency/rates'],
      ['POST', '/api/currency/convert', { amount: 100, from: 'USD', to: 'EGP' }],
      ['POST', '/api/auth/logout'],
    ];

    for (const [method, pathname, payload] of protectedCalls) {
      const res = await apiJson(worker.baseUrl, pathname, {
        method,
        headers: payload ? { 'Content-Type': 'application/json' } : undefined,
        body: payload ? JSON.stringify(payload) : undefined,
      });
      assert.equal(res.status, 401, `${method} ${pathname} must require authentication`);
      assert.equal(res.body.errorCode, 'UNAUTHORIZED');
    }
  });

  await t.test('authenticates both 1001 and 1002 with preserved balances and enforces isolation', async () => {
    const login1001 = await apiJson(worker.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1001', pin: '1234' }),
    });
    assert.equal(login1001.status, 200);
    assert.equal(typeof login1001.body.token, 'string');
    assert.equal(login1001.body.account.accountId, '1001');
    assert.equal(login1001.body.account.balance, 85000);
    assert.equal(login1001.body.account.totalTransactions, 5);

    const login1002 = await apiJson(worker.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1002', pin: '5678' }),
    });
    assert.equal(login1002.status, 200);
    assert.equal(typeof login1002.body.token, 'string');
    assert.notEqual(login1002.body.token, login1001.body.token);
    assert.equal(login1002.body.account.accountId, '1002');
    assert.equal(login1002.body.account.balance, 142500);
    assert.equal(login1002.body.account.totalTransactions, 1);

    const token1001 = login1001.body.token;
    const token1002 = login1002.body.token;

    // Overview & Summary for both accounts
    const ov1 = await apiJson(worker.baseUrl, '/api/account/overview', {
      headers: { Authorization: `Bearer ${token1001}` },
    });
    assert.equal(ov1.status, 200);
    assert.equal(ov1.body.account.balance, 85000);

    const sum2 = await apiJson(worker.baseUrl, '/api/account/summary', {
      headers: { Authorization: `Bearer ${token1002}` },
    });
    assert.equal(sum2.status, 200);
    assert.equal(sum2.body.summary.balance, 142500);
    assert.equal(sum2.body.summary.transactionCount, 1);
    assert.equal(sum2.body.summary.dailySeries.length, 7);

    // Cross-account receipt isolation
    const forbiddenReceipt = await apiJson(worker.baseUrl, '/api/transactions/tx-seed-101', {
      headers: { Authorization: `Bearer ${token1002}` },
    });
    assert.equal(forbiddenReceipt.status, 404);
    assert.equal(forbiddenReceipt.body.errorCode, 'RECEIPT_NOT_FOUND');

    const ownReceipt = await apiJson(worker.baseUrl, '/api/transactions/tx-seed-101', {
      headers: { Authorization: `Bearer ${token1001}` },
    });
    assert.equal(ownReceipt.status, 200);
    assert.equal(ownReceipt.body.receipt.referenceCode, 'TYR-1041-A82C');

    // Currency endpoints
    const rates = await apiJson(worker.baseUrl, '/api/currency/rates', {
      headers: { Authorization: `Bearer ${token1001}` },
    });
    assert.equal(rates.status, 200);
    assert.equal(rates.body.rates.length, 7);

    const conv = await apiJson(worker.baseUrl, '/api/currency/convert', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1001}`,
      },
      body: JSON.stringify({ amount: 100, from: 'USD', to: 'EGP' }),
    });
    assert.equal(conv.status, 200);
    assert.equal(conv.body.conversion.convertedAmount, 4950);

    // Deposit + Withdraw + D1 persistence across Worker restart
    const dep = await apiJson(worker.baseUrl, '/api/transactions/deposit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1001}`,
      },
      body: JSON.stringify({ amount: 1500 }),
    });
    assert.equal(dep.status, 201);
    assert.equal(dep.body.account.balance, 86500);

    const overBalance = await apiJson(worker.baseUrl, '/api/transactions/withdraw', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1001}`,
      },
      body: JSON.stringify({ amount: 999999, isQuickCash: false }),
    });
    assert.equal(overBalance.status, 400);
    assert.equal(overBalance.body.errorCode, 'INSUFFICIENT_FUNDS');

    const wd = await apiJson(worker.baseUrl, '/api/transactions/withdraw', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1001}`,
      },
      body: JSON.stringify({ amount: 500, isQuickCash: true }),
    });
    assert.equal(wd.status, 201);
    assert.equal(wd.body.account.balance, 86000);
    assert.equal(wd.body.receipt.type, 'quick_cash');

    // Restart Worker runtime cleanly against same D1 storage
    stopWorkerRuntime(worker.child);
    port = await findFreePort();
    worker = await startWorkerRuntime(port, persistDir);

    // Re-applying migration must be non-destructive (never reset balances or duplicate rows)
    runWrangler(['d1', 'migrations', 'apply', 'teyra-atm-db', '--local', '--persist-to', persistDir]);

    const ovAfterRestart = await apiJson(worker.baseUrl, '/api/account/overview', {
      headers: { Authorization: `Bearer ${token1001}` },
    });
    assert.equal(ovAfterRestart.status, 200);
    assert.equal(ovAfterRestart.body.account.balance, 86000);
    assert.equal(ovAfterRestart.body.account.totalTransactions, 7);

    // Transaction filter & search
    const quickCashTxs = await apiJson(worker.baseUrl, '/api/transactions?type=quick_cash', {
      headers: { Authorization: `Bearer ${token1001}` },
    });
    assert.equal(quickCashTxs.status, 200);
    assert.equal(quickCashTxs.body.transactions.length >= 3, true);

    // Change PIN on 1002 and restore
    const badCurrentPin = await apiJson(worker.baseUrl, '/api/account/change-pin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1002}`,
      },
      body: JSON.stringify({ currentPin: '0000', newPin: '4321', confirmPin: '4321' }),
    });
    assert.equal(badCurrentPin.status, 401);
    assert.equal(badCurrentPin.body.errorCode, 'INVALID_CURRENT_PIN');

    const changed = await apiJson(worker.baseUrl, '/api/account/change-pin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1002}`,
      },
      body: JSON.stringify({ currentPin: '5678', newPin: '4321', confirmPin: '4321' }),
    });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.success, true);

    const loginNewPin = await apiJson(worker.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1002', pin: '4321' }),
    });
    assert.equal(loginNewPin.status, 200);

    // Logout revokes token immediately
    const logoutRes = await apiJson(worker.baseUrl, '/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token1001}` },
    });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.body.success, true);

    const afterLogout = await apiJson(worker.baseUrl, '/api/account/overview', {
      headers: { Authorization: `Bearer ${token1001}` },
    });
    assert.equal(afterLogout.status, 401);
    assert.equal(afterLogout.body.errorCode, 'UNAUTHORIZED');
  });

  await t.test('enforces 3-strike lockout, demo unlock, and 4-hour session expiration', async () => {
    const active1001 = await apiJson(worker.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1001', pin: '1234' }),
    });
    assert.equal(active1001.status, 200);
    const activeToken = active1001.body.token;

    // 3 wrong PINs trigger lock
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const fail = await apiJson(worker.baseUrl, '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: '1001', pin: '9999' }),
      });
      assert.equal(fail.status, 401);
      assert.equal(fail.body.errorCode, 'INVALID_PIN');
      assert.equal(fail.body.attemptsRemaining, 3 - attempt);
    }

    const thirdFail = await apiJson(worker.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1001', pin: '9999' }),
    });
    assert.equal(thirdFail.status, 423);
    assert.equal(thirdFail.body.errorCode, 'ACCOUNT_LOCKED');

    // Active session for locked account is invalidated
    const lockedSessionCheck = await apiJson(worker.baseUrl, '/api/account/overview', {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    assert.equal(lockedSessionCheck.status, 401);

    // Unlock demo card 1001 and verify login succeeds again
    const unlock = await apiJson(worker.baseUrl, '/api/auth/unlock-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1001' }),
    });
    assert.equal(unlock.status, 200);
    assert.equal(unlock.body.account.isLocked, false);
    assert.equal(unlock.body.account.failedAttempts, 0);

    const unlockedLogin = await apiJson(worker.baseUrl, '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '1001', pin: '1234' }),
    });
    assert.equal(unlockedLogin.status, 200);

    // Force D1 session expiry and verify 401 SESSION_EXPIRED
    runWrangler([
      'd1',
      'execute',
      'teyra-atm-db',
      '--local',
      '--persist-to',
      persistDir,
      '--command',
      'UPDATE sessions SET expires_at = 1;',
    ]);

    const expired = await apiJson(worker.baseUrl, '/api/account/overview', {
      headers: { Authorization: `Bearer ${unlockedLogin.body.token}` },
    });
    assert.equal(expired.status, 401);
    assert.equal(expired.body.errorCode, 'SESSION_EXPIRED');
  });
});
