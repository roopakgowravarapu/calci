import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, exec } from 'node:child_process';

const PORT = 4173;
const MAINTENANCE_FILE = path.resolve('maintenance.json');
const PACKAGE_FILE = path.resolve('package.json');

function readMaintenance() {
  try {
    const data = JSON.parse(fs.readFileSync(MAINTENANCE_FILE, 'utf8'));
    return {
      enabled: Boolean(data.enabled),
      title: data.title || 'Scheduled Maintenance',
      message:
        data.message || 'SumNote is currently undergoing maintenance. Please check back shortly.',
      returnAt:
        typeof data.returnAt === 'number' && Number.isFinite(data.returnAt) ? data.returnAt : null,
    };
  } catch {
    return {
      enabled: false,
      title: 'Scheduled Maintenance',
      message: 'SumNote is currently undergoing maintenance. Please check back shortly.',
      returnAt: null,
    };
  }
}

function writeAndPushMaintenance(nextState, commitMsg) {
  fs.writeFileSync(MAINTENANCE_FILE, JSON.stringify(nextState, null, 2) + '\n', 'utf8');
  execSync('git add maintenance.json', { stdio: 'pipe' });
  execSync(`git commit -m "${commitMsg}"`, { stdio: 'pipe' });
  execSync('git push origin main', { stdio: 'pipe' });
}

function readLocalVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_FILE, 'utf8'));
    return pkg.version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

