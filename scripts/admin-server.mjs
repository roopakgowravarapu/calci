import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, exec } from 'node:child_process';

const PORT = 4173;
const ANNOUNCEMENT_FILE = path.resolve('announcement.json');
const PACKAGE_FILE = path.resolve('package.json');

function readAnnouncement() {
  try {
    const data = JSON.parse(fs.readFileSync(ANNOUNCEMENT_FILE, 'utf8'));
    return {
      id: data.id || 'ann_initial',
      enabled: Boolean(data.enabled),
      heading: data.heading || 'Important Announcement',
      subheading: data.subheading || '',
      body: data.body || '',
      displayMode:
        data.displayMode === 'once' || data.displayMode === 'custom' ? data.displayMode : 'always',
      customIntervalMinutes:
        typeof data.customIntervalMinutes === 'number' && data.customIntervalMinutes > 0
          ? data.customIntervalMinutes
          : 60,
    };
  } catch {
    return {
      id: 'ann_initial',
      enabled: false,
      heading: 'Important Announcement',
      subheading: '',
      body: '',
      displayMode: 'always',
      customIntervalMinutes: 60,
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
    .container { max-width: 820px; margin: 0 auto; }
    .topbar {
      background: var(--navy); color: #fff; padding: 18px 24px; border-radius: 12px 12px 0 0;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .topbar h1 { margin: 0; font-size: 18px; font-weight: 800; }
    .topbar p { margin: 2px 0 0; font-size: 12px; color: #94A3B8; }
    .tabs {
      background: #1E293B; padding: 0 24px; display: flex; gap: 20px; border-bottom: 1px solid #334155;
    }
    .tab-btn {
      background: none; border: none; color: #94A3B8; font-size: 13px; font-weight: 700;
      padding: 12px 4px; cursor: pointer; border-bottom: 2px solid transparent;
    }
    .tab-btn.active { color: #fff; border-bottom-color: var(--teal); }
    .badge {
      padding: 5px 12px; border-radius: 6px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px;
    }
    .badge.on { background: rgba(22, 134, 92, 0.2); color: #6EE7B7; border: 1px solid rgba(22, 134, 92, 0.5); }
    .badge.off { background: rgba(148, 163, 184, 0.2); color: #CBD5E1; border: 1px solid rgba(148, 163, 184, 0.4); }
    .main-card {
      background: #fff; border: 1px solid var(--border); border-top: none; border-radius: 0 0 12px 12px;
      padding: 24px; box-shadow: 0 8px 24px rgba(23, 32, 51, 0.05);
    }
    .grid { display: grid; grid-template-columns: 1.2fr 0.9fr; gap: 24px; align-items: start; }
    @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
    label.field { display: block; font-size: 12px; font-weight: 700; color: var(--navy); margin-bottom: 6px; }
    input[type="text"], input[type="number"], textarea, select {
      width: 100%; padding: 10px 12px; border: 1px solid #CBD5E1; border-radius: 8px;
      font-size: 13px; margin-bottom: 14px; outline: none; background: #fff; color: #202631;
    }
    input:focus, textarea:focus, select:focus { border-color: var(--teal); }
    input:disabled, textarea:disabled, select:disabled { background: #F1F5F9; color: #64748B; cursor: not-allowed; }
    .presets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
    .preset-btn {
      padding: 6px 10px; border-radius: 6px; border: 1px solid #CBD5E1; background: #F8FAFC;
      font-size: 11px; font-weight: 700; color: var(--navy); cursor: pointer;
    }
    .preset-btn.active { background: var(--teal); color: #fff; border-color: var(--teal); }
    .preset-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .actions { display: flex; gap: 10px; margin-top: 6px; }
    button.main-btn {
      flex: 1; padding: 11px 16px; border: none; border-radius: 8px; font-size: 13px; font-weight: 700;
      cursor: pointer;
    }
    button.main-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-on { background: var(--teal); color: #fff; }
    .btn-off { background: var(--red); color: #fff; }
    .btn-edit { background: var(--navy); color: #fff; flex: 0 0 100px !important; }
    .btn-save { background: var(--teal); color: #fff; }
    .btn-cancel { background: #E2E8F0; color: #334155; flex: 0 0 90px !important; }
    .status-msg {
      margin-top: 14px; padding: 10px 12px; border-radius: 8px; font-size: 12px; display: none;
    }
    .status-msg.ok { display: block; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }
    .status-msg.err { display: block; background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }
    .preview-wrap {
      background: var(--warm); border: 1px solid var(--border); border-radius: 10px; padding: 18px;
    }
    .preview-label {
      font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px;
      color: #64748B; margin: 0 0 12px;
    }
    .phone-card {
      background: #fff; border: 1px solid #E8EAED; border-radius: 8px; overflow: hidden;
      box-shadow: 0 8px 20px rgba(23, 32, 51, 0.08);
    }
    .phone-card-bar { height: 4px; background: var(--teal); }
    .phone-card-body { padding: 18px; }
    .phone-tag { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.7px; color: var(--teal); }
    .phone-h { margin: 8px 0 4px; font-size: 16px; font-weight: 700; color: var(--navy); }
    .phone-sub { margin: 0; font-size: 12px; font-weight: 500; color: #64748B; }
    .phone-text {
      margin: 12px 0 0; padding-top: 10px; border-top: 1px solid #E8EAED;
      font-size: 12px; color: #202631; line-height: 1.5; white-space: pre-wrap;
    }
    .phone-ok {
      margin-top: 14px; width: 100%; padding: 9px; border: none; border-radius: 6px;
      background: var(--teal); color: #fff; font-size: 12px; font-weight: 700;
    }
    .hidden { display: none !important; }
    .stat-grid { display: flex; gap: 12px; margin-bottom: 16px; }
    .stat { flex: 1; background: var(--warm); border: 1px solid var(--border); border-radius: 8px; padding: 12px 14px; }
    .stat label { display: block; font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748B; }
    .stat strong { display: block; font-size: 15px; margin-top: 4px; color: var(--navy); }
  </style>
</head>
<body>
  <div class="container">
    <div class="topbar">
      <div>
        <h1>SumNote Admin Portal</h1>
        <p>Manage Announcements &amp; App Releases</p>
      </div>
      <span id="stateBadge" class="badge off">LOADING...</span>
    </div>

    <div class="tabs">
      <button class="tab-btn active" id="tabAnnBtn" onclick="switchTab('ann')">Big Announcements</button>
      <button class="tab-btn" id="tabInfoBtn" onclick="switchTab('info')">App Version Info</button>
    </div>

    <div class="main-card">
      <!-- Big Announcements Tab -->
      <div id="tabAnn" class="grid">
        <div>
          <label class="field" for="heading">Heading</label>
          <input id="heading" type="text" placeholder="e.g. Important Notice" oninput="updatePreview()" />

          <label class="field" for="subheading">Subheading</label>
          <input id="subheading" type="text" placeholder="e.g. New features now available" oninput="updatePreview()" />

          <label class="field" for="body">Message (Optional)</label>
          <textarea id="body" rows="3" placeholder="Enter details to display inside the announcement..." oninput="updatePreview()"></textarea>

          <label class="field" for="displayMode">When to Show</label>
          <select id="displayMode" onchange="onModeChange()">
            <option value="always">Every time user opens the app</option>
            <option value="once">Once per announcement</option>
            <option value="custom">Custom interval (repeat every X minutes)</option>
          </select>

          <div id="customIntervalBox" class="hidden">
            <label class="field" for="customMinutes">Repeat Interval (Minutes)</label>
            <div class="presets">
              <button type="button" class="preset-btn" onclick="setIntervalPreset(15)">15 min</button>
              <button type="button" class="preset-btn" onclick="setIntervalPreset(60)">1 hr</button>
              <button type="button" class="preset-btn" onclick="setIntervalPreset(360)">6 hrs</button>
              <button type="button" class="preset-btn" onclick="setIntervalPreset(1440)">24 hrs</button>
            </div>
            <input id="customMinutes" type="number" min="1" value="60" />
          </div>

          <div class="actions">
            <button id="btnOn" class="main-btn btn-on hidden" onclick="publishAnnouncement(true)">Turn Announcement ON</button>
            <button id="btnOff" class="main-btn btn-off hidden" onclick="publishAnnouncement(false)">Turn Announcement OFF</button>
            <button id="btnEdit" class="main-btn btn-edit hidden" onclick="enterEdit()">Edit</button>
            <button id="btnSave" class="main-btn btn-save hidden" onclick="saveEdits()">Save Changes</button>
            <button id="btnCancel" class="main-btn btn-cancel hidden" onclick="cancelEdit()">Cancel</button>
          </div>

          <div id="statusMsg" class="status-msg"></div>
        </div>

        <div class="preview-wrap">
          <p class="preview-label">Phone Preview</p>
          <div class="phone-card">
            <div class="phone-card-bar"></div>
            <div class="phone-card-body">
              <span class="phone-tag">Announcement</span>
              <h3 class="phone-h" id="prevHeading">Important Announcement</h3>
              <p class="phone-sub" id="prevSubheading">Latest update from SumNote</p>
              <p class="phone-text hidden" id="prevBody"></p>
              <button type="button" class="phone-ok">OK</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Version Info Tab -->
      <div id="tabInfo" class="hidden">
        <div class="stat-grid">
          <div class="stat">
            <label>Local App Version</label>
            <strong id="localVer">-</strong>
          </div>
          <div class="stat">
            <label>Live Published Version</label>
            <strong id="remoteVer">Checking...</strong>
          </div>
        </div>
        <p style="font-size:12px; color:#64748B; margin:0;">
          Announcements sync directly to all connected phones without needing a new APK release.
        </p>
      </div>
    </div>
  </div>

  <script>
    let currentState = {
      id: 'ann_initial',
      enabled: false,
      heading: '',
      subheading: '',
      body: '',
      displayMode: 'always',
      customIntervalMinutes: 60,
    };
    let isEditing = false;

    function switchTab(tab) {
      document.getElementById('tabAnn').classList.toggle('hidden', tab !== 'ann');
      document.getElementById('tabInfo').classList.toggle('hidden', tab !== 'info');
      document.getElementById('tabAnnBtn').classList.toggle('active', tab === 'ann');
      document.getElementById('tabInfoBtn').classList.toggle('active', tab === 'info');
    }

    function onModeChange() {
      const mode = document.getElementById('displayMode').value;
      document.getElementById('customIntervalBox').classList.toggle('hidden', mode !== 'custom');
    }

    function setIntervalPreset(mins) {
      document.getElementById('customMinutes').value = mins;
    }

    function updatePreview() {
      const h = document.getElementById('heading').value.trim();
      const s = document.getElementById('subheading').value.trim();
      const b = document.getElementById('body').value.trim();

      document.getElementById('prevHeading').textContent = h || 'Announcement Heading';
      const subEl = document.getElementById('prevSubheading');
      subEl.textContent = s;
      subEl.classList.toggle('hidden', !s);

      const bodyEl = document.getElementById('prevBody');
      bodyEl.textContent = b;
      bodyEl.classList.toggle('hidden', !b);
    }

    function renderUI() {
      const enabled = Boolean(currentState.enabled);
      const locked = enabled && !isEditing;

      document.getElementById('heading').disabled = locked;
      document.getElementById('subheading').disabled = locked;
      document.getElementById('body').disabled = locked;
      document.getElementById('displayMode').disabled = locked;
      document.getElementById('customMinutes').disabled = locked;
      document.querySelectorAll('.preset-btn').forEach((b) => (b.disabled = locked));

      const badge = document.getElementById('stateBadge');
      badge.textContent = enabled ? 'ANNOUNCEMENT LIVE' : 'ANNOUNCEMENT OFF';
      badge.className = 'badge ' + (enabled ? 'on' : 'off');

      document.getElementById('btnOn').classList.toggle('hidden', enabled);
      document.getElementById('btnOff').classList.toggle('hidden', !enabled || isEditing);
      document.getElementById('btnEdit').classList.toggle('hidden', !enabled || isEditing);
      document.getElementById('btnSave').classList.toggle('hidden', !enabled || !isEditing);
      document.getElementById('btnCancel').classList.toggle('hidden', !enabled || !isEditing);

      onModeChange();
      updatePreview();
    }

    function populateFields(state) {
      document.getElementById('heading').value = state.heading || '';
      document.getElementById('subheading').value = state.subheading || '';
      document.getElementById('body').value = state.body || '';
      document.getElementById('displayMode').value = state.displayMode || 'always';
      document.getElementById('customMinutes').value = state.customIntervalMinutes || 60;
    }

    function enterEdit() {
      isEditing = true;
      renderUI();
    }

    function cancelEdit() {
      isEditing = false;
      populateFields(currentState);
      renderUI();
    }

    function showMsg(text, ok) {
      const el = document.getElementById('statusMsg');
      el.textContent = text;
      el.className = 'status-msg ' + (ok ? 'ok' : 'err');
    }

    async function loadStatus() {
      try {
        const res = await fetch('/api/status');
        const data = await res.json();
        document.getElementById('localVer').textContent = 'v' + data.localVersion;
        document.getElementById('remoteVer').textContent = data.remoteVersion ? 'v' + data.remoteVersion : 'Unavailable';
        currentState = data.announcement;
        if (!isEditing) {
          populateFields(currentState);
        }
        renderUI();
      } catch (e) {
        showMsg('Failed to load status: ' + e.message, false);
      }
    }

    async function saveEdits() {
      await publishAnnouncement(true);
      isEditing = false;
      renderUI();
    }

    async function publishAnnouncement(enabled) {
      const buttons = document.querySelectorAll('.main-btn');
      buttons.forEach((b) => (b.disabled = true));
      showMsg('Syncing announcement...', true);

      try {
        const heading = document.getElementById('heading').value.trim();
        const subheading = document.getElementById('subheading').value.trim();
        const body = document.getElementById('body').value.trim();
        const displayMode = document.getElementById('displayMode').value;
        const customIntervalMinutes = Math.max(1, Number(document.getElementById('customMinutes').value) || 60);

        if (enabled && !heading && !subheading && !body) {
          throw new Error('Please enter at least a heading or message.');
        }

        const res = await fetch('/api/announcement', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            enabled,
            heading,
            subheading,
            body,
            displayMode,
            customIntervalMinutes,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed');

        currentState = data.announcement;
        isEditing = false;
        populateFields(currentState);
        renderUI();
        showMsg(
          enabled
            ? 'Announcement is now LIVE! Users will see it when they open SumNote.'
            : 'Announcement is now OFF.',
          true
        );
      } catch (e) {
        showMsg('Error: ' + e.message, false);
      } finally {
        buttons.forEach((b) => (b.disabled = false));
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
    const announcement = readAnnouncement();
    const localVersion = readLocalVersion();
    let remoteVersion = null;
    try {
      const r = await fetch(
        'https://github.com/roopakgowravarapu/calci/releases/latest',
        { method: 'HEAD', redirect: 'follow', headers: { 'User-Agent': 'SumNote-Admin' } }
      );
      const match = r.url.match(/\/releases\/tag\/v?([^/?#]+)/i);
      if (match) remoteVersion = match[1];
    } catch {
      remoteVersion = null;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ announcement, localVersion, remoteVersion }));
    return;
  }

  if (req.method === 'POST' && req.url === '/api/announcement') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const enabled = Boolean(payload.enabled);
        const nextState = {
          id: 'ann_' + Date.now(),
          enabled,
          heading: String(payload.heading || '').trim(),
          subheading: String(payload.subheading || '').trim(),
          body: String(payload.body || '').trim(),
          displayMode:
            payload.displayMode === 'once' || payload.displayMode === 'custom'
              ? payload.displayMode
              : 'always',
          customIntervalMinutes: Math.max(1, Number(payload.customIntervalMinutes) || 60),
        };

        fs.writeFileSync(ANNOUNCEMENT_FILE, JSON.stringify(nextState, null, 2) + '\n', 'utf8');
        execSync('git add announcement.json', { stdio: 'pipe' });
        execSync(
          `git commit -m "chore: announcement ${nextState.enabled ? 'ON' : 'OFF'}"`,
          { stdio: 'pipe' }
        );
        execSync('git push origin main', { stdio: 'pipe' });

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, announcement: nextState }));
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
