import "./styles.css";
import { ApplyState, GetConfig, GetStatus, SaveConfig } from "../wailsjs/go/main/App";

const i18n = {
  zh: {
    eyebrow: "摄像头 AIR 控制器",
    cameraDisconnected: "摄像头未连接",
    outputStandby: "输出待机",
    emptyTitle: "选择摄像头开始检测",
    emptyBody: "绿色区域表示 AIR 已触发。",
    camera: "摄像头",
    device: "设备",
    start: "启动",
    calibrate: "校准",
    zones: "检测区域",
    xPosition: "X 位置",
    yPosition: "Y 位置",
    spacing: "间距",
    width: "宽度",
    height: "高度",
    sensitivity: "灵敏度",
    updateRate: "刷新间隔 ms",
    output: "输出",
    keyboard: "键盘按键",
    save: "保存配置",
    language: "语言",
    cameraFallback: "摄像头",
    noCamera: "没有发现摄像头",
    configSaved: "配置已保存",
    saveFailed: "配置保存失败",
    calibrated: "已校准",
    outputFailed: "输出失败",
    outputReadFailed: "状态读取失败",
    cameraStartFailed: "摄像头启动失败",
    chuniioConnected: "chuniio 已连接",
    chuniioWaiting: "等待 chuniio",
  },
  en: {
    eyebrow: "Camera AIR Controller",
    cameraDisconnected: "Camera disconnected",
    outputStandby: "Output standby",
    emptyTitle: "Select a camera to start",
    emptyBody: "Green zones indicate active AIR input.",
    camera: "Camera",
    device: "Device",
    start: "Start",
    calibrate: "Calibrate",
    zones: "Detection zones",
    xPosition: "X position",
    yPosition: "Y position",
    spacing: "Spacing",
    width: "Width",
    height: "Height",
    sensitivity: "Sensitivity",
    updateRate: "Update interval ms",
    output: "Output",
    keyboard: "Keyboard keys",
    save: "Save config",
    language: "Language",
    cameraFallback: "Camera",
    noCamera: "No camera found",
    configSaved: "Config saved",
    saveFailed: "Failed to save config",
    calibrated: "Calibrated",
    outputFailed: "Output failed",
    outputReadFailed: "Failed to read status",
    cameraStartFailed: "Camera start failed",
    chuniioConnected: "chuniio connected",
    chuniioWaiting: "Waiting for chuniio",
  },
};

let language = "zh";

function t(key) {
  return i18n[language][key] || i18n.zh[key] || key;
}

function detectSystemLanguage() {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  return languages.some((item) => String(item || "").toLowerCase().startsWith("zh")) ? "zh" : "en";
}

document.querySelector("#app").innerHTML = `
  <main class="shell">
    <section class="stage">
      <header class="topbar">
        <div>
          <p class="eyebrow" data-i18n="eyebrow"></p>
          <h1>Chuni Hands Go</h1>
        </div>
        <div class="top-actions">
          <label class="language-switch">
            <span data-i18n="language"></span>
            <select id="languageSelect">
              <option value="zh">ZH</option>
              <option value="en">EN</option>
            </select>
          </label>
          <div class="status-strip">
            <span id="cameraStatus"></span>
            <span id="outputStatus"></span>
          </div>
        </div>
      </header>

      <div class="viewer">
        <video id="video" playsinline muted></video>
        <canvas id="canvas" width="1280" height="720"></canvas>
        <div class="empty" id="emptyState">
          <strong data-i18n="emptyTitle"></strong>
          <span data-i18n="emptyBody"></span>
        </div>
      </div>

      <footer class="meter-row" id="meters"></footer>
    </section>

    <aside class="panel">
      <section class="control-group">
        <h2 data-i18n="camera"></h2>
        <label>
          <span data-i18n="device"></span>
          <select id="cameraSelect"></select>
        </label>
        <div class="button-row">
          <button id="startButton" class="primary" data-i18n="start"></button>
          <button id="calibrateButton" data-i18n="calibrate"></button>
        </div>
      </section>

      <section class="control-group">
        <h2 data-i18n="zones"></h2>
        <label>
          <span data-i18n="xPosition"></span>
          <input id="xOffset" type="range" min="-200" max="1280" />
          <output id="xOffsetValue"></output>
        </label>
        <label>
          <span data-i18n="yPosition"></span>
          <input id="yOffset" type="range" min="-100" max="720" />
          <output id="yOffsetValue"></output>
        </label>
        <label>
          <span data-i18n="spacing"></span>
          <input id="spacing" type="range" min="30" max="180" />
          <output id="spacingValue"></output>
        </label>
        <div class="split">
          <label>
            <span data-i18n="width"></span>
            <input id="zoneWidth" type="number" min="20" max="420" />
          </label>
          <label>
            <span data-i18n="height"></span>
            <input id="zoneHeight" type="number" min="20" max="180" />
          </label>
        </div>
        <label>
          <span data-i18n="sensitivity"></span>
          <input id="sensitivity" type="range" min="1" max="80" />
          <output id="sensitivityValue"></output>
        </label>
        <label>
          <span data-i18n="updateRate"></span>
          <input id="updateRate" type="number" min="4" max="100" />
        </label>
      </section>

      <section class="control-group">
        <h2 data-i18n="output"></h2>
        <label class="toggle">
          <input id="chuniioEnabled" type="checkbox" />
          <span>Brokenithm chuniio</span>
        </label>
        <label class="toggle">
          <input id="keyboardEnabled" type="checkbox" />
          <span data-i18n="keyboard"></span>
        </label>
        <div class="key-grid" id="keyGrid"></div>
        <button id="saveButton" class="primary full" data-i18n="save"></button>
      </section>
    </aside>
  </main>
`;