// Auto-disable maintenance in git as soon as returnAt expires
let autoExpireInFlight = false;
setInterval(() => {
  if (autoExpireInFlight) return;
  const current = readMaintenance();
  if (current.enabled && current.returnAt !== null && Date.now() >= current.returnAt) {
    autoExpireInFlight = true;
    try {
      const nextState = {
        ...current,
        enabled: false,
        returnAt: null,
      };
      writeAndPushMaintenance(nextState, 'chore: maintenance timer expired, app back online');
      console.log('Maintenance timer expired: automatically turned OFF and pushed.');
    } catch (err) {
      console.error('Auto-expire push failed:', err.message);
    } finally {
      autoExpireInFlight = false;
    }
  }
}, 5000);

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
    .field-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
    label.field { display: block; font-size: 12px; font-weight: 700; color: var(--navy); margin-bottom: 6px; }
    input, textarea {
      width: 100%; padding: 10px 12px; border: 1px solid #CBD5E1; border-radius: 8px;
      font-size: 13px; margin-bottom: 14px; outline: none; background: #fff; color: #202631;
    }
    input:focus, textarea:focus { border-color: var(--teal); }
    input:disabled, textarea:disabled { background: #F1F5F9; color: #64748B; cursor: not-allowed; }
    .presets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
    .preset-btn {
      padding: 6px 10px; border-radius: 6px; border: 1px solid #CBD5E1; background: #F8FAFC;
      font-size: 11px; font-weight: 700; color: var(--navy); cursor: pointer; flex: 0 0 auto;
    }
    .preset-btn.active { background: var(--teal); color: #fff; border-color: var(--teal); }
    .preset-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .timer-box {
      background: #FEF2F2; border: 1px solid #FECACA; border-radius: 10px;
      padding: 12px 14px; margin-bottom: 16px; display: none; text-align: center;
    }
    .timer-box.visible { display: block; }
    .timer-box span { display: block; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #991B1B; }
    .timer-box strong { display: block; font-size: 22px; font-family: monospace; color: #7F1D1D; margin-top: 2px; }
    .timer-box small { display: block; font-size: 11px; color: #991B1B; margin-top: 2px; }
    .actions { display: flex; gap: 10px; margin-top: 6px; }
    button.main-btn {
      flex: 1; padding: 12px 16px; border: none; border-radius: 8px; font-size: 13px; font-weight: 700;
      cursor: pointer; transition: opacity 0.15s;
    }
    button.main-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-on { background: var(--red); color: #fff; }
    .btn-off { background: var(--green); color: #fff; }
    .btn-edit { background: var(--navy); color: #fff; flex: 0 0 110px !important; }
    .btn-save { background: var(--teal); color: #fff; }
    .btn-cancel { background: #E2E8F0; color: #334155; flex: 0 0 100px !important; }
    .status-msg {
      margin-top: 14px; padding: 10px 12px; border-radius: 8px; font-size: 12px; display: none;
    }
    .status-msg.ok { display: block; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }
    .status-msg.err { display: block; background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>SumNote Admin Portal</h1>
        <p>Live Synchronized Maintenance Control</p>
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

      <div id="liveTimerBox" class="timer-box">
        <span>Synchronized Return Countdown</span>
        <strong id="liveCountdown">--:--</strong>
        <small id="liveReturnTime"></small>
      </div>

      <label class="field" for="title">Maintenance Title</label>
      <input id="title" type="text" placeholder="Scheduled Maintenance" />

      <label class="field" for="message">Maintenance Message</label>
      <textarea id="message" rows="3" placeholder="SumNote is currently undergoing maintenance..."></textarea>

      <label class="field">Return Time (Optional Auto-Reopen Timer)</label>
      <div class="presets">
        <button type="button" class="preset-btn active" data-mins="0" onclick="selectPreset(0)">No Timer</button>
        <button type="button" class="preset-btn" data-mins="5" onclick="selectPreset(5)">+5 min</button>
        <button type="button" class="preset-btn" data-mins="15" onclick="selectPreset(15)">+15 min</button>
        <button type="button" class="preset-btn" data-mins="30" onclick="selectPreset(30)">+30 min</button>
        <button type="button" class="preset-btn" data-mins="60" onclick="selectPreset(60)">+1 hr</button>
      </div>
      <input id="returnAtInput" type="datetime-local" onchange="onCustomDateChange()" />

      <div class="actions">
        <button id="btnOn" class="main-btn btn-on hidden" onclick="setMaintenance(true)">Turn Maintenance ON</button>
        <button id="btnOff" class="main-btn btn-off hidden" onclick="setMaintenance(false)">Turn Maintenance OFF</button>
        <button id="btnEdit" class="main-btn btn-edit hidden" onclick="enterEditMode()">Edit</button>
        <button id="btnSave" class="main-btn btn-save hidden" onclick="saveEdits()">Save Changes</button>
        <button id="btnCancel" class="main-btn btn-cancel hidden" onclick="cancelEditMode()">Cancel</button>
      </div>

      <div id="statusMsg" class="status-msg"></div>
    </div>
  </div>

  <script>
    let currentState = { enabled: false, title: '', message: '', returnAt: null };
    let isEditing = false;
    let selectedReturnAt = null;
    let countdownTimer = null;

    function toLocalInputValue(ts) {
      if (!ts) return '';
      const d = new Date(ts);
      const pad = (n) => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function formatCountdown(ms) {
      const totalSec = Math.max(0, Math.ceil(ms / 1000));
      const hrs = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      const pad = (n) => String(n).padStart(2, '0');
      return hrs > 0 ? pad(hrs) + ':' + pad(mins) + ':' + pad(secs) : pad(mins) + ':' + pad(secs);
    }

    function selectPreset(mins) {
      document.querySelectorAll('.preset-btn').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.mins) === mins);
      });
      if (mins === 0) {
        selectedReturnAt = null;
        document.getElementById('returnAtInput').value = '';
      } else {
        selectedReturnAt = Date.now() + mins * 60 * 1000;
        document.getElementById('returnAtInput').value = toLocalInputValue(selectedReturnAt);
      }
    }

    function onCustomDateChange() {
      document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
      const val = document.getElementById('returnAtInput').value;
      selectedReturnAt = val ? new Date(val).getTime() : null;
    }

    function renderUI() {
      const enabled = Boolean(currentState.enabled);
      const locked = enabled && !isEditing;

      document.getElementById('title').disabled = locked;
      document.getElementById('message').disabled = locked;
      document.getElementById('returnAtInput').disabled = locked;
      document.querySelectorAll('.preset-btn').forEach((b) => (b.disabled = locked));

      const badge = document.getElementById('stateBadge');
      badge.textContent = enabled ? 'MAINTENANCE ON' : 'APP ONLINE';
      badge.className = 'badge ' + (enabled ? 'on' : 'off');

      // Show only ON when OFF, only OFF (+ Edit) when ON
      document.getElementById('btnOn').classList.toggle('hidden', enabled);
      document.getElementById('btnOff').classList.toggle('hidden', !enabled || isEditing);
      document.getElementById('btnEdit').classList.toggle('hidden', !enabled || isEditing);
      document.getElementById('btnSave').classList.toggle('hidden', !enabled || !isEditing);
      document.getElementById('btnCancel').classList.toggle('hidden', !enabled || !isEditing);

      updateLiveTimer();
    }

    function updateLiveTimer() {
      if (countdownTimer) clearInterval(countdownTimer);
      const box = document.getElementById('liveTimerBox');
      if (!currentState.enabled || !currentState.returnAt) {
        box.classList.remove('visible');
        return;
      }

      box.classList.add('visible');
      document.getElementById('liveReturnTime').textContent =
        'Expected back at ' + new Date(currentState.returnAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const tick = () => {
        const diff = currentState.returnAt - Date.now();
        if (diff <= 0) {
          document.getElementById('liveCountdown').textContent = '00:00';
          clearInterval(countdownTimer);
          setTimeout(loadStatus, 1500);
        } else {
          document.getElementById('liveCountdown').textContent = formatCountdown(diff);
        }
      };
      tick();
      countdownTimer = setInterval(tick, 1000);
    }

    function enterEditMode() {
      isEditing = true;
      renderUI();
    }

    function cancelEditMode() {
      isEditing = false;
      document.getElementById('title').value = currentState.title || '';
      document.getElementById('message').value = currentState.message || '';
      selectedReturnAt = currentState.returnAt;
      document.getElementById('returnAtInput').value = toLocalInputValue(selectedReturnAt);
      renderUI();
    }

    async function loadStatus() {
      try {
        const res = await fetch('/api/status');
        const data = await res.json();
        document.getElementById('localVer').textContent = 'v' + data.localVersion;
        document.getElementById('remoteVer').textContent = data.remoteVersion ? 'v' + data.remoteVersion : 'Unavailable';
        currentState = data.maintenance;
        if (!isEditing) {
          document.getElementById('title').value = currentState.title || '';
          document.getElementById('message').value = currentState.message || '';
          selectedReturnAt = currentState.returnAt || null;
          document.getElementById('returnAtInput').value = toLocalInputValue(selectedReturnAt);
        }
        renderUI();
      } catch (e) {
        showMsg('Failed to load status: ' + e.message, false);
      }
    }

    function showMsg(text, ok) {
      const el = document.getElementById('statusMsg');
      el.textContent = text;
      el.className = 'status-msg ' + (ok ? 'ok' : 'err');
    }

    async function saveEdits() {
      await setMaintenance(true);
      isEditing = false;
      renderUI();
    }

    async function setMaintenance(enabled) {
      const buttons = document.querySelectorAll('.main-btn');
      buttons.forEach((b) => (b.disabled = true));
      showMsg('Syncing maintenance status...', true);

      try {
        const returnAtToSend = enabled ? selectedReturnAt : null;
        if (enabled && returnAtToSend && returnAtToSend <= Date.now()) {
          throw new Error('Return time must be in the future.');
        }

        const res = await fetch('/api/maintenance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            enabled,
            title: document.getElementById('title').value.trim() || 'Scheduled Maintenance',
            message: document.getElementById('message').value.trim() || 'SumNote is currently undergoing maintenance. Please check back shortly.',
            returnAt: returnAtToSend,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed');

        currentState = data.maintenance;
        isEditing = false;
        selectedReturnAt = currentState.returnAt;
        document.getElementById('returnAtInput').value = toLocalInputValue(selectedReturnAt);
        renderUI();

        showMsg(
          enabled
            ? 'Maintenance Mode is now ON! Connected phones will switch within ~10-15 seconds.'
            : 'Maintenance Mode is now OFF! Connected phones will reopen automatically.',
          true
        );
      } catch (e) {
        showMsg('Error: ' + e.message, false);
      } finally {
        buttons.forEach((b) => (b.disabled = false));
      }
    }

    loadStatus();
    setInterval(() => {
      if (!isEditing) loadStatus();
    }, 10000);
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
        const enabled = Boolean(payload.enabled);
        const returnAt =
          enabled && typeof payload.returnAt === 'number' && Number.isFinite(payload.returnAt)
            ? payload.returnAt
            : null;

        const nextState = {
          enabled,
          title: String(payload.title || 'Scheduled Maintenance').trim(),
          message: String(
            payload.message ||
              'SumNote is currently undergoing maintenance. Please check back shortly.'
          ).trim(),
          returnAt,
        };

        writeAndPushMaintenance(
          nextState,
          `chore: maintenance mode ${nextState.enabled ? 'ON' : 'OFF'}`
        );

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
