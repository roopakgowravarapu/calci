import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, exec } from 'node:child_process';

const PORT = 4173;
const ANNOUNCEMENT_FILE = path.resolve('announcement.json');
const PACKAGE_FILE = path.resolve('package.json');

const DEFAULT_STYLES = {
  heading: {
    fontSize: 18,
    fontFamily: 'sans',
    fontWeight: '700',
    fontStyle: 'normal',
    color: '#172033',
    textAlign: 'left',
  },
  subheading: {
    fontSize: 13,
    fontFamily: 'sans',
    fontWeight: '500',
    fontStyle: 'normal',
    color: '#6B7280',
    textAlign: 'left',
  },
  body: {
    fontSize: 13,
    fontFamily: 'sans',
    fontWeight: '400',
    fontStyle: 'normal',
    color: '#202631',
    textAlign: 'left',
  },
};

function readAnnouncement() {
  try {
    const data = JSON.parse(fs.readFileSync(ANNOUNCEMENT_FILE, 'utf8'));
    return {
      id: data.id || 'ann_initial',
      enabled: Boolean(data.enabled),
      heading: data.heading || '',
      subheading: data.subheading || '',
      body: data.body || '',
      displayMode:
        data.displayMode === 'once' || data.displayMode === 'custom' ? data.displayMode : 'always',
      customIntervalMinutes:
        typeof data.customIntervalMinutes === 'number' && data.customIntervalMinutes > 0
          ? data.customIntervalMinutes
          : 60,
      allowDismiss: data.allowDismiss !== false,
      position:
        data.position === 'top' || data.position === 'bottom' ? data.position : 'center',
      links: Array.isArray(data.links) ? data.links : [],
      styles: {
        heading: { ...DEFAULT_STYLES.heading, ...(data.styles?.heading || {}) },
        subheading: { ...DEFAULT_STYLES.subheading, ...(data.styles?.subheading || {}) },
        body: { ...DEFAULT_STYLES.body, ...(data.styles?.body || {}) },
      },
    };
  } catch {
    return {
      id: 'ann_initial',
      enabled: false,
      heading: 'Important Announcement',
      subheading: 'Latest update from SumNote',
      body: '',
      displayMode: 'always',
      customIntervalMinutes: 60,
      allowDismiss: true,
      position: 'center',
      links: [],
      styles: DEFAULT_STYLES,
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
    body { margin: 0; background: var(--warm); color: #202631; padding: 20px 14px; }
    .container { max-width: 980px; margin: 0 auto; }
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
    .badge { padding: 5px 12px; border-radius: 6px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; }
    .badge.on { background: rgba(22, 134, 92, 0.2); color: #6EE7B7; border: 1px solid rgba(22, 134, 92, 0.5); }
    .badge.off { background: rgba(148, 163, 184, 0.2); color: #CBD5E1; border: 1px solid rgba(148, 163, 184, 0.4); }
    .main-card {
      background: #fff; border: 1px solid var(--border); border-top: none; border-radius: 0 0 12px 12px;
      padding: 22px; box-shadow: 0 8px 24px rgba(23, 32, 51, 0.05);
    }
    .grid { display: grid; grid-template-columns: 1.25fr 0.85fr; gap: 24px; align-items: start; }
    @media (max-width: 820px) { .grid { grid-template-columns: 1fr; } }
    .section-box {
      border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin-bottom: 14px; background: #FCFDFD;
    }
    .section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: var(--teal); margin: 0 0 10px; }
    label.field { display: block; font-size: 11px; font-weight: 700; color: var(--navy); margin-bottom: 4px; }
    input[type="text"], input[type="url"], input[type="number"], textarea, select {
      width: 100%; padding: 8px 10px; border: 1px solid #CBD5E1; border-radius: 6px;
      font-size: 12px; margin-bottom: 10px; outline: none; background: #fff; color: #202631;
    }
    input:focus, textarea:focus, select:focus { border-color: var(--teal); }
    input:disabled, textarea:disabled, select:disabled { background: #F1F5F9; color: #64748B; cursor: not-allowed; }
    .style-bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 6px; }
    .style-bar select, .style-bar input[type="number"] { width: auto; margin-bottom: 0; padding: 5px 7px; font-size: 11px; }
    .style-bar input[type="number"] { width: 58px; }
    .style-bar input[type="color"] { width: 32px; height: 28px; padding: 1px; border: 1px solid #CBD5E1; border-radius: 4px; background: #fff; cursor: pointer; }
    .mini-btn {
      padding: 5px 9px; border: 1px solid #CBD5E1; border-radius: 5px; background: #F8FAFC;
      font-size: 11px; font-weight: 700; color: var(--navy); cursor: pointer;
    }
    .mini-btn.active { background: var(--teal); color: #fff; border-color: var(--teal); }
    .mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .link-item {
      display: flex; align-items: center; gap: 6px; padding: 6px 8px; border: 1px solid var(--border);
      border-radius: 6px; background: #fff; margin-bottom: 6px; font-size: 12px;
    }
    .link-item span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .link-add-row { display: flex; gap: 6px; align-items: center; }
    .link-add-row input { margin-bottom: 0; }
    .check-row {
      display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: var(--navy);
      cursor: pointer; user-select: none; margin-top: 4px;
    }
    .actions { display: flex; gap: 10px; margin-top: 8px; }
    button.main-btn {
      flex: 1; padding: 11px 16px; border: none; border-radius: 8px; font-size: 13px; font-weight: 700; cursor: pointer;
    }
    button.main-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-on { background: var(--teal); color: #fff; }
    .btn-off { background: var(--red); color: #fff; }
    .btn-edit { background: var(--navy); color: #fff; flex: 0 0 100px !important; }
    .btn-save { background: var(--teal); color: #fff; }
    .btn-cancel { background: #E2E8F0; color: #334155; flex: 0 0 90px !important; }
    .status-msg { margin-top: 12px; padding: 10px 12px; border-radius: 8px; font-size: 12px; display: none; }
    .status-msg.ok { display: block; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }
    .status-msg.err { display: block; background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }
    .preview-wrap {
      background: #E2E8F0; border: 1px solid var(--border); border-radius: 12px; padding: 14px;
      position: sticky; top: 16px;
    }
    .preview-label { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; color: #475569; margin: 0 0 10px; }
    .phone-frame {
      background: rgba(15, 23, 42, 0.55); border-radius: 12px; min-height: 430px; padding: 14px;
      display: flex; justify-content: center;
    }
    .phone-frame.pos-top { align-items: flex-start; }
    .phone-frame.pos-center { align-items: center; }
    .phone-frame.pos-bottom { align-items: flex-end; }
    .phone-card {
      width: 100%; background: #fff; border: 1px solid #E8EAED; border-radius: 8px; overflow: hidden;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.25);
    }
    .phone-card-bar { height: 4px; background: var(--teal); }
    .phone-card-body { padding: 16px; }
    .phone-head-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .phone-tag { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.7px; color: var(--teal); }
    .phone-x { font-size: 13px; color: #94A3B8; font-weight: 700; }
    .phone-text-block { margin: 0 0 6px; word-break: break-word; white-space: pre-wrap; }
    .phone-divider { border-top: 1px solid #E8EAED; padding-top: 10px; margin-top: 8px; }
    .phone-link {
      display: flex; justify-content: space-between; align-items: center; padding: 7px 10px;
      border: 1px solid #CBD5E1; border-radius: 6px; background: var(--warm); color: var(--teal);
      font-size: 11px; font-weight: 700; margin-top: 6px; text-decoration: none;
    }
    .phone-ok {
      margin-top: 12px; width: 100%; padding: 9px; border: none; border-radius: 6px;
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
        <p>Live Announcements, Custom Styling &amp; App Controls</p>
      </div>
      <span id="stateBadge" class="badge off">LOADING...</span>
    </div>

    <div class="tabs">
      <button class="tab-btn active" id="tabAnnBtn" onclick="switchTab('ann')">Big Announcements</button>
      <button class="tab-btn" id="tabInfoBtn" onclick="switchTab('info')">App Version Info</button>
    </div>

    <div class="main-card">
      <div id="tabAnn" class="grid">
        <div>
          <!-- Heading -->
          <div class="section-box">
            <p class="section-title">1. Heading</p>
            <input id="heading" type="text" placeholder="e.g. Important Notice" oninput="updatePreview()" />
            <div class="style-bar" data-part="heading">
              <input type="number" id="hSize" min="10" max="36" value="18" title="Font Size (px)" onchange="updatePreview()" />
              <select id="hFont" onchange="updatePreview()">
                <option value="sans">Sans</option>
                <option value="serif">Serif</option>
                <option value="mono">Mono</option>
              </select>
              <select id="hWeight" onchange="updatePreview()">
                <option value="400">Regular</option>
                <option value="600">SemiBold</option>
                <option value="700" selected>Bold</option>
                <option value="800">ExtraBold</option>
              </select>
              <button type="button" class="mini-btn" id="hItalic" onclick="toggleItalic('hItalic')">I</button>
              <input type="color" id="hColor" value="#172033" oninput="updatePreview()" />
              <select id="hAlign" onchange="updatePreview()">
                <option value="left">Left</option>
                <option value="center">Middle</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>

          <!-- Subheading -->
          <div class="section-box">
            <p class="section-title">2. Subheading</p>
            <input id="subheading" type="text" placeholder="e.g. Please read before continuing" oninput="updatePreview()" />
            <div class="style-bar" data-part="subheading">
              <input type="number" id="sSize" min="10" max="30" value="13" title="Font Size (px)" onchange="updatePreview()" />
              <select id="sFont" onchange="updatePreview()">
                <option value="sans">Sans</option>
                <option value="serif">Serif</option>
                <option value="mono">Mono</option>
              </select>
              <select id="sWeight" onchange="updatePreview()">
                <option value="400">Regular</option>
                <option value="500" selected>Medium</option>
                <option value="600">SemiBold</option>
                <option value="700">Bold</option>
              </select>
              <button type="button" class="mini-btn" id="sItalic" onclick="toggleItalic('sItalic')">I</button>
              <input type="color" id="sColor" value="#6B7280" oninput="updatePreview()" />
              <select id="sAlign" onchange="updatePreview()">
                <option value="left">Left</option>
                <option value="center">Middle</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>

          <!-- Message Body -->
          <div class="section-box">
            <p class="section-title">3. Message (Optional)</p>
            <textarea id="body" rows="3" placeholder="Write announcement details..." oninput="updatePreview()"></textarea>
            <div class="style-bar" data-part="body">
              <input type="number" id="bSize" min="10" max="28" value="13" title="Font Size (px)" onchange="updatePreview()" />
              <select id="bFont" onchange="updatePreview()">
                <option value="sans">Sans</option>
                <option value="serif">Serif</option>
                <option value="mono">Mono</option>
              </select>
              <select id="bWeight" onchange="updatePreview()">
                <option value="400" selected>Regular</option>
                <option value="500">Medium</option>
                <option value="600">SemiBold</option>
                <option value="700">Bold</option>
              </select>
              <button type="button" class="mini-btn" id="bItalic" onclick="toggleItalic('bItalic')">I</button>
              <input type="color" id="bColor" value="#202631" oninput="updatePreview()" />
              <select id="bAlign" onchange="updatePreview()">
                <option value="left">Left</option>
                <option value="center">Middle</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>

          <!-- Named Links -->
          <div class="section-box">
            <p class="section-title">4. Named Links</p>
            <div id="linksList"></div>
            <div class="link-add-row">
              <input id="newLinkLabel" type="text" placeholder="Link Name (e.g. Open Website)" />
              <input id="newLinkUrl" type="url" placeholder="https://example.com" />
              <button type="button" class="mini-btn" id="addLinkBtn" onclick="addLink()">+ Add</button>
            </div>
          </div>

          <!-- Position, Frequency & Lock -->
          <div class="section-box">
            <p class="section-title">5. Position, Display Rules &amp; Access</p>
            <label class="field" for="position">Screen Position</label>
            <select id="position" onchange="updatePreview()">
              <option value="top">Top</option>
              <option value="center" selected>Middle (Center)</option>
              <option value="bottom">Bottom</option>
            </select>

            <label class="field" for="displayMode">When to Show</label>
            <select id="displayMode" onchange="onModeChange()">
              <option value="always">Every time user opens the app</option>
              <option value="once">Once per announcement</option>
              <option value="custom">Custom interval (every X minutes)</option>
            </select>

            <div id="customIntervalBox" class="hidden">
              <label class="field" for="customMinutes">Repeat Interval (Minutes)</label>
              <div style="display:flex; gap:6px; margin-bottom:8px;">
                <button type="button" class="mini-btn" onclick="setIntervalPreset(15)">15 min</button>
                <button type="button" class="mini-btn" onclick="setIntervalPreset(60)">1 hr</button>
                <button type="button" class="mini-btn" onclick="setIntervalPreset(360)">6 hrs</button>
                <button type="button" class="mini-btn" onclick="setIntervalPreset(1440)">24 hrs</button>
              </div>
              <input id="customMinutes" type="number" min="1" value="60" />
            </div>

            <label class="check-row">
              <input type="checkbox" id="allowDismiss" checked onchange="updatePreview()" />
              <span>Show OK button (uncheck to lock app until announcement is turned OFF)</span>
            </label>
          </div>

          <div class="actions">
            <button id="btnOn" class="main-btn btn-on hidden" onclick="publishAnnouncement(true)">Turn Announcement ON</button>
            <button id="btnOff" class="main-btn btn-off hidden" onclick="publishAnnouncement(false)">Turn Announcement OFF</button>
            <button id="btnEdit" class="main-btn btn-edit hidden" onclick="enterEdit()">Edit</button>
            <button id="btnSave" class="main-btn btn-save hidden" onclick="saveEdits()">Save &amp; Live Update</button>
            <button id="btnCancel" class="main-btn btn-cancel hidden" onclick="cancelEdit()">Cancel</button>
          </div>

          <div id="statusMsg" class="status-msg"></div>
        </div>

        <!-- Live Phone Preview -->
        <div class="preview-wrap">
          <p class="preview-label">Live Phone Preview</p>
          <div id="phoneFrame" class="phone-frame pos-center">
            <div class="phone-card">
              <div class="phone-card-bar"></div>
              <div class="phone-card-body">
                <div class="phone-head-row">
                  <span class="phone-tag">Announcement</span>
                  <span id="prevX" class="phone-x">&times;</span>
                </div>
                <div id="prevHeading" class="phone-text-block"></div>
                <div id="prevSubheading" class="phone-text-block"></div>
                <div id="prevBody" class="phone-text-block phone-divider"></div>
                <div id="prevLinks"></div>
                <button type="button" id="prevOkBtn" class="phone-ok">OK</button>
              </div>
            </div>
          </div>
        </div>
      </div>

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
          All announcement changes push live to connected phones within ~10 seconds without requiring a new APK.
        </p>
      </div>
    </div>
  </div>

  <script>
    let currentState = null;
    let isEditing = false;
    let links = [];

    function switchTab(tab) {
      document.getElementById('tabAnn').classList.toggle('hidden', tab !== 'ann');
      document.getElementById('tabInfo').classList.toggle('hidden', tab !== 'info');
      document.getElementById('tabAnnBtn').classList.toggle('active', tab === 'ann');
      document.getElementById('tabInfoBtn').classList.toggle('active', tab === 'info');
    }

    function toggleItalic(id) {
      const btn = document.getElementById(id);
      btn.classList.toggle('active');
      updatePreview();
    }

    function onModeChange() {
      const mode = document.getElementById('displayMode').value;
      document.getElementById('customIntervalBox').classList.toggle('hidden', mode !== 'custom');
    }

    function setIntervalPreset(mins) {
      document.getElementById('customMinutes').value = mins;
    }

    function fontCss(f) {
      if (f === 'serif') return 'Georgia, Cambria, "Times New Roman", serif';
      if (f === 'mono') return 'ui-monospace, SFMono-Regular, monospace';
      return '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    }

    function renderLinksEditor(locked) {
      const box = document.getElementById('linksList');
      box.innerHTML = '';
      links.forEach((l, idx) => {
        const div = document.createElement('div');
        div.className = 'link-item';
        const span = document.createElement('span');
        span.textContent = l.label + ' (' + l.url + ')';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mini-btn';
        btn.textContent = 'Remove';
        btn.disabled = locked;
        btn.onclick = () => {
          links.splice(idx, 1);
          renderLinksEditor(locked);
          updatePreview();
        };
        div.appendChild(span);
        div.appendChild(btn);
        box.appendChild(div);
      });
    }

    function addLink() {
      const labelEl = document.getElementById('newLinkLabel');
      const urlEl = document.getElementById('newLinkUrl');
      const label = labelEl.value.trim();
      const url = urlEl.value.trim();
      if (!label || !/^https?:\\/\\//i.test(url)) {
        showMsg('Enter a link name and a valid https:// or http:// URL.', false);
        return;
      }
      links.push({ label, url });
      labelEl.value = '';
      urlEl.value = '';
      renderLinksEditor(false);
      updatePreview();
    }

    function readFormStyles() {
      return {
        heading: {
          fontSize: Number(document.getElementById('hSize').value) || 18,
          fontFamily: document.getElementById('hFont').value,
          fontWeight: document.getElementById('hWeight').value,
          fontStyle: document.getElementById('hItalic').classList.contains('active') ? 'italic' : 'normal',
          color: document.getElementById('hColor').value,
          textAlign: document.getElementById('hAlign').value,
        },
        subheading: {
          fontSize: Number(document.getElementById('sSize').value) || 13,
          fontFamily: document.getElementById('sFont').value,
          fontWeight: document.getElementById('sWeight').value,
          fontStyle: document.getElementById('sItalic').classList.contains('active') ? 'italic' : 'normal',
          color: document.getElementById('sColor').value,
          textAlign: document.getElementById('sAlign').value,
        },
        body: {
          fontSize: Number(document.getElementById('bSize').value) || 13,
          fontFamily: document.getElementById('bFont').value,
          fontWeight: document.getElementById('bWeight').value,
          fontStyle: document.getElementById('bItalic').classList.contains('active') ? 'italic' : 'normal',
          color: document.getElementById('bColor').value,
          textAlign: document.getElementById('bAlign').value,
        },
      };
    }

    function applyPreviewStyle(el, cfg) {
      el.style.fontSize = cfg.fontSize + 'px';
      el.style.fontFamily = fontCss(cfg.fontFamily);
      el.style.fontWeight = cfg.fontWeight;
      el.style.fontStyle = cfg.fontStyle;
      el.style.color = cfg.color;
      el.style.textAlign = cfg.textAlign;
    }

    function updatePreview() {
      const st = readFormStyles();
      const h = document.getElementById('heading').value.trim();
      const s = document.getElementById('subheading').value.trim();
      const b = document.getElementById('body').value.trim();
      const pos = document.getElementById('position').value;
      const allowDismiss = document.getElementById('allowDismiss').checked;

      const frame = document.getElementById('phoneFrame');
      frame.className = 'phone-frame pos-' + pos;

      const hEl = document.getElementById('prevHeading');
      hEl.textContent = h;
      hEl.classList.toggle('hidden', !h);
      applyPreviewStyle(hEl, st.heading);

      const sEl = document.getElementById('prevSubheading');
      sEl.textContent = s;
      sEl.classList.toggle('hidden', !s);
      applyPreviewStyle(sEl, st.subheading);

      const bEl = document.getElementById('prevBody');
      bEl.textContent = b;
      bEl.classList.toggle('hidden', !b);
      applyPreviewStyle(bEl, st.body);

      const linksEl = document.getElementById('prevLinks');
      linksEl.innerHTML = '';
      links.forEach((l) => {
        const a = document.createElement('a');
        a.className = 'phone-link';
        a.href = '#';
        a.onclick = (e) => e.preventDefault();
        a.innerHTML = '<span>' + l.label.replace(/</g, '&lt;') + '</span><span>&#8599;</span>';
        linksEl.appendChild(a);
      });

      document.getElementById('prevX').classList.toggle('hidden', !allowDismiss);
      document.getElementById('prevOkBtn').classList.toggle('hidden', !allowDismiss);
    }

    function populateFields(state) {
      document.getElementById('heading').value = state.heading || '';
      document.getElementById('subheading').value = state.subheading || '';
      document.getElementById('body').value = state.body || '';
      document.getElementById('displayMode').value = state.displayMode || 'always';
      document.getElementById('customMinutes').value = state.customIntervalMinutes || 60;
      document.getElementById('position').value = state.position || 'center';
      document.getElementById('allowDismiss').checked = state.allowDismiss !== false;
      links = Array.isArray(state.links) ? state.links.map((l) => ({ ...l })) : [];

      const hs = state.styles.heading;
      document.getElementById('hSize').value = hs.fontSize;
      document.getElementById('hFont').value = hs.fontFamily;
      document.getElementById('hWeight').value = hs.fontWeight;
      document.getElementById('hItalic').classList.toggle('active', hs.fontStyle === 'italic');
      document.getElementById('hColor').value = hs.color;
      document.getElementById('hAlign').value = hs.textAlign;

      const ss = state.styles.subheading;
      document.getElementById('sSize').value = ss.fontSize;
      document.getElementById('sFont').value = ss.fontFamily;
      document.getElementById('sWeight').value = ss.fontWeight;
      document.getElementById('sItalic').classList.toggle('active', ss.fontStyle === 'italic');
      document.getElementById('sColor').value = ss.color;
      document.getElementById('sAlign').value = ss.textAlign;

      const bs = state.styles.body;
      document.getElementById('bSize').value = bs.fontSize;
      document.getElementById('bFont').value = bs.fontFamily;
      document.getElementById('bWeight').value = bs.fontWeight;
      document.getElementById('bItalic').classList.toggle('active', bs.fontStyle === 'italic');
      document.getElementById('bColor').value = bs.color;
      document.getElementById('bAlign').value = bs.textAlign;
    }

    function renderUI() {
      const enabled = Boolean(currentState?.enabled);
      const locked = enabled && !isEditing;

      const inputs = document.querySelectorAll('#tabAnn input, #tabAnn textarea, #tabAnn select, #tabAnn .mini-btn');
      inputs.forEach((el) => (el.disabled = locked));
      renderLinksEditor(locked);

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

    function enterEdit() { isEditing = true; renderUI(); }
    function cancelEdit() { isEditing = false; populateFields(currentState); renderUI(); }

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
        if (!isEditing) populateFields(currentState);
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
      showMsg('Publishing live update...', true);

      try {
        const heading = document.getElementById('heading').value.trim();
        const subheading = document.getElementById('subheading').value.trim();
        const body = document.getElementById('body').value.trim();
        const displayMode = document.getElementById('displayMode').value;
        const customIntervalMinutes = Math.max(1, Number(document.getElementById('customMinutes').value) || 60);
        const position = document.getElementById('position').value;
        const allowDismiss = document.getElementById('allowDismiss').checked;
        const styles = readFormStyles();

        if (enabled && !heading && !subheading && !body && links.length === 0) {
          throw new Error('Add at least a heading, message, or link.');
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
            position,
            allowDismiss,
            links,
            styles,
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
            ? 'Announcement is LIVE! Open phones will update within ~10 seconds.'
            : 'Announcement turned OFF! Open phones will close it automatically.',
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
          allowDismiss: payload.allowDismiss !== false,
          position:
            payload.position === 'top' || payload.position === 'bottom' ? payload.position : 'center',
          links: Array.isArray(payload.links)
            ? payload.links
                .filter((l) => l && l.label && l.url)
                .map((l) => ({ label: String(l.label).trim(), url: String(l.url).trim() }))
            : [],
          styles: {
            heading: { ...DEFAULT_STYLES.heading, ...(payload.styles?.heading || {}) },
            subheading: { ...DEFAULT_STYLES.subheading, ...(payload.styles?.subheading || {}) },
            body: { ...DEFAULT_STYLES.body, ...(payload.styles?.body || {}) },
          },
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
