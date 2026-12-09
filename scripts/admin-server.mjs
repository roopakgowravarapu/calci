import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, exec } from 'node:child_process';

const PORT = 4173;
const MAINTENANCE_FILE = path.resolve('maintenance.json');
const PACKAGE_FILE = path.resolve('package.json');

function readMaintenance() {
  try {
    return JSON.parse(fs.readFileSync(MAINTENANCE_FILE, 'utf8'));
  } catch {
    return {
      enabled: false,
      title: 'Scheduled Maintenance',
      message: 'SumNote is currently undergoing maintenance. Please check back shortly.',
    };
  }
}

function readLocalVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_FILE, 'utf8'));
    return pkg.version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

function renderHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SumNote Admin Portal</title>
  <style>
    :root {
      --navy: #172033;
      --teal: #087F8C;
      --teal-dark: #066671;
      --warm: #FAFAF7;
      --border: #E2E8F0;
      --green: #16865C;
      --red: #D94848;
    }
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; background: var(--warm); color: #202631; padding: 24px 16px; }
    .container { max-width: 560px; margin: 0 auto; }
    .header {
      background: var(--navy); color: #fff; padding: 20px 24px; border-radius: 14px 14px 0 0;
      display: flex; align-items: center; justify-content: space-between;
    }
    .header h1 { margin: 0; font-size: 18px; font-weight: 800; }
    .header p { margin: 3px 0 0; font-size: 12px; color: #94A3B8; }
    .badge {
      padding: 5px 12px; border-radius: 6px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px;
    }
    .badge.on { background: rgba(217, 72, 72, 0.2); color: #FCA5A5; border: 1px solid rgba(217, 72, 72, 0.5); }
    .badge.off { background: rgba(22, 134, 92, 0.2); color: #6EE7B7; border: 1px solid rgba(22, 134, 92, 0.5); }
    .card {
      background: #fff; border: 1px solid var(--border); border-top: none; border-radius: 0 0 14px 14px;
      padding: 22px 24px; box-shadow: 0 8px 24px rgba(23, 32, 51, 0.06);
    }
    .row { display: flex; gap: 12px; margin-bottom: 18px; }
    .stat {
      flex: 1; background: var(--warm); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px;
    }
    .stat label { display: block; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748B; }
    .stat strong { display: block; font-size: 15px; margin-top: 4px; color: var(--navy); }
    label.field { display: block; font-size: 12px; font-weight: 700; color: var(--navy); margin-bottom: 6px; }
    input, textarea {
      width: 100%; padding: 10px 12px; border: 1px solid #CBD5E1; border-radius: 8px;
      font-size: 13px; margin-bottom: 14px; outline: none;
    }
    input:focus, textarea:focus { border-color: var(--teal); }
    .actions { display: flex; gap: 10px; margin-top: 6px; }
    button {
      flex: 1; padding: 11px 16px; border: none; border-radius: 8px; font-size: 13px; font-weight: 700;
      cursor: pointer; transition: opacity 0.15s;
    }
    button:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-on { background: var(--red); color: #fff; }
    .btn-off { background: var(--green); color: #fff; }
    .btn-save { background: var(--teal); color: #fff; }
    .status-msg {
      margin-top: 14px; padding: 10px 12px; border-radius: 8px; font-size: 12px; display: none;
    }
    .status-msg.ok { display: block; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }
    .status-msg.err { display: block; background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>SumNote Admin Portal</h1>
        <p>Remote Maintenance &amp; App Status Control</p>
      </div>
      <span id="stateBadge" class="badge off">LOADING...</span>
    </div>
    <div class="card">
      <div class="row">
        <div class="stat">
          <label>Local App Version</label>
          <strong id="localVer">-</strong>
        </div>
        <div class="stat">
          <label>Live Published Version</label>
          <strong id="remoteVer">Checking...</strong>
        </div>
      </div>

      <label class="field" for="title">Maintenance Title</label>
      <input id="title" type="text" placeholder="Scheduled Maintenance" />

      <label class="field" for="message">Maintenance Message</label>
      <textarea id="message" rows="3" placeholder="SumNote is currently undergoing maintenance..."></textarea>

      <div class="actions">
        <button id="btnOn" class="btn-on" onclick="setMaintenance(true)">Turn Maintenance ON</button>
        <button id="btnOff" class="btn-off" onclick="setMaintenance(false)">Turn Maintenance OFF</button>
      </div>

      <div id="statusMsg" class="status-msg"></div>
    </div>
  </div>

  <script>
    async function loadStatus() {
      try {
        const res = await fetch('/api/status');
        const data = await res.json();
        document.getElementById('localVer').textContent = 'v' + data.localVersion;
        document.getElementById('remoteVer').textContent = data.remoteVersion ? 'v' + data.remoteVersion : 'Unavailable';
        document.getElementById('title').value = data.maintenance.title || '';
        document.getElementById('message').value = data.maintenance.message || '';
        updateBadge(Boolean(data.maintenance.enabled));
      } catch (e) {
        showMsg('Failed to load status: ' + e.message, false);
      }
    }

    function updateBadge(enabled) {
      const badge = document.getElementById('stateBadge');
      badge.textContent = enabled ? 'MAINTENANCE ON' : 'APP ONLINE';
      badge.className = 'badge ' + (enabled ? 'on' : 'off');
    }

    function showMsg(text, ok) {
      const el = document.getElementById('statusMsg');
      el.textContent = text;
      el.className = 'status-msg ' + (ok ? 'ok' : 'err');
    }

    async function setMaintenance(enabled) {
      const btnOn = document.getElementById('btnOn');
      const btnOff = document.getElementById('btnOff');
      btnOn.disabled = true;
      btnOff.disabled = true;
      showMsg('Saving and pushing to live config...', true);

      try {
        const res = await fetch('/api/maintenance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            enabled,
            title: document.getElementById('title').value.trim() || 'Scheduled Maintenance',
            message: document.getElementById('message').value.trim() || 'SumNote is currently undergoing maintenance. Please check back shortly.',
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed');
        updateBadge(enabled);
        showMsg(
          enabled
            ? 'Maintenance Mode is now ON and live! Phones will show the maintenance screen immediately on next check.'
            : 'Maintenance Mode is now OFF and live! Phones can use SumNote normally.',
          true
        );
      } catch (e) {
        showMsg('Error: ' + e.message, false);
      } finally {
        btnOn.disabled = false;
        btnOff.disabled = false;
      }
    }

    loadStatus();
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderHtml());
    return;
  }

  if (req.method === 'GET' && req.url === '/api/status') {
    const maintenance = readMaintenance();
    const localVersion = readLocalVersion();
    let remoteVersion = null;
    try {
      const r = await fetch(
        `https://api.github.com/repos/roopakgowravarapu/calci/releases/latest?t=${Date.now()}`,
        { headers: { Accept: 'application/vnd.github.v3+json', 'User-Agent': 'SumNote-Admin' } }
      );
      if (r.ok) {
        const j = await r.json();
        remoteVersion = (j.tag_name || '').replace(/^v/i, '');
      }
    } catch {
      remoteVersion = null;
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ maintenance, localVersion, remoteVersion }));
    return;
  }

  if (req.method === 'POST' && req.url === '/api/maintenance') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const nextState = {
          enabled: Boolean(payload.enabled),
          title: String(payload.title || 'Scheduled Maintenance').trim(),
          message: String(
            payload.message || 'SumNote is currently undergoing maintenance. Please check back shortly.'
          ).trim(),
        };

        fs.writeFileSync(MAINTENANCE_FILE, JSON.stringify(nextState, null, 2) + '\n', 'utf8');
        execSync('git add maintenance.json', { stdio: 'pipe' });
        execSync(
          `git commit -m "chore: maintenance mode ${nextState.enabled ? 'ON' : 'OFF'}"`,
          { stdio: 'pipe' }
        );
        execSync('git push origin main', { stdio: 'pipe' });

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, maintenance: nextState }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log(`SumNote Admin Portal running at ${url}`);
  try {
    if (process.platform === 'win32') {
      exec(`start "" "${url}"`);
    }
  } catch {
    // ignore auto-open errors
  }
});
