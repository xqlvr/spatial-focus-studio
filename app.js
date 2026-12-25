/* ==========================================================================
   Spatial Focus Studio — 2D Procedural Acoustic Engine, Chronometer & Telemetry
   Classic script (file:// safe, zero external runtime dependencies beyond Lucide)
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'spatial_focus_studio_v1';
  var DAILY_TARGET_MINS = 90;

  var CATEGORIES = [
    { name: 'Deep Work', varName: '--series-1' },
    { name: 'Creative', varName: '--series-2' },
    { name: 'Study', varName: '--series-3' },
    { name: 'Admin', varName: '--series-4' }
  ];

  var SOUND_CATALOG = [
    {
      id: 'rain',
      name: 'Soft Rain',
      short: 'Rain',
      colorLight: '#257de0',
      colorDark: '#338ced',
      type: 'rain',
      defaultPos: { x: -0.45, y: -0.35 }
    },
    {
      id: 'brown',
      name: 'Deep Brown',
      short: 'Brown',
      colorLight: '#b45309',
      colorDark: '#f59e0b',
      type: 'brown',
      defaultPos: { x: 0.0, y: 0.48 }
    },
    {
      id: 'wind',
      name: 'Alpine Wind',
      short: 'Wind',
      colorLight: '#0f766e',
      colorDark: '#2dd4bf',
      type: 'wind',
      defaultPos: { x: 0.52, y: -0.28 }
    },
    {
      id: 'vinyl',
      name: 'Warm Vinyl',
      short: 'Vinyl',
      colorLight: '#f47230',
      colorDark: '#e76624',
      type: 'vinyl',
      defaultPos: { x: -0.58, y: 0.25 }
    },
    {
      id: 'gamma',
      name: '40Hz Focus',
      short: '40Hz',
      colorLight: '#6a4ce2',
      colorDark: '#9887ef',
      type: 'gamma',
      defaultPos: { x: 0.0, y: -0.24 }
    },
    {
      id: 'pad',
      name: 'Harmonic Pad',
      short: 'Pad',
      colorLight: '#00b894',
      colorDark: '#00a888',
      type: 'pad',
      defaultPos: { x: 0.44, y: 0.36 }
    },
    {
      id: 'ember',
      name: 'Hearth Ember',
      short: 'Ember',
      colorLight: '#ec4647',
      colorDark: '#eb6263',
      type: 'ember',
      defaultPos: { x: -0.22, y: 0.56 }
    }
  ];

  var PRESETS = {
    'deep-code': {
      label: 'Deep Code',
      nodes: [
        { soundId: 'rain', x: -0.44, y: -0.32, gain: 0.68, muted: false },
        { soundId: 'brown', x: 0.04, y: 0.46, gain: 0.62, muted: false },
        { soundId: 'gamma', x: 0.0, y: -0.22, gain: 0.38, muted: false }
      ]
    },
    'rainy-library': {
      label: 'Rainy Library',
      nodes: [
        { soundId: 'rain', x: -0.56, y: -0.28, gain: 0.74, muted: false },
        { soundId: 'vinyl', x: 0.46, y: 0.22, gain: 0.54, muted: false },
        { soundId: 'ember', x: -0.18, y: 0.54, gain: 0.58, muted: false }
      ]
    },
    'alpine-dawn': {
      label: 'Alpine Dawn',
      nodes: [
        { soundId: 'wind', x: 0.48, y: -0.36, gain: 0.64, muted: false },
        { soundId: 'pad', x: -0.36, y: -0.24, gain: 0.52, muted: false },
        { soundId: 'rain', x: 0.14, y: 0.52, gain: 0.40, muted: false }
      ]
    },
    'night-study': {
      label: 'Night Study',
      nodes: [
        { soundId: 'brown', x: 0.0, y: 0.38, gain: 0.72, muted: false },
        { soundId: 'vinyl', x: -0.52, y: -0.12, gain: 0.48, muted: false },
        { soundId: 'pad', x: 0.52, y: -0.12, gain: 0.42, muted: false }
      ]
    }
  };

  var DEFAULT_STATE = {
    theme: 'system', // 'system' | 'light' | 'dark'
    sfxEnabled: true,
    masterVolume: 72,
    activePreset: 'deep-code',
    taskName: 'Spatial System Architecture',
    taskCategory: 'Deep Work',
    focusMins: 25,
    timerMode: 'focus', // 'focus' | 'short' | 'long'
    nodes: [
      { id: 'n_rain', soundId: 'rain', x: -0.44, y: -0.32, gain: 0.68, muted: false },
      { id: 'n_brown', soundId: 'brown', x: 0.04, y: 0.46, gain: 0.62, muted: false },
      { id: 'n_gamma', soundId: 'gamma', x: 0.0, y: -0.22, gain: 0.38, muted: false }
    ],
    selectedNodeId: 'n_rain',
    sessions: []
  };

  // =========================================================================
  // State & Persistence
  // =========================================================================
  var state = loadState();
  var runtime = {
    audioLive: false,
    audioCtx: null,
    masterGain: null,
    noiseBuffers: null,
    audioNodes: {}, // id -> { gainNode, panNode, filterNode, stopFns[] }
    timerRunning: false,
    remainingSec: state.focusMins * 60,
    initialModeSec: state.focusMins * 60,
    timerInterval: null,
    vizRange: 7,
    vizMode: 'chart',
    draggingNodeId: null,
    hoveredNodeId: null,
    canvasRect: { w: 800, h: 600, cx: 400, cy: 300, radius: 220 },
    animFrame: null,
    animTime: 0,
    confirmCallback: null,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var init = clone(DEFAULT_STATE);
        init.sessions = createStarterSessions();
        return init;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return clone(DEFAULT_STATE);
      return {
        theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'system',
        sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
        masterVolume: typeof parsed.masterVolume === 'number' ? clamp(parsed.masterVolume, 0, 100) : 72,
        activePreset: typeof parsed.activePreset === 'string' ? parsed.activePreset : '',
        taskName: typeof parsed.taskName === 'string' ? parsed.taskName : DEFAULT_STATE.taskName,
        taskCategory: isValidCategory(parsed.taskCategory) ? parsed.taskCategory : 'Deep Work',
        focusMins: typeof parsed.focusMins === 'number' ? clamp(Math.round(parsed.focusMins), 5, 90) : 25,
        timerMode: parsed.timerMode === 'short' || parsed.timerMode === 'long' ? parsed.timerMode : 'focus',
        nodes: Array.isArray(parsed.nodes) ? sanitizeNodes(parsed.nodes) : clone(DEFAULT_STATE.nodes),
        selectedNodeId: typeof parsed.selectedNodeId === 'string' ? parsed.selectedNodeId : null,
        sessions: Array.isArray(parsed.sessions) ? sanitizeSessions(parsed.sessions) : []
      };
    } catch (err) {
      return clone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Ignore storage quota / private browsing errors gracefully
    }
  }

  function isValidCategory(cat) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].name === cat) return true;
    }
    return false;
  }

  function sanitizeNodes(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (!n || !getSoundMeta(n.soundId)) continue;
      out.push({
        id: typeof n.id === 'string' ? n.id : 'n_' + n.soundId,
        soundId: n.soundId,
        x: typeof n.x === 'number' ? clamp(n.x, -0.95, 0.95) : 0,
        y: typeof n.y === 'number' ? clamp(n.y, -0.95, 0.95) : -0.3,
        gain: typeof n.gain === 'number' ? clamp(n.gain, 0, 1) : 0.6,
        muted: Boolean(n.muted)
      });
    }
    return out;
  }

  function sanitizeSessions(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (!s || typeof s !== 'object') continue;
      var dur = Number(s.durationMins);
      if (!isFinite(dur) || dur <= 0) continue;
      out.push({
        id: typeof s.id === 'string' ? s.id : 's_' + i + '_' + Date.now(),
        timestamp: typeof s.timestamp === 'string' ? s.timestamp : new Date().toISOString(),
        task: typeof s.task === 'string' && s.task.trim() ? s.task.trim().slice(0, 80) : 'Untitled Focus',
        category: isValidCategory(s.category) ? s.category : 'Deep Work',
        preset: typeof s.preset === 'string' && s.preset ? s.preset : 'Custom Stage',
        durationMins: Math.round(dur)
      });
    }
    return out;
  }

  function createStarterSessions() {
    var tasks = [
      { task: 'Acoustic Engine Refactor', cat: 'Deep Work', preset: 'Deep Code', mins: 50 },
      { task: 'Design Token Audit', cat: 'Creative', preset: 'Rainy Library', mins: 25 },
      { task: 'Web Audio Spatial Math', cat: 'Study', preset: 'Alpine Dawn', mins: 45 },
      { task: 'Sprint Notes & Triage', cat: 'Admin', preset: 'Night Study', mins: 20 },
      { task: 'Core Renderer Pipeline', cat: 'Deep Work', preset: 'Deep Code', mins: 50 },
      { task: 'Typography Scale Review', cat: 'Creative', preset: 'Rainy Library', mins: 30 },
      { task: 'DSP Filter Calibration', cat: 'Study', preset: 'Deep Code', mins: 40 },
      { task: 'Weekly Planning Sync', cat: 'Admin', preset: 'Alpine Dawn', mins: 25 },
      { task: 'Canvas Hit-Test Optimization', cat: 'Deep Work', preset: 'Deep Code', mins: 55 },
      { task: 'Soundscape Mix Balancing', cat: 'Creative', preset: 'Night Study', mins: 35 }
    ];
    var now = new Date();
    var items = [];
    for (var dayOffset = 6; dayOffset >= 0; dayOffset--) {
      var count = dayOffset === 0 ? 2 : (dayOffset % 2 === 0 ? 2 : 3);
      for (var j = 0; j < count; j++) {
        var tpl = tasks[(dayOffset * 3 + j) % tasks.length];
        var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOffset, 9 + j * 3, 15, 0);
        items.push({
          id: 'seed_' + dayOffset + '_' + j,
          timestamp: d.toISOString(),
          task: tpl.task,
          category: tpl.cat,
          preset: tpl.preset,
          durationMins: tpl.mins
        });
      }
    }
    return items;
  }

  function createExtendedDemoSessions() {
    var base = [
      { task: 'Distributed Cache Spec', cat: 'Deep Work', preset: 'Deep Code', mins: 50 },
      { task: 'Spatial Grid Layout Pass', cat: 'Creative', preset: 'Rainy Library', mins: 35 },
      { task: 'Psychoacoustics Paper Notes', cat: 'Study', preset: 'Alpine Dawn', mins: 40 },
      { task: 'Release Checklist & QA', cat: 'Admin', preset: 'Night Study', mins: 20 },
      { task: 'Shader & Canvas Profiling', cat: 'Deep Work', preset: 'Deep Code', mins: 45 },
      { task: 'Palette Contrast Validation', cat: 'Creative', preset: 'Rainy Library', mins: 30 },
      { task: 'Algorithm Practice Set', cat: 'Study', preset: 'Night Study', mins: 50 },
      { task: 'Inbox Zero & Scheduling', cat: 'Admin', preset: 'Alpine Dawn', mins: 15 }
    ];
    var now = new Date();
    var out = [];
    for (var dOff = 27; dOff >= 0; dOff--) {
      // Leave a couple realistic rest days far back, keep recent 7-day streak strong
      if (dOff === 22 || dOff === 15) continue;
      var blocks = dOff < 7 ? (dOff % 2 === 0 ? 3 : 2) : ((dOff % 3) + 1);
      for (var k = 0; k < blocks; k++) {
        var item = base[(dOff + k * 2) % base.length];
        var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dOff, 8 + k * 3, 20, 0);
        out.push({
          id: 'demo_' + dOff + '_' + k,
          timestamp: dt.toISOString(),
          task: item.task,
          category: item.cat,
          preset: item.preset,
          durationMins: item.mins
        });
      }
    }
    return out;
  }

  // =========================================================================
  // DOM References
  // =========================================================================
  var el = {
    canvas: document.getElementById('soundstage-canvas'),
    stageStatusChip: document.getElementById('stage-status-chip'),
    stageStatusText: document.getElementById('stage-status-text'),
    stageCoordReadout: document.getElementById('stage-coord-readout'),
    stageEmpty: document.getElementById('stage-empty-state'),
    btnEmptyPreset: document.getElementById('btn-empty-preset'),

    modeTabs: document.querySelectorAll('.mode-tab'),
    timerDisplay: document.getElementById('timer-display'),
    btnTimerToggle: document.getElementById('btn-timer-toggle'),
    btnTimerReset: document.getElementById('btn-timer-reset'),
    btnTimerComplete: document.getElementById('btn-timer-complete'),

    btnAudioPower: document.getElementById('btn-audio-power'),
    iconAudioPower: document.getElementById('icon-audio-power'),
    labelAudioPower: document.getElementById('label-audio-power'),
    btnSfxToggle: document.getElementById('btn-sfx-toggle'),
    iconSfx: document.getElementById('icon-sfx'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),
    iconTheme: document.getElementById('icon-theme'),
    btnOpenAnalytics: document.getElementById('btn-open-analytics'),
    sessionCountBadge: document.getElementById('session-count-badge'),

    btnCollapseTask: document.getElementById('btn-collapse-task'),
    taskPanelBody: document.getElementById('task-panel-body'),
    activeTaskInput: document.getElementById('active-task-input'),
    activeCategorySelect: document.getElementById('active-category-select'),
    focusMinutesInput: document.getElementById('focus-minutes-input'),
    presetChips: document.querySelectorAll('.preset-chip'),

    nodeInspector: document.getElementById('node-inspector'),
    btnCloseInspector: document.getElementById('btn-close-inspector'),
    inspSwatch: document.getElementById('insp-swatch'),
    inspName: document.getElementById('insp-name'),
    inspPan: document.getElementById('insp-pan'),
    inspDist: document.getElementById('insp-dist'),
    inspLpf: document.getElementById('insp-lpf'),
    inspGainSlider: document.getElementById('insp-gain-slider'),
    inspGainVal: document.getElementById('insp-gain-val'),
    btnInspMute: document.getElementById('btn-insp-mute'),
    btnInspCenter: document.getElementById('btn-insp-center'),
    btnInspRemove: document.getElementById('btn-insp-remove'),

    soundPaletteList: document.getElementById('sound-palette-list'),
    masterVolumeSlider: document.getElementById('master-volume-slider'),
    masterVolumeVal: document.getElementById('master-volume-val'),

    drawerBackdrop: document.getElementById('drawer-backdrop'),
    analyticsDrawer: document.getElementById('analytics-drawer'),
    btnCloseAnalytics: document.getElementById('btn-close-analytics'),
    btnDemoData: document.getElementById('btn-demo-data'),
    btnResetData: document.getElementById('btn-reset-data'),

    metricTotalMins: document.getElementById('metric-total-mins'),
    metricDailyAvg: document.getElementById('metric-daily-avg'),
    metricSessions: document.getElementById('metric-sessions'),
    metricTopCat: document.getElementById('metric-top-cat'),
    metricStreak: document.getElementById('metric-streak'),

    rangeBtns: document.querySelectorAll('.seg-btn[data-range]'),
    btnViewChart: document.getElementById('btn-view-chart'),
    btnViewTable: document.getElementById('btn-view-table'),
    vizLegend: document.getElementById('viz-legend'),
    vizChartWrap: document.getElementById('viz-chart-wrap'),
    vizTableWrap: document.getElementById('viz-table-wrap'),
    vizTableTbody: document.getElementById('viz-table-tbody'),
    focusChartSvg: document.getElementById('focus-chart-svg'),
    vizTooltip: document.getElementById('viz-tooltip'),

    btnExportCsv: document.getElementById('btn-export-csv'),
    btnExportPdf: document.getElementById('btn-export-pdf'),
    btnExportJson: document.getElementById('btn-export-json'),
    inputImportJson: document.getElementById('input-import-json'),

    logSearchInput: document.getElementById('log-search-input'),
    logCatFilter: document.getElementById('log-cat-filter'),
    sessionLogTbody: document.getElementById('session-log-tbody'),
    logEmptyState: document.getElementById('log-empty-state'),

    confirmModal: document.getElementById('confirm-modal'),
    confirmTitle: document.getElementById('confirm-title'),
    confirmMessage: document.getElementById('confirm-message'),
    btnConfirmCancel: document.getElementById('btn-confirm-cancel'),
    btnConfirmOk: document.getElementById('btn-confirm-ok'),
    toastStack: document.getElementById('toast-stack')
  };

  // =========================================================================
  // Utilities
  // =========================================================================
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function getSoundMeta(soundId) {
    for (var i = 0; i < SOUND_CATALOG.length; i++) {
      if (SOUND_CATALOG[i].id === soundId) return SOUND_CATALOG[i];
    }
    return null;
  }

  function getNodeById(id) {
    for (var i = 0; i < state.nodes.length; i++) {
      if (state.nodes[i].id === id) return state.nodes[i];
    }
    return null;
  }

  function isDarkActive() {
    if (state.theme === 'dark') return true;
    if (state.theme === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function getNodeColor(soundMeta) {
    return isDarkActive() ? soundMeta.colorDark : soundMeta.colorLight;
  }

  function getCssVar(name, fallback) {
    var val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function formatNumber(n) {
    return Math.round(n).toLocaleString('en-US');
  }

  function toLocalDateKey(dateObj) {
    var y = dateObj.getFullYear();
    var m = String(dateObj.getMonth() + 1).padStart(2, '0');
    var d = String(dateObj.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function computeSpatialMetrics(node) {
    var dist = clamp(Math.hypot(node.x, node.y), 0, 1);
    var azRad = Math.atan2(node.x, -node.y);
    var azDeg = Math.round((azRad * 180) / Math.PI);
    var pan = clamp(node.x, -1, 1);
    // Air absorption lowpass filter: 16kHz near center -> ~1.9kHz at outer edge
    var lpfHz = Math.round(16000 * Math.pow(0.12, dist));
    var distGain = 1 - 0.72 * dist;
    return {
      dist: dist,
      azDeg: azDeg,
      pan: pan,
      lpfHz: lpfHz,
      effectiveGain: node.muted ? 0 : node.gain * distGain
    };
  }

  // =========================================================================
  // Theme & UI Sound Effects (Web Audio API)
  // =========================================================================
  function applyTheme() {
    var root = document.documentElement;
    if (state.theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else if (state.theme === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.removeAttribute('data-theme');
    }

    var dark = isDarkActive();
    el.iconTheme.setAttribute('data-lucide', dark ? 'sun' : 'moon');
    el.btnThemeToggle.setAttribute('aria-label', dark ? 'Switch to Light theme' : 'Switch to Dark theme');
    refreshIcons();
    renderSoundPalette();
    updateInspector();
    if (!el.analyticsDrawer.hidden) {
      renderAnalytics();
    }
  }

  function ensureAudioContext() {
    if (!runtime.audioCtx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      runtime.audioCtx = new AudioCtx();
    }
    if (runtime.audioCtx.state === 'suspended') {
      runtime.audioCtx.resume().catch(function () {});
    }
    return runtime.audioCtx;
  }

  function playSfx(kind) {
    if (!state.sfxEnabled) return;
    var ctx = ensureAudioContext();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.connect(g);
      g.connect(ctx.destination);

      if (kind === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
        g.gain.setValueAtTime(0.055, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.055);
      } else if (kind === 'toggle') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.07);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.095);
      } else if (kind === 'complete') {
        osc.disconnect();
        var notes = [523.25, 659.25, 783.99];
        for (var i = 0; i < notes.length; i++) {
          var o = ctx.createOscillator();
          var gn = ctx.createGain();
          var t = now + i * 0.085;
          o.type = 'sine';
          o.frequency.setValueAtTime(notes[i], t);
          gn.gain.setValueAtTime(0.001, t);
          gn.gain.linearRampToValueAtTime(0.07, t + 0.02);
          gn.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
          o.connect(gn);
          gn.connect(ctx.destination);
          o.start(t);
          o.stop(t + 0.48);
        }
      } else if (kind === 'warn') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.linearRampToValueAtTime(190, now + 0.09);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch (err) {
      // Non-critical SFX failure ignored
    }
  }

  // =========================================================================
  // Procedural 2D Spatial Web Audio Synthesizer
  // =========================================================================
  function getNoiseBuffers(ctx) {
    if (runtime.noiseBuffers) return runtime.noiseBuffers;
    var sr = ctx.sampleRate;
    var length = sr * 4; // 4 seconds seamless loop buffer

    var white = ctx.createBuffer(1, length, sr);
    var whiteData = white.getChannelData(0);
    for (var i = 0; i < length; i++) {
      whiteData[i] = Math.random() * 2 - 1;
    }

    var pink = ctx.createBuffer(1, length, sr);
    var pinkData = pink.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (var j = 0; j < length; j++) {
      var w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pinkData[j] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09;
      b6 = w * 0.115926;
    }

    var brown = ctx.createBuffer(1, length, sr);
    var brownData = brown.getChannelData(0);
    var lastOut = 0.0;
    for (var k = 0; k < length; k++) {
      var wn = Math.random() * 2 - 1;
      brownData[k] = (lastOut + 0.02 * wn) / 1.02;
      lastOut = brownData[k];
      brownData[k] *= 3.0;
    }

    // Crackle / rain droplet sparse impulse buffer
    var crackle = ctx.createBuffer(1, length, sr);
    var crackleData = crackle.getChannelData(0);
    for (var m = 0; m < length; m++) {
      crackleData[m] = Math.random() > 0.9988 ? (Math.random() * 2 - 1) * 0.65 : 0;
    }

    runtime.noiseBuffers = { white: white, pink: pink, brown: brown, crackle: crackle };
    return runtime.noiseBuffers;
  }

  function startAudioEngine() {
    var ctx = ensureAudioContext();
    if (!ctx) {
      showToast('Web Audio API is unavailable in this browser.', 'warn');
      return;
    }
    if (!runtime.masterGain) {
      runtime.masterGain = ctx.createGain();
      runtime.masterGain.gain.setValueAtTime(state.masterVolume / 100, ctx.currentTime);
      runtime.masterGain.connect(ctx.destination);
    }
    runtime.audioLive = true;
    syncAllAudioNodes();
    updateAudioHud();
  }

  function stopAudioEngine() {
    runtime.audioLive = false;
    var ids = Object.keys(runtime.audioNodes);
    for (var i = 0; i < ids.length; i++) {
      destroyAudioNode(ids[i]);
    }
    updateAudioHud();
  }

  function createAudioNodeGraph(node) {
    var ctx = runtime.audioCtx;
    if (!ctx || !runtime.masterGain) return null;

    var buffers = getNoiseBuffers(ctx);
    var metrics = computeSpatialMetrics(node);

    var airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.setValueAtTime(metrics.lpfHz, ctx.currentTime);
    airFilter.Q.setValueAtTime(0.6, ctx.currentTime);

    var panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(metrics.pan, ctx.currentTime);

    var outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    outGain.gain.linearRampToValueAtTime(Math.max(0.0001, metrics.effectiveGain), ctx.currentTime + 0.18);

    airFilter.connect(panner);
    panner.connect(outGain);
    outGain.connect(runtime.masterGain);

    var stopList = [];

    function loopBuffer(buf, filterType, freq, q, level) {
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.playbackRate.value = 0.96 + Math.random() * 0.08;

      var f = ctx.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(freq, ctx.currentTime);
      if (q) f.Q.setValueAtTime(q, ctx.currentTime);

      var g = ctx.createGain();
      g.gain.setValueAtTime(level, ctx.currentTime);

      src.connect(f);
      f.connect(g);
      g.connect(airFilter);
      src.start();
      stopList.push(function () {
        try { src.stop(); } catch (e) {}
        try { src.disconnect(); } catch (e) {}
      });
      return { filter: f, gain: g };
    }

    if (node.soundId === 'rain') {
      loopBuffer(buffers.pink, 'bandpass', 1150, 0.55, 0.42);
      loopBuffer(buffers.white, 'highpass', 2600, 0.4, 0.12);
      loopBuffer(buffers.crackle, 'bandpass', 3200, 1.8, 0.14);
    } else if (node.soundId === 'brown') {
      loopBuffer(buffers.brown, 'lowpass', 280, 0.7, 0.85);
    } else if (node.soundId === 'wind') {
      var windChain = loopBuffer(buffers.pink, 'bandpass', 460, 1.9, 0.48);
      var lfo = ctx.createOscillator();
      var lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
      lfoGain.gain.setValueAtTime(220, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(windChain.filter.frequency);
      lfo.start();
      stopList.push(function () {
        try { lfo.stop(); } catch (e) {}
        try { lfo.disconnect(); } catch (e) {}
      });
    } else if (node.soundId === 'vinyl') {
      loopBuffer(buffers.brown, 'bandpass', 380, 0.8, 0.42);
      loopBuffer(buffers.crackle, 'highpass', 1900, 0.7, 0.24);
    } else if (node.soundId === 'gamma') {
      // Gentle 144Hz & 184Hz low-level binaural/harmonic focus carrier (40Hz beat)
      var freqs = [144, 184];
      for (var i = 0; i < freqs.length; i++) {
        var osc = ctx.createOscillator();
        var og = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i], ctx.currentTime);
        og.gain.setValueAtTime(0.085, ctx.currentTime);
        osc.connect(og);
        og.connect(airFilter);
        osc.start();
        (function (oRef) {
          stopList.push(function () {
            try { oRef.stop(); } catch (e) {}
            try { oRef.disconnect(); } catch (e) {}
          });
        })(osc);
      }
    } else if (node.soundId === 'pad') {
      // Warm fifth harmonic drone (C3 + G3 + D4) with slow breathing LFO
      var chord = [130.81, 196.0, 293.66];
      var padBus = ctx.createGain();
      padBus.gain.setValueAtTime(0.06, ctx.currentTime);
      padBus.connect(airFilter);

      var breath = ctx.createOscillator();
      var breathDepth = ctx.createGain();
      breath.type = 'sine';
      breath.frequency.setValueAtTime(0.09, ctx.currentTime);
      breathDepth.gain.setValueAtTime(0.025, ctx.currentTime);
      breath.connect(breathDepth);
      breathDepth.connect(padBus.gain);
      breath.start();
      stopList.push(function () { try { breath.stop(); } catch (e) {} });

      for (var c = 0; c < chord.length; c++) {
        var po = ctx.createOscillator();
        po.type = c === 0 ? 'triangle' : 'sine';
        po.frequency.setValueAtTime(chord[c], ctx.currentTime);
        var pg = ctx.createGain();
        pg.gain.setValueAtTime(c === 0 ? 0.55 : 0.35, ctx.currentTime);
        po.connect(pg);
        pg.connect(padBus);
        po.start();
        (function (pRef) {
          stopList.push(function () {
            try { pRef.stop(); } catch (e) {}
            try { pRef.disconnect(); } catch (e) {}
          });
        })(po);
      }
    } else if (node.soundId === 'ember') {
      loopBuffer(buffers.brown, 'lowpass', 320, 0.8, 0.62);
      loopBuffer(buffers.crackle, 'bandpass', 2400, 1.4, 0.32);
    }

    return {
      filterNode: airFilter,
      panNode: panner,
      gainNode: outGain,
      stopFns: stopList
    };
  }

  function destroyAudioNode(id) {
    var handle = runtime.audioNodes[id];
    if (!handle) return;
    delete runtime.audioNodes[id];
    try {
      if (runtime.audioCtx) {
        var now = runtime.audioCtx.currentTime;
        handle.gainNode.gain.setTargetAtTime(0.0001, now, 0.04);
      }
    } catch (e) {}
    setTimeout(function () {
      for (var i = 0; i < handle.stopFns.length; i++) {
        handle.stopFns[i]();
      }
      try { handle.gainNode.disconnect(); } catch (e) {}
    }, 120);
  }

  function syncAllAudioNodes() {
    if (!runtime.audioLive || !runtime.audioCtx) return;
    var activeIds = {};
    for (var i = 0; i < state.nodes.length; i++) {
      var n = state.nodes[i];
      activeIds[n.id] = true;
      if (!runtime.audioNodes[n.id]) {
        runtime.audioNodes[n.id] = createAudioNodeGraph(n);
      } else {
        updateAudioNodeParams(n);
      }
    }
    var existing = Object.keys(runtime.audioNodes);
    for (var k = 0; k < existing.length; k++) {
      if (!activeIds[existing[k]]) {
        destroyAudioNode(existing[k]);
      }
    }
  }

  function updateAudioNodeParams(node) {
    var handle = runtime.audioNodes[node.id];
    var ctx = runtime.audioCtx;
    if (!handle || !ctx) return;
    var m = computeSpatialMetrics(node);
    var now = ctx.currentTime;
    handle.panNode.pan.setTargetAtTime(m.pan, now, 0.03);
    handle.filterNode.frequency.setTargetAtTime(m.lpfHz, now, 0.04);
    handle.gainNode.gain.setTargetAtTime(Math.max(0.0001, m.effectiveGain), now, 0.04);
  }

  function updateAudioHud() {
    el.btnAudioPower.setAttribute('aria-pressed', runtime.audioLive ? 'true' : 'false');
    el.iconAudioPower.setAttribute('data-lucide', runtime.audioLive ? 'volume-2' : 'volume-x');
    el.labelAudioPower.textContent = runtime.audioLive ? 'Audio Live' : 'Audio Off';

    if (runtime.audioLive && state.nodes.length > 0) {
      el.stageStatusChip.classList.add('is-live');
      el.stageStatusText.textContent = 'Spatial Engine Live · ' + state.nodes.length + ' active';
    } else if (state.nodes.length === 0) {
      el.stageStatusChip.classList.remove('is-live');
      el.stageStatusText.textContent = 'Empty stage — add a node below';
    } else {
      el.stageStatusChip.classList.remove('is-live');
      el.stageStatusText.textContent = 'Standby — Click Audio Off to start';
    }
    refreshIcons();
  }

  // =========================================================================
  // 2D Spatial Soundstage Canvas Rendering & Interaction
  // =========================================================================
  function resizeCanvas() {
    var rect = el.canvas.parentElement.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    el.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    var w = rect.width;
    var h = rect.height;
    var safeRadius = Math.max(110, Math.min(w * 0.40, h * 0.34));
    runtime.canvasRect = {
      w: w,
      h: h,
      cx: w / 2,
      cy: h / 2,
      radius: safeRadius
    };
    drawStage();
  }

  function stageToPixel(x, y) {
    var c = runtime.canvasRect;
    return {
      px: c.cx + x * c.radius,
      py: c.cy + y * c.radius
    };
  }

  function pixelToStage(px, py) {
    var c = runtime.canvasRect;
    var nx = (px - c.cx) / c.radius;
    var ny = (py - c.cy) / c.radius;
    var mag = Math.hypot(nx, ny);
    if (mag > 0.95) {
      nx = (nx / mag) * 0.95;
      ny = (ny / mag) * 0.95;
    }
    return { x: nx, y: ny };
  }

  function hitTestNode(px, py) {
    for (var i = state.nodes.length - 1; i >= 0; i--) {
      var n = state.nodes[i];
      var pt = stageToPixel(n.x, n.y);
      var hitR = 26;
      if (Math.hypot(px - pt.px, py - pt.py) <= hitR) {
        return n;
      }
    }
    return null;
  }

  function drawStage() {
    var ctx = el.canvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var c = runtime.canvasRect;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, c.w, c.h);

    var gridColor = getCssVar('--bg-grid', 'rgba(15,118,110,0.08)');
    var ringColor = getCssVar('--bg-ring', 'rgba(17,24,22,0.09)');
    var textSubtle = getCssVar('--text-subtle', '#64756f');
    var accent = getCssVar('--accent', '#0f766e');
    var surface = getCssVar('--surface', '#ffffff');
    var ink = getCssVar('--text', '#111816');

    // Subtle architectural dot/line grid
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    var step = 44;
    var offsetX = c.cx % step;
    var offsetY = c.cy % step;
    ctx.beginPath();
    for (var gx = offsetX; gx < c.w; gx += step) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, c.h);
    }
    for (var gy = offsetY; gy < c.h; gy += step) {
      ctx.moveTo(0, gy);
      ctx.lineTo(c.w, gy);
    }
    ctx.stroke();

    // Concentric acoustic distance rings
    var rings = [0.25, 0.5, 0.75, 1.0];
    for (var r = 0; r < rings.length; r++) {
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, c.radius * rings[r], 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = rings[r] === 1.0 ? 1.4 : 1;
      if (rings[r] < 1.0) ctx.setLineDash([4, 5]);
      else ctx.setLineDash([]);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Polar crosshairs
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.cx - c.radius - 14, c.cy);
    ctx.lineTo(c.cx + c.radius + 14, c.cy);
    ctx.moveTo(c.cx, c.cy - c.radius - 14);
    ctx.lineTo(c.cx, c.cy + c.radius + 14);
    ctx.stroke();

    // Cardinal direction labels
    ctx.fillStyle = textSubtle;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FRONT 0°', c.cx, c.cy - c.radius - 24);
    ctx.fillText('REAR 180°', c.cx, c.cy + c.radius + 24);
    ctx.textAlign = 'right';
    ctx.fillText('L -90°', c.cx - c.radius - 20, c.cy);
    ctx.textAlign = 'left';
    ctx.fillText('R +90°', c.cx + c.radius + 20, c.cy);

    // Center Listener Pulse when live
    if (runtime.audioLive && !runtime.reducedMotion && state.nodes.length > 0) {
      var pulsePhase = (runtime.animTime * 0.45) % 1;
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, 16 + pulsePhase * 28, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = (1 - pulsePhase) * 0.35;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Center Listener Headphone / Origin Icon
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = runtime.audioLive ? accent : ringColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = runtime.audioLive ? accent : textSubtle;
    ctx.fill();

    // Draw acoustic rays & sound nodes
    for (var i = 0; i < state.nodes.length; i++) {
      var node = state.nodes[i];
      var meta = getSoundMeta(node.soundId);
      if (!meta) continue;
      var color = getNodeColor(meta);
      var pt = stageToPixel(node.x, node.y);
      var metrics = computeSpatialMetrics(node);
      var isSelected = node.id === state.selectedNodeId;
      var isHovered = node.id === runtime.hoveredNodeId;

      // Connection ray
      ctx.beginPath();
      ctx.moveTo(c.cx, c.cy);
      ctx.lineTo(pt.px, pt.py);
      ctx.strokeStyle = color;
      ctx.globalAlpha = node.muted ? 0.16 : 0.25 + 0.35 * (1 - metrics.dist);
      ctx.lineWidth = isSelected ? 2 : 1.25;
      if (node.muted) ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Animated wave halo around active unmuted nodes
      var nodeRadius = 15 + node.gain * 8;
      if (runtime.audioLive && !node.muted && !runtime.reducedMotion) {
        var wave = (runtime.animTime * 0.65 + i * 0.33) % 1;
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, nodeRadius + wave * 18, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.globalAlpha = (1 - wave) * 0.42 * node.gain;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Selection ring
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, nodeRadius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected ? ink : color;
        ctx.globalAlpha = isSelected ? 0.8 : 0.45;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Node fill body
      ctx.beginPath();
      ctx.arc(pt.px, pt.py, nodeRadius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = node.muted ? 0.32 : 0.9;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Surface spacer ring
      ctx.beginPath();
      ctx.arc(pt.px, pt.py, nodeRadius, 0, Math.PI * 2);
      ctx.strokeStyle = surface;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Label pill below node
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      var labelText = meta.short + (node.muted ? ' (Muted)' : '');
      ctx.fillStyle = ink;
      ctx.fillText(labelText, pt.px, pt.py + nodeRadius + 8);
    }

    ctx.restore();
  }

  function startAnimationLoop() {
    if (runtime.animFrame) return;
    var last = performance.now();
    function tick(now) {
      var dt = (now - last) / 1000;
      last = now;
      if (runtime.audioLive && !runtime.reducedMotion) {
        runtime.animTime += dt;
        drawStage();
      }
      runtime.animFrame = window.requestAnimationFrame(tick);
    }
    runtime.animFrame = window.requestAnimationFrame(tick);
  }

  // =========================================================================
  // Node Operations, Inspector & Dock
  // =========================================================================
  function renderSoundPalette() {
    el.soundPaletteList.innerHTML = '';
    for (var i = 0; i < SOUND_CATALOG.length; i++) {
      var meta = SOUND_CATALOG[i];
      var activeNode = findNodeBySoundId(meta.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sound-pill' + (activeNode ? ' is-active' : '');
      btn.setAttribute('aria-pressed', activeNode ? 'true' : 'false');
      btn.setAttribute('data-sound-id', meta.id);

      var dot = document.createElement('span');
      dot.className = 'pill-dot';
      dot.style.backgroundColor = getNodeColor(meta);

      var label = document.createElement('span');
      label.textContent = meta.name;

      btn.appendChild(dot);
      btn.appendChild(label);

      (function (soundMeta) {
        btn.addEventListener('click', function () {
          toggleSoundNode(soundMeta.id);
        });
      })(meta);

      el.soundPaletteList.appendChild(btn);
    }
  }

  function findNodeBySoundId(soundId) {
    for (var i = 0; i < state.nodes.length; i++) {
      if (state.nodes[i].soundId === soundId) return state.nodes[i];
    }
    return null;
  }

  function toggleSoundNode(soundId) {
    var existing = findNodeBySoundId(soundId);
    var meta = getSoundMeta(soundId);
    if (!meta) return;

    if (existing) {
      removeNode(existing.id);
      playSfx('click');
    } else {
      var newNode = {
        id: 'n_' + soundId + '_' + Date.now().toString(36),
        soundId: soundId,
        x: meta.defaultPos.x,
        y: meta.defaultPos.y,
        gain: 0.65,
        muted: false
      };
      state.nodes.push(newNode);
      state.selectedNodeId = newNode.id;
      state.activePreset = '';
      playSfx('toggle');
      saveState();
      syncAllAudioNodes();
      renderAllStageUi();
    }
  }

  function removeNode(id) {
    var next = [];
    for (var i = 0; i < state.nodes.length; i++) {
      if (state.nodes[i].id !== id) next.push(state.nodes[i]);
    }
    state.nodes = next;
    if (state.selectedNodeId === id) {
      state.selectedNodeId = state.nodes.length ? state.nodes[0].id : null;
    }
    state.activePreset = '';
    destroyAudioNode(id);
    saveState();
    renderAllStageUi();
  }

  function applyPreset(presetKey) {
    var preset = PRESETS[presetKey];
    if (!preset) return;
    var existingIds = Object.keys(runtime.audioNodes);
    for (var i = 0; i < existingIds.length; i++) {
      destroyAudioNode(existingIds[i]);
    }
    state.nodes = [];
    for (var j = 0; j < preset.nodes.length; j++) {
      var tpl = preset.nodes[j];
      state.nodes.push({
        id: 'n_' + tpl.soundId,
        soundId: tpl.soundId,
        x: tpl.x,
        y: tpl.y,
        gain: tpl.gain,
        muted: Boolean(tpl.muted)
      });
    }
    state.activePreset = presetKey;
    state.selectedNodeId = state.nodes.length ? state.nodes[0].id : null;
    saveState();
    syncAllAudioNodes();
    renderAllStageUi();
    playSfx('toggle');
    showToast('Loaded preset: ' + preset.label);
  }

  function updatePresetChips() {
    for (var i = 0; i < el.presetChips.length; i++) {
      var chip = el.presetChips[i];
      var key = chip.getAttribute('data-preset');
      chip.classList.toggle('is-active', key === state.activePreset);
    }
  }

  function updateInspector() {
    var node = getNodeById(state.selectedNodeId);
    if (!node) {
      el.nodeInspector.hidden = true;
      el.stageCoordReadout.textContent = 'AZ 0° · DIST 0.00';
      return;
    }
    var meta = getSoundMeta(node.soundId);
    if (!meta) {
      el.nodeInspector.hidden = true;
      return;
    }

    var m = computeSpatialMetrics(node);
    var azLabel = m.azDeg === 0 ? '0° C' : (m.azDeg < 0 ? Math.abs(m.azDeg) + '° L' : m.azDeg + '° R');
    var distPct = Math.round(m.dist * 100) + '%';
    var lpfLabel = m.lpfHz >= 1000 ? (m.lpfHz / 1000).toFixed(1) + ' kHz' : m.lpfHz + ' Hz';

    el.nodeInspector.hidden = false;
    el.inspSwatch.style.backgroundColor = getNodeColor(meta);
    el.inspName.textContent = meta.name;
    el.inspPan.textContent = azLabel;
    el.inspDist.textContent = distPct;
    el.inspLpf.textContent = lpfLabel;

    var gainPct = Math.round(node.gain * 100);
    el.inspGainSlider.value = String(gainPct);
    el.inspGainVal.textContent = gainPct + '%';

    el.btnInspMute.setAttribute('aria-pressed', node.muted ? 'true' : 'false');
    var muteSpan = el.btnInspMute.querySelector('span');
    var muteIcon = el.btnInspMute.querySelector('i, svg');
    if (muteSpan) muteSpan.textContent = node.muted ? 'Unmute' : 'Mute';
    if (muteIcon) muteIcon.setAttribute('data-lucide', node.muted ? 'volume-2' : 'volume-x');

    el.stageCoordReadout.textContent = 'AZ ' + m.azDeg + '° · DIST ' + m.dist.toFixed(2);
    refreshIcons();
  }

  function renderAllStageUi() {
    el.stageEmpty.hidden = state.nodes.length > 0;
    renderSoundPalette();
    updatePresetChips();
    updateInspector();
    updateAudioHud();
    drawStage();
  }

  // =========================================================================
  // Focus Chronometer & Session Logging
  // =========================================================================
  function getModeMinutes(mode) {
    if (mode === 'short') return 5;
    if (mode === 'long') return 15;
    return state.focusMins;
  }

  function setTimerMode(mode, resetClock) {
    state.timerMode = mode;
    for (var i = 0; i < el.modeTabs.length; i++) {
      var tab = el.modeTabs[i];
      var active = tab.getAttribute('data-mode') === mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    if (resetClock) {
      pauseTimer();
      var mins = getModeMinutes(mode);
      runtime.initialModeSec = mins * 60;
      runtime.remainingSec = runtime.initialModeSec;
      renderTimerDisplay();
    }
    saveState();
  }

  function renderTimerDisplay() {
    var mins = Math.floor(runtime.remainingSec / 60);
    var secs = runtime.remainingSec % 60;
    var formatted = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    el.timerDisplay.textContent = formatted;
    if (runtime.timerRunning) {
      document.title = formatted + ' — Spatial Focus Studio';
    } else {
      document.title = 'Spatial Focus Studio — 2D Acoustic Soundstage & Deep Work Chronometer';
    }
  }

  function startTimer() {
    if (runtime.timerRunning) return;
    runtime.timerRunning = true;
    updateTimerButton();
    renderTimerDisplay();
    runtime.timerInterval = window.setInterval(function () {
      if (runtime.remainingSec > 0) {
        runtime.remainingSec -= 1;
        renderTimerDisplay();
      } else {
        completeCurrentTimer(true);
      }
    }, 1000);
    playSfx('toggle');
  }

  function pauseTimer() {
    runtime.timerRunning = false;
    if (runtime.timerInterval) {
      window.clearInterval(runtime.timerInterval);
      runtime.timerInterval = null;
    }
    updateTimerButton();
    renderTimerDisplay();
  }

  function updateTimerButton() {
    var icon = el.btnTimerToggle.querySelector('i, svg');
    var label = el.btnTimerToggle.querySelector('span');
    if (icon) icon.setAttribute('data-lucide', runtime.timerRunning ? 'pause' : 'play');
    if (label) label.textContent = runtime.timerRunning ? 'Pause' : 'Start';
    refreshIcons();
  }

  function completeCurrentTimer(autoCompleted) {
    pauseTimer();
    var elapsedSec = runtime.initialModeSec - runtime.remainingSec;
    var minsToLog;
    if (autoCompleted) {
      minsToLog = Math.round(runtime.initialModeSec / 60);
    } else {
      minsToLog = elapsedSec >= 60 ? Math.round(elapsedSec / 60) : Math.round(runtime.initialModeSec / 60);
    }

    if (state.timerMode === 'focus') {
      var presetLabel = PRESETS[state.activePreset] ? PRESETS[state.activePreset].label : 'Custom Stage';
      var taskTitle = (el.activeTaskInput.value || '').trim() || 'Deep Focus Block';
      state.sessions.unshift({
        id: 'sess_' + Date.now().toString(36),
        timestamp: new Date().toISOString(),
        task: taskTitle,
        category: state.taskCategory,
        preset: presetLabel,
        durationMins: Math.max(1, minsToLog)
      });
      saveState();
      updateSessionBadge();
      if (!el.analyticsDrawer.hidden) renderAnalytics();
      showToast('Logged ' + minsToLog + 'm focus block: ' + taskTitle);
    } else {
      showToast((state.timerMode === 'short' ? 'Short' : 'Long') + ' break finished. Ready for focus.');
    }

    playSfx('complete');
    runtime.remainingSec = getModeMinutes(state.timerMode) * 60;
    runtime.initialModeSec = runtime.remainingSec;
    renderTimerDisplay();
  }

  function updateSessionBadge() {
    el.sessionCountBadge.textContent = String(state.sessions.length);
  }

  // =========================================================================
  // Analytics, SVG Stacked Bar Chart & Table Twin (Dataviz Compliant)
  // =========================================================================
  function openAnalyticsDrawer() {
    el.drawerBackdrop.hidden = false;
    el.analyticsDrawer.hidden = false;
    el.btnOpenAnalytics.setAttribute('aria-expanded', 'true');
    renderAnalytics();
    el.btnCloseAnalytics.focus();
  }

  function closeAnalyticsDrawer() {
    el.analyticsDrawer.hidden = true;
    el.drawerBackdrop.hidden = true;
    el.btnOpenAnalytics.setAttribute('aria-expanded', 'false');
    el.vizTooltip.hidden = true;
  }

  function buildDailyBuckets(daysCount) {
    var now = new Date();
    var buckets = [];
    var map = {};
    for (var i = daysCount - 1; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var key = toLocalDateKey(d);
      var entry = {
        key: key,
        labelShort: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        dayTick: daysCount <= 7
          ? d.toLocaleDateString('en-US', { weekday: 'short' })
          : d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }),
        totals: { 'Deep Work': 0, 'Creative': 0, 'Study': 0, 'Admin': 0 },
        sum: 0
      };
      buckets.push(entry);
      map[key] = entry;
    }

    for (var s = 0; s < state.sessions.length; s++) {
      var sess = state.sessions[s];
      var dt = new Date(sess.timestamp);
      if (isNaN(dt.getTime())) continue;
      var k = toLocalDateKey(dt);
      if (map[k]) {
        map[k].totals[sess.category] = (map[k].totals[sess.category] || 0) + sess.durationMins;
        map[k].sum += sess.durationMins;
      }
    }
    return buckets;
  }

  function computeStreakDays() {
    var daySums = {};
    for (var i = 0; i < state.sessions.length; i++) {
      var dt = new Date(state.sessions[i].timestamp);
      if (isNaN(dt.getTime())) continue;
      var k = toLocalDateKey(dt);
      daySums[k] = (daySums[k] || 0) + state.sessions[i].durationMins;
    }
    var streak = 0;
    var now = new Date();
    for (var d = 0; d < 365; d++) {
      var checkDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d);
      var key = toLocalDateKey(checkDate);
      if ((daySums[key] || 0) > 0) {
        streak++;
      } else if (d === 0) {
        // Allow today to still be in progress if yesterday had sessions
        continue;
      } else {
        break;
      }
    }
    return streak;
  }

  function renderAnalytics() {
    var totalMins = 0;
    var catTotals = { 'Deep Work': 0, 'Creative': 0, 'Study': 0, 'Admin': 0 };
    var activeDaysSet = {};
    for (var i = 0; i < state.sessions.length; i++) {
      var s = state.sessions[i];
      totalMins += s.durationMins;
      catTotals[s.category] = (catTotals[s.category] || 0) + s.durationMins;
      var dt = new Date(s.timestamp);
      if (!isNaN(dt.getTime())) activeDaysSet[toLocalDateKey(dt)] = true;
    }
    var activeDays = Object.keys(activeDaysSet).length;
    var avgPerDay = activeDays ? Math.round(totalMins / activeDays) : 0;

    var topCat = '—';
    var topVal = 0;
    for (var c = 0; c < CATEGORIES.length; c++) {
      var cname = CATEGORIES[c].name;
      if (catTotals[cname] > topVal) {
        topVal = catTotals[cname];
        topCat = cname;
      }
    }

    el.metricTotalMins.textContent = formatNumber(totalMins) + ' min';
    el.metricDailyAvg.textContent = formatNumber(avgPerDay) + ' min avg / active day';
    el.metricSessions.textContent = formatNumber(state.sessions.length);
    el.metricTopCat.textContent = 'Top: ' + topCat;
    el.metricStreak.textContent = computeStreakDays() + ' d';

    var buckets = buildDailyBuckets(runtime.vizRange);
    renderLegend();
    renderStackedSvgChart(buckets);
    renderVizTable(buckets);
    renderSessionLogTable();
  }

  function renderLegend() {
    el.vizLegend.innerHTML = '';
    for (var i = 0; i < CATEGORIES.length; i++) {
      var cat = CATEGORIES[i];
      var item = document.createElement('span');
      item.className = 'legend-item';

      var swatch = document.createElement('span');
      swatch.className = 'legend-swatch';
      swatch.style.backgroundColor = getCssVar(cat.varName, '#257de0');

      var txt = document.createElement('span');
      txt.textContent = cat.name;

      item.appendChild(swatch);
      item.appendChild(txt);
      el.vizLegend.appendChild(item);
    }
  }

  function renderStackedSvgChart(buckets) {
    var svg = el.focusChartSvg;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var ns = 'http://www.w3.org/2000/svg';
    var width = Math.max(520, buckets.length * (runtime.vizRange === 30 ? 22 : 42) + 84);
    var height = 240;
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.style.minWidth = width + 'px';

    var pad = { top: 22, right: 66, bottom: 32, left: 42 };
    var plotW = width - pad.left - pad.right;
    var plotH = height - pad.top - pad.bottom;

    var maxSum = DAILY_TARGET_MINS;
    for (var i = 0; i < buckets.length; i++) {
      if (buckets[i].sum > maxSum) maxSum = buckets[i].sum;
    }
    var yMax = Math.ceil((maxSum * 1.15) / 30) * 30;
    if (yMax < 120) yMax = 120;

    var gridColor = getCssVar('--viz-grid', '#e7e7e7');
    var axisColor = getCssVar('--viz-axis', '#c2c2c2');
    var inkMuted = getCssVar('--viz-ink-muted', '#666666');
    var ink = getCssVar('--viz-ink', '#191919');
    var surface = getCssVar('--viz-surface', '#ffffff');

    function yPos(val) {
      return pad.top + plotH - (val / yMax) * plotH;
    }

    // Horizontal hairline gridlines
    var tickCount = 4;
    for (var t = 0; t <= tickCount; t++) {
      var val = Math.round((yMax / tickCount) * t);
      var y = yPos(val);
      var line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', pad.left);
      line.setAttribute('x2', width - pad.right);
      line.setAttribute('y1', y);
      line.setAttribute('y2', y);
      line.setAttribute('stroke', t === 0 ? axisColor : gridColor);
      line.setAttribute('stroke-width', '1');
      svg.appendChild(line);

      var lbl = document.createElementNS(ns, 'text');
      lbl.setAttribute('x', pad.left - 8);
      lbl.setAttribute('y', y + 4);
      lbl.setAttribute('text-anchor', 'end');
      lbl.setAttribute('fill', inkMuted);
      lbl.setAttribute('font-size', '11');
      lbl.setAttribute('font-family', '"JetBrains Mono", monospace');
      lbl.textContent = String(val);
      svg.appendChild(lbl);
    }

    // Bars (capped <= 24px wide, 2px surface gap between segments, 4px rounded top data-end)
    var slotW = plotW / buckets.length;
    var barW = Math.min(22, Math.max(8, Math.floor(slotW * 0.56)));
    var gapPx = 2;

    for (var b = 0; b < buckets.length; b++) {
      var bucket = buckets[b];
      var x = pad.left + b * slotW + (slotW - barW) / 2;

      // Determine non-zero segments bottom-up
      var activeSegs = [];
      for (var c = 0; c < CATEGORIES.length; c++) {
        var cName = CATEGORIES[c].name;
        var cVal = bucket.totals[cName] || 0;
        if (cVal > 0) {
          activeSegs.push({
            name: cName,
            val: cVal,
            color: getCssVar(CATEGORIES[c].varName, '#257de0')
          });
        }
      }

      var curBottom = yPos(0);
      for (var sIdx = 0; sIdx < activeSegs.length; sIdx++) {
        var seg = activeSegs[sIdx];
        var segH = (seg.val / yMax) * plotH;
        var gapOffset = sIdx > 0 ? gapPx : 0;
        var drawH = Math.max(2, segH - gapOffset);
        var segTop = curBottom - gapOffset - drawH;
        var isTopSeg = sIdx === activeSegs.length - 1;

        var shape;
        if (isTopSeg) {
          var r = Math.min(4, barW / 2, drawH / 2);
          var dPath = [
            'M', x, segTop + drawH,
            'L', x, segTop + r,
            'Q', x, segTop, x + r, segTop,
            'L', x + barW - r, segTop,
            'Q', x + barW, segTop, x + barW, segTop + r,
            'L', x + barW, segTop + drawH,
            'Z'
          ].join(' ');
          shape = document.createElementNS(ns, 'path');
          shape.setAttribute('d', dPath);
        } else {
          shape = document.createElementNS(ns, 'rect');
          shape.setAttribute('x', x);
          shape.setAttribute('y', segTop);
          shape.setAttribute('width', barW);
          shape.setAttribute('height', drawH);
        }
        shape.setAttribute('fill', seg.color);
        svg.appendChild(shape);
        curBottom = segTop;
      }

      // X-axis tick (skip intermediate labels cleanly on 30D)
      var showTick = runtime.vizRange <= 14 || b % 5 === 0 || b === buckets.length - 1;
      if (showTick) {
        var xLbl = document.createElementNS(ns, 'text');
        xLbl.setAttribute('x', x + barW / 2);
        xLbl.setAttribute('y', height - 10);
        xLbl.setAttribute('text-anchor', 'middle');
        xLbl.setAttribute('fill', inkMuted);
        xLbl.setAttribute('font-size', '11');
        xLbl.textContent = bucket.dayTick;
        svg.appendChild(xLbl);
      }

      // Generous invisible interactive hit column (hover + keyboard focus)
      var hit = document.createElementNS(ns, 'rect');
      hit.setAttribute('x', pad.left + b * slotW);
      hit.setAttribute('y', pad.top);
      hit.setAttribute('width', slotW);
      hit.setAttribute('height', plotH);
      hit.setAttribute('fill', 'transparent');
      hit.setAttribute('tabindex', '0');
      hit.setAttribute('role', 'button');
      hit.setAttribute('aria-label', bucket.labelShort + ': ' + bucket.sum + ' minutes total');
      hit.style.cursor = 'pointer';

      (function (bData, hitEl, centerX) {
        hitEl.addEventListener('pointerenter', function () {
          showVizTooltip(bData, centerX, svg);
        });
        hitEl.addEventListener('focus', function () {
          showVizTooltip(bData, centerX, svg);
        });
        hitEl.addEventListener('pointerleave', function () {
          el.vizTooltip.hidden = true;
        });
        hitEl.addEventListener('blur', function () {
          el.vizTooltip.hidden = true;
        });
      })(bucket, hit, x + barW / 2);

      svg.appendChild(hit);
    }

    // 90m Target Dashed Reference Line (over bars, in secondary text ink)
    var targetY = yPos(DAILY_TARGET_MINS);
    var refLine = document.createElementNS(ns, 'line');
    refLine.setAttribute('x1', pad.left);
    refLine.setAttribute('x2', width - pad.right);
    refLine.setAttribute('y1', targetY);
    refLine.setAttribute('y2', targetY);
    refLine.setAttribute('stroke', inkMuted);
    refLine.setAttribute('stroke-width', '1.5');
    refLine.setAttribute('stroke-dasharray', '6 4');
    refLine.setAttribute('pointer-events', 'none');
    svg.appendChild(refLine);

    var refText = document.createElementNS(ns, 'text');
    refText.setAttribute('x', width - pad.right + 6);
    refText.setAttribute('y', targetY + 4);
    refText.setAttribute('fill', ink);
    refText.setAttribute('font-size', '11');
    refText.setAttribute('font-weight', '600');
    refText.textContent = 'Target 90m';
    svg.appendChild(refText);
  }

  function showVizTooltip(bucket, svgX, svgEl) {
    el.vizTooltip.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'viz-tooltip-head';
    head.textContent = bucket.labelShort + ' · ' + bucket.sum + ' min';
    el.vizTooltip.appendChild(head);

    for (var i = 0; i < CATEGORIES.length; i++) {
      var cat = CATEGORIES[i];
      var val = bucket.totals[cat.name] || 0;
      if (val === 0) continue;

      var row = document.createElement('div');
      row.className = 'viz-tooltip-row';

      var nameWrap = document.createElement('span');
      nameWrap.className = 'viz-tooltip-name';

      // Line key per dataviz spec
      var stroke = document.createElement('span');
      stroke.style.display = 'inline-block';
      stroke.style.width = '10px';
      stroke.style.height = '2.5px';
      stroke.style.borderRadius = '2px';
      stroke.style.backgroundColor = getCssVar(cat.varName, '#257de0');

      var catLabel = document.createElement('span');
      catLabel.textContent = cat.name;

      nameWrap.appendChild(stroke);
      nameWrap.appendChild(catLabel);

      var valEl = document.createElement('strong');
      valEl.className = 'tabular-nums';
      valEl.textContent = val + 'm';

      row.appendChild(nameWrap);
      row.appendChild(valEl);
      el.vizTooltip.appendChild(row);
    }

    if (bucket.sum === 0) {
      var emptyRow = document.createElement('div');
      emptyRow.style.color = 'var(--text-muted)';
      emptyRow.textContent = 'No sessions logged';
      el.vizTooltip.appendChild(emptyRow);
    }

    el.vizTooltip.hidden = false;
    var stageRect = el.vizChartWrap.getBoundingClientRect();
    var svgRect = svgEl.getBoundingClientRect();
    var viewBox = svgEl.viewBox.baseVal;
    var scale = viewBox.width ? svgRect.width / viewBox.width : 1;
    var leftPx = (svgRect.left - stageRect.left) + svgX * scale;
    var tipW = el.vizTooltip.offsetWidth || 160;
    var clampedLeft = clamp(leftPx - tipW / 2, 8, Math.max(8, stageRect.width - tipW - 8));
    el.vizTooltip.style.left = clampedLeft + 'px';
    el.vizTooltip.style.top = '8px';
  }

  function renderVizTable(buckets) {
    el.vizTableTbody.innerHTML = '';
    for (var i = buckets.length - 1; i >= 0; i--) {
      var b = buckets[i];
      var tr = document.createElement('tr');

      var tdDate = document.createElement('td');
      tdDate.textContent = b.labelShort;
      tr.appendChild(tdDate);

      for (var c = 0; c < CATEGORIES.length; c++) {
        var td = document.createElement('td');
        td.className = 'num';
        td.textContent = String(b.totals[CATEGORIES[c].name] || 0) + 'm';
        tr.appendChild(td);
      }

      var tdTot = document.createElement('td');
      tdTot.className = 'num';
      var strong = document.createElement('strong');
      strong.textContent = String(b.sum) + 'm';
      tdTot.appendChild(strong);
      tr.appendChild(tdTot);

      el.vizTableTbody.appendChild(tr);
    }
  }

  function renderSessionLogTable() {
    var query = (el.logSearchInput.value || '').trim().toLowerCase();
    var catFilter = el.logCatFilter.value;

    var filtered = [];
    for (var i = 0; i < state.sessions.length; i++) {
      var s = state.sessions[i];
      if (catFilter !== 'ALL' && s.category !== catFilter) continue;
      if (query && s.task.toLowerCase().indexOf(query) === -1 && s.preset.toLowerCase().indexOf(query) === -1) {
        continue;
      }
      filtered.push(s);
    }

    el.sessionLogTbody.innerHTML = '';
    el.logEmptyState.hidden = filtered.length > 0;

    for (var j = 0; j < filtered.length; j++) {
      var item = filtered[j];
      var tr = document.createElement('tr');

      var dt = new Date(item.timestamp);
      var dateStr = isNaN(dt.getTime())
        ? '—'
        : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' +
          dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

      var tdDate = document.createElement('td');
      tdDate.className = 'tabular-nums';
      tdDate.textContent = dateStr;

      var tdTask = document.createElement('td');
      tdTask.textContent = item.task;

      var tdCat = document.createElement('td');
      var badge = document.createElement('span');
      badge.className = 'cat-badge';
      var dot = document.createElement('span');
      dot.className = 'cat-dot';
      dot.style.backgroundColor = getCategoryColor(item.category);
      var catTxt = document.createElement('span');
      catTxt.textContent = item.category;
      badge.appendChild(dot);
      badge.appendChild(catTxt);
      tdCat.appendChild(badge);

      var tdPreset = document.createElement('td');
      tdPreset.textContent = item.preset;

      var tdDur = document.createElement('td');
      tdDur.className = 'num';
      tdDur.textContent = item.durationMins + ' min';

      var tdAct = document.createElement('td');
      tdAct.className = 'action-col';
      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-icon btn-xs';
      delBtn.setAttribute('aria-label', 'Delete session ' + item.task);
      delBtn.innerHTML = '<i data-lucide="trash-2"></i>';
      (function (sessId) {
        delBtn.addEventListener('click', function () {
          deleteSession(sessId);
        });
      })(item.id);
      tdAct.appendChild(delBtn);

      tr.appendChild(tdDate);
      tr.appendChild(tdTask);
      tr.appendChild(tdCat);
      tr.appendChild(tdPreset);
      tr.appendChild(tdDur);
      tr.appendChild(tdAct);
      el.sessionLogTbody.appendChild(tr);
    }
    refreshIcons();
  }

  function getCategoryColor(catName) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].name === catName) {
        return getCssVar(CATEGORIES[i].varName, '#257de0');
      }
    }
    return getCssVar('--accent', '#0f766e');
  }

  function deleteSession(id) {
    var next = [];
    for (var i = 0; i < state.sessions.length; i++) {
      if (state.sessions[i].id !== id) next.push(state.sessions[i]);
    }
    state.sessions = next;
    saveState();
    updateSessionBadge();
    renderAnalytics();
    playSfx('click');
    showToast('Session removed from log.');
  }

  // =========================================================================
  // Export (CSV with UTF-8 BOM, Print/PDF, JSON Backup & Import)
  // =========================================================================
  function csvCell(val) {
    var s = String(val == null ? '' : val);
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function triggerDownload(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 800);
  }

  function exportCsv() {
    if (state.sessions.length === 0) {
      playSfx('warn');
      showToast('No sessions to export yet.');
      return;
    }
    var lines = ['Date,Time,Task,Category,Soundstage Preset,Duration (min)'];
    for (var i = 0; i < state.sessions.length; i++) {
      var s = state.sessions[i];
      var dt = new Date(s.timestamp);
      var datePart = isNaN(dt.getTime()) ? '' : toLocalDateKey(dt);
      var timePart = isNaN(dt.getTime())
        ? ''
        : dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      lines.push([
        csvCell(datePart),
        csvCell(timePart),
        csvCell(s.task),
        csvCell(s.category),
        csvCell(s.preset),
        csvCell(s.durationMins)
      ].join(','));
    }
    var bom = '\uFEFF';
    var stamp = toLocalDateKey(new Date());
    triggerDownload('spatial-focus-sessions-' + stamp + '.csv', bom + lines.join('\r\n'), 'text/csv;charset=utf-8;');
    playSfx('click');
    showToast('Exported ' + state.sessions.length + ' sessions to CSV.');
  }

  function exportJsonBackup() {
    var payload = {
      app: 'Spatial Focus Studio',
      exportedAt: new Date().toISOString(),
      state: state
    };
    var stamp = toLocalDateKey(new Date());
    triggerDownload('spatial-focus-backup-' + stamp + '.json', JSON.stringify(payload, null, 2), 'application/json');
    playSfx('click');
    showToast('Downloaded JSON studio backup.');
  }

  function importJsonBackup(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var parsed = JSON.parse(String(ev.target.result || ''));
        var incoming = parsed && parsed.state ? parsed.state : parsed;
        if (!incoming || !Array.isArray(incoming.sessions)) {
          throw new Error('Invalid backup structure');
        }
        state.sessions = sanitizeSessions(incoming.sessions);
        if (Array.isArray(incoming.nodes)) {
          state.nodes = sanitizeNodes(incoming.nodes);
          state.selectedNodeId = state.nodes.length ? state.nodes[0].id : null;
        }
        if (typeof incoming.taskName === 'string') {
          state.taskName = incoming.taskName;
          el.activeTaskInput.value = state.taskName;
        }
        if (isValidCategory(incoming.taskCategory)) {
          state.taskCategory = incoming.taskCategory;
          el.activeCategorySelect.value = state.taskCategory;
        }
        saveState();
        syncAllAudioNodes();
        renderAllStageUi();
        updateSessionBadge();
        renderAnalytics();
        playSfx('complete');
        showToast('Imported ' + state.sessions.length + ' focus sessions.');
      } catch (err) {
        playSfx('warn');
        showToast('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
  }

  // =========================================================================
  // Non-Blocking Confirmation Modal & Toasts
  // =========================================================================
  function openConfirmModal(title, message, onConfirm) {
    el.confirmTitle.textContent = title;
    el.confirmMessage.textContent = message;
    runtime.confirmCallback = onConfirm;
    el.confirmModal.hidden = false;
    el.btnConfirmOk.focus();
  }

  function closeConfirmModal() {
    el.confirmModal.hidden = true;
    runtime.confirmCallback = null;
  }

  function showToast(message) {
    var item = document.createElement('div');
    item.className = 'toast-item';
    item.textContent = message;
    el.toastStack.appendChild(item);
    setTimeout(function () {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 3200);
  }

  // =========================================================================
  // Event Binding
  // =========================================================================
  function bindEvents() {
    // Top HUD
    el.btnThemeToggle.addEventListener('click', function () {
      var currentlyDark = isDarkActive();
      state.theme = currentlyDark ? 'light' : 'dark';
      saveState();
      applyTheme();
      playSfx('click');
    });

    el.btnSfxToggle.addEventListener('click', function () {
      state.sfxEnabled = !state.sfxEnabled;
      saveState();
      el.btnSfxToggle.setAttribute('aria-pressed', state.sfxEnabled ? 'true' : 'false');
      el.iconSfx.setAttribute('data-lucide', state.sfxEnabled ? 'bell' : 'bell-off');
      refreshIcons();
      if (state.sfxEnabled) playSfx('toggle');
      showToast(state.sfxEnabled ? 'UI sound effects enabled' : 'UI sound effects muted');
    });

    el.btnAudioPower.addEventListener('click', function () {
      if (runtime.audioLive) {
        stopAudioEngine();
        playSfx('click');
      } else {
        startAudioEngine();
        playSfx('toggle');
      }
    });

    // Chronometer
    for (var i = 0; i < el.modeTabs.length; i++) {
      (function (tab) {
        tab.addEventListener('click', function () {
          setTimerMode(tab.getAttribute('data-mode'), true);
          playSfx('click');
        });
      })(el.modeTabs[i]);
    }

    el.btnTimerToggle.addEventListener('click', function () {
      if (runtime.timerRunning) {
        pauseTimer();
        playSfx('click');
      } else {
        startTimer();
      }
    });

    el.btnTimerReset.addEventListener('click', function () {
      pauseTimer();
      runtime.remainingSec = getModeMinutes(state.timerMode) * 60;
      runtime.initialModeSec = runtime.remainingSec;
      renderTimerDisplay();
      playSfx('click');
    });

    el.btnTimerComplete.addEventListener('click', function () {
      completeCurrentTimer(false);
    });

    // Task & Presets
    el.btnCollapseTask.addEventListener('click', function () {
      var collapsed = !el.taskPanelBody.hidden;
      el.taskPanelBody.hidden = collapsed;
      el.btnCollapseTask.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      var ic = el.btnCollapseTask.querySelector('i, svg');
      if (ic) ic.setAttribute('data-lucide', collapsed ? 'chevron-down' : 'chevron-up');
      refreshIcons();
      playSfx('click');
    });

    el.activeTaskInput.addEventListener('input', function () {
      state.taskName = el.activeTaskInput.value;
      saveState();
    });

    el.activeCategorySelect.addEventListener('change', function () {
      state.taskCategory = el.activeCategorySelect.value;
      saveState();
      playSfx('click');
    });

    el.focusMinutesInput.addEventListener('change', function () {
      var v = clamp(parseInt(el.focusMinutesInput.value, 10) || 25, 5, 90);
      el.focusMinutesInput.value = String(v);
      state.focusMins = v;
      if (state.timerMode === 'focus' && !runtime.timerRunning) {
        runtime.remainingSec = v * 60;
        runtime.initialModeSec = runtime.remainingSec;
        renderTimerDisplay();
      }
      saveState();
    });

    for (var p = 0; p < el.presetChips.length; p++) {
      (function (chip) {
        chip.addEventListener('click', function () {
          applyPreset(chip.getAttribute('data-preset'));
        });
      })(el.presetChips[p]);
    }

    el.btnEmptyPreset.addEventListener('click', function () {
      applyPreset('deep-code');
    });

    // Inspector
    el.btnCloseInspector.addEventListener('click', function () {
      state.selectedNodeId = null;
      saveState();
      updateInspector();
      drawStage();
    });

    el.inspGainSlider.addEventListener('input', function () {
      var node = getNodeById(state.selectedNodeId);
      if (!node) return;
      node.gain = clamp(Number(el.inspGainSlider.value) / 100, 0, 1);
      if (node.muted && node.gain > 0) node.muted = false;
      saveState();
      updateInspector();
      updateAudioNodeParams(node);
      drawStage();
    });

    el.btnInspMute.addEventListener('click', function () {
      var node = getNodeById(state.selectedNodeId);
      if (!node) return;
      node.muted = !node.muted;
      saveState();
      updateInspector();
      updateAudioNodeParams(node);
      drawStage();
      playSfx('click');
    });

    el.btnInspCenter.addEventListener('click', function () {
      var node = getNodeById(state.selectedNodeId);
      if (!node) return;
      node.x = 0;
      node.y = -0.22;
      saveState();
      updateInspector();
      updateAudioNodeParams(node);
      drawStage();
      playSfx('click');
    });

    el.btnInspRemove.addEventListener('click', function () {
      if (!state.selectedNodeId) return;
      removeNode(state.selectedNodeId);
      playSfx('click');
    });

    // Master Volume
    el.masterVolumeSlider.addEventListener('input', function () {
      var v = clamp(Number(el.masterVolumeSlider.value), 0, 100);
      state.masterVolume = v;
      el.masterVolumeVal.textContent = v + '%';
      if (runtime.masterGain && runtime.audioCtx) {
        runtime.masterGain.gain.setTargetAtTime(v / 100, runtime.audioCtx.currentTime, 0.03);
      }
      saveState();
    });

    // Canvas Pointer Drag & Keyboard Navigation
    el.canvas.addEventListener('pointerdown', function (ev) {
      var rect = el.canvas.getBoundingClientRect();
      var px = ev.clientX - rect.left;
      var py = ev.clientY - rect.top;
      var hit = hitTestNode(px, py);
      if (hit) {
        runtime.draggingNodeId = hit.id;
        state.selectedNodeId = hit.id;
        el.canvas.setPointerCapture(ev.pointerId);
        updateInspector();
        drawStage();
      } else {
        state.selectedNodeId = null;
        updateInspector();
        drawStage();
      }
    });

    el.canvas.addEventListener('pointermove', function (ev) {
      var rect = el.canvas.getBoundingClientRect();
      var px = ev.clientX - rect.left;
      var py = ev.clientY - rect.top;

      if (runtime.draggingNodeId) {
        var node = getNodeById(runtime.draggingNodeId);
        if (!node) return;
        var pos = pixelToStage(px, py);
        node.x = pos.x;
        node.y = pos.y;
        state.activePreset = '';
        updatePresetChips();
        updateInspector();
        updateAudioNodeParams(node);
        drawStage();
      } else {
        var hover = hitTestNode(px, py);
        var hoverId = hover ? hover.id : null;
        if (hoverId !== runtime.hoveredNodeId) {
          runtime.hoveredNodeId = hoverId;
          el.canvas.style.cursor = hoverId ? 'grab' : 'default';
          drawStage();
        }
      }
    });

    el.canvas.addEventListener('pointerup', function (ev) {
      if (runtime.draggingNodeId) {
        runtime.draggingNodeId = null;
        try { el.canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
        saveState();
      }
    });

    el.canvas.addEventListener('pointercancel', function () {
      runtime.draggingNodeId = null;
    });

    el.canvas.addEventListener('keydown', function (ev) {
      var node = getNodeById(state.selectedNodeId);
      if (!node && state.nodes.length > 0) {
        state.selectedNodeId = state.nodes[0].id;
        node = state.nodes[0];
        updateInspector();
        drawStage();
      }
      if (!node) return;

      var step = ev.shiftKey ? 0.025 : 0.07;
      var moved = false;
      if (ev.key === 'ArrowLeft') { node.x -= step; moved = true; }
      else if (ev.key === 'ArrowRight') { node.x += step; moved = true; }
      else if (ev.key === 'ArrowUp') { node.y -= step; moved = true; }
      else if (ev.key === 'ArrowDown') { node.y += step; moved = true; }
      else if (ev.key === 'm' || ev.key === 'M') {
        node.muted = !node.muted;
        saveState();
        updateInspector();
        updateAudioNodeParams(node);
        drawStage();
        return;
      }

      if (moved) {
        ev.preventDefault();
        var mag = Math.hypot(node.x, node.y);
        if (mag > 0.95) {
          node.x = (node.x / mag) * 0.95;
          node.y = (node.y / mag) * 0.95;
        }
        state.activePreset = '';
        saveState();
        updatePresetChips();
        updateInspector();
        updateAudioNodeParams(node);
        drawStage();
      }
    });

    // Analytics Drawer
    el.btnOpenAnalytics.addEventListener('click', function () {
      openAnalyticsDrawer();
      playSfx('click');
    });
    el.btnCloseAnalytics.addEventListener('click', closeAnalyticsDrawer);
    el.drawerBackdrop.addEventListener('click', closeAnalyticsDrawer);

    // Chart Range & View Toggle
    for (var r = 0; r < el.rangeBtns.length; r++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          runtime.vizRange = parseInt(btn.getAttribute('data-range'), 10) || 7;
          for (var k = 0; k < el.rangeBtns.length; k++) {
            el.rangeBtns[k].classList.toggle('is-active', el.rangeBtns[k] === btn);
          }
          renderAnalytics();
          playSfx('click');
        });
      })(el.rangeBtns[r]);
    }

    el.btnViewChart.addEventListener('click', function () {
      runtime.vizMode = 'chart';
      el.btnViewChart.classList.add('is-active');
      el.btnViewChart.setAttribute('aria-pressed', 'true');
      el.btnViewTable.classList.remove('is-active');
      el.btnViewTable.setAttribute('aria-pressed', 'false');
      el.vizChartWrap.hidden = false;
      el.vizTableWrap.hidden = true;
      playSfx('click');
    });

    el.btnViewTable.addEventListener('click', function () {
      runtime.vizMode = 'table';
      el.btnViewTable.classList.add('is-active');
      el.btnViewTable.setAttribute('aria-pressed', 'true');
      el.btnViewChart.classList.remove('is-active');
      el.btnViewChart.setAttribute('aria-pressed', 'false');
      el.vizChartWrap.hidden = true;
      el.vizTableWrap.hidden = false;
      el.vizTooltip.hidden = true;
      playSfx('click');
    });

    // Demo & Reset Data
    el.btnDemoData.addEventListener('click', function () {
      state.sessions = createExtendedDemoSessions();
      saveState();
      updateSessionBadge();
      renderAnalytics();
      playSfx('complete');
      showToast('Loaded 30-day sample focus telemetry.');
    });

    el.btnResetData.addEventListener('click', function () {
      openConfirmModal(
        'Reset All Focus Logs?',
        'This clears your recorded session history from local storage. Your current soundstage nodes will remain.',
        function () {
          state.sessions = [];
          saveState();
          updateSessionBadge();
          renderAnalytics();
          playSfx('click');
          showToast('Session telemetry cleared.');
        }
      );
    });

    // Exports & Backup
    el.btnExportCsv.addEventListener('click', exportCsv);
    el.btnExportPdf.addEventListener('click', function () {
      playSfx('click');
      window.print();
    });
    el.btnExportJson.addEventListener('click', exportJsonBackup);
    el.inputImportJson.addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (file) importJsonBackup(file);
      ev.target.value = '';
    });

    // Log Filtering
    el.logSearchInput.addEventListener('input', renderSessionLogTable);
    el.logCatFilter.addEventListener('change', renderSessionLogTable);

    // Confirmation Modal
    el.btnConfirmCancel.addEventListener('click', closeConfirmModal);
    el.btnConfirmOk.addEventListener('click', function () {
      var cb = runtime.confirmCallback;
      closeConfirmModal();
      if (typeof cb === 'function') cb();
    });

    // Global Escape Key
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (!el.confirmModal.hidden) {
          closeConfirmModal();
        } else if (!el.analyticsDrawer.hidden) {
          closeAnalyticsDrawer();
        }
      }
    });

    // System Theme Listener
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) {
        mq.addEventListener('change', function () {
          if (state.theme === 'system') applyTheme();
        });
      }
    }

    window.addEventListener('resize', resizeCanvas);
  }

  // =========================================================================
  // Initialization
  // =========================================================================
  function init() {
    el.activeTaskInput.value = state.taskName;
    el.activeCategorySelect.value = state.taskCategory;
    el.focusMinutesInput.value = String(state.focusMins);
    el.masterVolumeSlider.value = String(state.masterVolume);
    el.masterVolumeVal.textContent = state.masterVolume + '%';
    el.btnSfxToggle.setAttribute('aria-pressed', state.sfxEnabled ? 'true' : 'false');
    el.iconSfx.setAttribute('data-lucide', state.sfxEnabled ? 'bell' : 'bell-off');

    applyTheme();
    setTimerMode(state.timerMode, true);
    updateSessionBadge();
    renderAllStageUi();
    bindEvents();
    resizeCanvas();
    startAnimationLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