const ui = {
  video: document.querySelector("#video"),
  canvas: document.querySelector("#canvas"),
  emptyState: document.querySelector("#emptyState"),
  cameraSelect: document.querySelector("#cameraSelect"),
  cameraStatus: document.querySelector("#cameraStatus"),
  outputStatus: document.querySelector("#outputStatus"),
  startButton: document.querySelector("#startButton"),
  calibrateButton: document.querySelector("#calibrateButton"),
  saveButton: document.querySelector("#saveButton"),
  languageSelect: document.querySelector("#languageSelect"),
  meters: document.querySelector("#meters"),
  keyGrid: document.querySelector("#keyGrid"),
};

const fields = {
  xOffset: document.querySelector("#xOffset"),
  yOffset: document.querySelector("#yOffset"),
  spacing: document.querySelector("#spacing"),
  zoneWidth: document.querySelector("#zoneWidth"),
  zoneHeight: document.querySelector("#zoneHeight"),
  sensitivity: document.querySelector("#sensitivity"),
  updateRate: document.querySelector("#updateRate"),
  chuniioEnabled: document.querySelector("#chuniioEnabled"),
  keyboardEnabled: document.querySelector("#keyboardEnabled"),
};

const outputs = {
  xOffset: document.querySelector("#xOffsetValue"),
  yOffset: document.querySelector("#yOffsetValue"),
  spacing: document.querySelector("#spacingValue"),
  sensitivity: document.querySelector("#sensitivityValue"),
};

const ctx = ui.canvas.getContext("2d", { willReadFrequently: true });
let stream = null;
let baselines = Array(6).fill(null);
let states = Array(6).fill(false);
let lastSent = "";
let lastTick = 0;
let running = false;
let keyInputs = [];
let cameraConnected = false;

function numberValue(name) {
  return Number(fields[name].value);
}

function currentConfig() {
  return {
    xOffset: numberValue("xOffset"),
    yOffset: numberValue("yOffset"),
    spacing: numberValue("spacing"),
    zoneWidth: numberValue("zoneWidth"),
    zoneHeight: numberValue("zoneHeight"),
    sensitivity: numberValue("sensitivity"),
    updateRate: numberValue("updateRate"),
    keyboardEnabled: fields.keyboardEnabled.checked,
    chuniioEnabled: fields.chuniioEnabled.checked,
    keyLayout: keyInputs.map((input) => input.value || " "),
    language,
  };
}

function applyConfig(config) {
  language = config.language === "zh" || config.language === "en" ? config.language : detectSystemLanguage();
  ui.languageSelect.value = language;

  for (const [name, field] of Object.entries(fields)) {
    if (field.type === "checkbox") {
      field.checked = Boolean(config[name]);
    } else {
      field.value = config[name];
    }
  }
  syncOutputs();
  renderKeys(config.keyLayout);
  applyLanguage();
}

function applyLanguage() {
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  if (!cameraConnected) {
    ui.cameraStatus.textContent = t("cameraDisconnected");
  }
  if (!running) {
    ui.outputStatus.textContent = t("outputStandby");
  }
  refreshCameraLabels();
}

function syncOutputs() {
  outputs.xOffset.textContent = fields.xOffset.value;
  outputs.yOffset.textContent = fields.yOffset.value;
  outputs.spacing.textContent = fields.spacing.value;
  outputs.sensitivity.textContent = fields.sensitivity.value;
}

function renderKeys(keys) {
  ui.keyGrid.innerHTML = "";
  keyInputs = keys.map((key, index) => {
    const label = document.createElement("label");
    const span = document.createElement("span");
    const input = document.createElement("input");
    span.textContent = `AIR ${index + 1}`;
    input.type = "text";
    input.maxLength = 1;
    input.value = key;
    label.append(span, input);
    ui.keyGrid.append(label);
    return input;
  });
}

function renderMeters() {
  ui.meters.innerHTML = "";
  for (let i = 0; i < 6; i += 1) {
    const item = document.createElement("div");
    item.className = "meter";
    item.innerHTML = `
      <strong><span>AIR ${i + 1}</span><span data-value>0</span></strong>
      <div class="bar"><span></span></div>
    `;
    ui.meters.append(item);
  }
}

async function saveConfig() {
  const result = await SaveConfig(currentConfig());
  if (!result.ok) throw new Error(result.error || t("saveFailed"));
  ui.outputStatus.textContent = t("configSaved");
}

function refreshCameraLabels() {
  Array.from(ui.cameraSelect.options).forEach((option, index) => {
    if (option.dataset.generated === "true") {
      option.textContent = `${t("cameraFallback")} ${index + 1}`;
    }
    if (option.dataset.empty === "true") {
      option.textContent = t("noCamera");
    }
  });
}

async function listCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const cameras = devices.filter((device) => device.kind === "videoinput");
  const previous = ui.cameraSelect.value;
  ui.cameraSelect.innerHTML = "";
  cameras.forEach((camera, index) => {
    const option = document.createElement("option");
    option.value = camera.deviceId;
    option.textContent = camera.label || `${t("cameraFallback")} ${index + 1}`;
    option.dataset.generated = camera.label ? "false" : "true";
    ui.cameraSelect.append(option);
  });
  if (cameras.length === 0) {
    const option = document.createElement("option");
    option.textContent = t("noCamera");
    option.dataset.empty = "true";
    ui.cameraSelect.append(option);
  } else if (previous) {
    ui.cameraSelect.value = previous;
  }
}

async function startCamera() {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }
  const deviceId = ui.cameraSelect.value;
  stream = await navigator.mediaDevices.getUserMedia({
    video: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  });
  ui.video.srcObject = stream;
  await ui.video.play();
  ui.canvas.width = ui.video.videoWidth || 1280;
  ui.canvas.height = ui.video.videoHeight || 720;
  ui.emptyState.style.display = "none";
  cameraConnected = true;
  ui.cameraStatus.textContent = `${ui.canvas.width} x ${ui.canvas.height}`;
  await listCameras();
  running = true;
  baselines = Array(6).fill(null);
  requestAnimationFrame(loop);
}

function zones() {
  const cfg = currentConfig();
  return Array.from({ length: 6 }, (_, i) => ({
    x: cfg.xOffset,
    y: cfg.yOffset + i * cfg.spacing,
    width: cfg.zoneWidth,
    height: cfg.zoneHeight,
  }));
}

function clampZone(zone) {
  const x = Math.max(0, Math.min(ui.canvas.width - 1, zone.x));
  const y = Math.max(0, Math.min(ui.canvas.height - 1, zone.y));
  const right = Math.max(x + 1, Math.min(ui.canvas.width, x + zone.width));
  const bottom = Math.max(y + 1, Math.min(ui.canvas.height, y + zone.height));
  return { x, y, width: right - x, height: bottom - y };
}

function averageBrightness(zone) {
  const z = clampZone(zone);
  const image = ctx.getImageData(z.x, z.y, z.width, z.height).data;
  let total = 0;
  for (let i = 0; i < image.length; i += 4) {
    total += image[i] * 0.299 + image[i + 1] * 0.587 + image[i + 2] * 0.114;
  }
  return total / (image.length / 4);
}

function calibrate() {
  if (!running) return;
  drawFrame();
  baselines = zones().map(averageBrightness);
  ui.outputStatus.textContent = t("calibrated");
}

function drawFrame() {
  ctx.save();
  ctx.scale(-1, 1);
  ctx.drawImage(ui.video, -ui.canvas.width, 0, ui.canvas.width, ui.canvas.height);
  ctx.restore();
}

function drawZones(values) {
  const cfg = currentConfig();
  ctx.lineWidth = 3;
  ctx.font = "18px Bahnschrift, Segoe UI, sans-serif";
  zones().forEach((zone, i) => {
    const active = states[i];
    ctx.strokeStyle = active ? "#4bb46b" : "#d95d50";
    ctx.fillStyle = active ? "rgba(75, 180, 107, 0.16)" : "rgba(217, 93, 80, 0.08)";
    ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
    ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
    ctx.fillStyle = "#f2eee3";
    ctx.fillText(`AIR ${i + 1}`, zone.x + 8, zone.y + 24);
  });

  document.querySelectorAll(".meter").forEach((meter, i) => {
    const diff = baselines[i] == null ? 0 : Math.abs(values[i] - baselines[i]);
    meter.classList.toggle("active", states[i]);
    meter.querySelector("[data-value]").textContent = String(Math.round(diff));
    meter.querySelector(".bar span").style.width = `${Math.min(100, (diff / cfg.sensitivity) * 100)}%`;
  });
}

async function sendState(force = false) {
  const payload = {
    states,
    keyboardEnabled: fields.keyboardEnabled.checked,
    chuniioEnabled: fields.chuniioEnabled.checked,
    keyLayout: keyInputs.map((input) => input.value || " "),
  };
  const signature = JSON.stringify(payload);
  if (!force && signature === lastSent) return;
  lastSent = signature;
  const result = await ApplyState(payload);
  if (!result.ok) {
    ui.outputStatus.textContent = result.error || t("outputFailed");
  }
}

function loop(timestamp) {
  if (!running) return;
  const rate = Math.max(4, numberValue("updateRate"));
  if (timestamp - lastTick < rate) {
    requestAnimationFrame(loop);
    return;
  }
  lastTick = timestamp;

  drawFrame();
  const values = zones().map(averageBrightness);
  if (baselines.some((value) => value == null)) {
    baselines = values;
  }

  const sensitivity = numberValue("sensitivity");
  states = values.map((value, i) => Math.abs(value - baselines[i]) > sensitivity);
  drawZones(values);
  sendState();
  requestAnimationFrame(loop);
}

async function refreshStatus() {
  const status = await GetStatus();
  if (fields.chuniioEnabled.checked) {
    ui.outputStatus.textContent = status.chuniioOpen ? t("chuniioConnected") : t("chuniioWaiting");
  }
}

for (const name of ["xOffset", "yOffset", "spacing", "sensitivity"]) {
  fields[name].addEventListener("input", syncOutputs);
}

ui.languageSelect.addEventListener("change", () => {
  language = ui.languageSelect.value === "en" ? "en" : "zh";
  applyLanguage();
});

ui.startButton.addEventListener("click", () => {
  startCamera().catch((error) => {
    ui.cameraStatus.textContent = t("cameraStartFailed");
    ui.outputStatus.textContent = error.message;
  });
});

ui.calibrateButton.addEventListener("click", calibrate);
ui.saveButton.addEventListener("click", () => {
  saveConfig().catch((error) => {
    ui.outputStatus.textContent = error.message;
  });
});

fields.keyboardEnabled.addEventListener("change", () => sendState(true));
fields.chuniioEnabled.addEventListener("change", () => sendState(true));

renderMeters();
applyLanguage();
GetConfig()
  .then((config) => {
    applyConfig(config);
    return listCameras();
  })
  .catch((error) => {
    ui.outputStatus.textContent = error.message;
  });

setInterval(() => {
  refreshStatus().catch(() => {
    ui.outputStatus.textContent = t("outputReadFailed");
  });
}, 1000);
