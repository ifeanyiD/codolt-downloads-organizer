const $ = (id) => document.getElementById(id);

const startBtn = $("startBtn");
const stopBtn = $("stopBtn");
const selectFolderBtn = $("selectFolderBtn");
const clearHistoryBtn = $("clearHistoryBtn");
const folderPath = $("folderPath");
const statusText = $("statusText");
const fileList = $("fileList");
const emptyMessage = $("emptyMessage");
const autoOrganize = $("autoOrganize");

let history = [];

function setStatus(running) {
  statusText.className = `status ${running ? "running" : "stopped"}`;
  statusText.innerHTML = `<i></i> ${running ? "Monitoring" : "Stopped"}`;
  startBtn.disabled = running;
  stopBtn.disabled = !running;
  selectFolderBtn.disabled = running;
  autoOrganize.disabled = running;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

function renderHistory() {
  fileList.replaceChildren();
  $("totalFiles").textContent = history.length;
  $("pdfFiles").textContent = history.filter((r) => r.category === "PDFs").length;
  $("imageFiles").textContent = history.filter((r) => r.category === "Images").length;
  $("videoFiles").textContent = history.filter((r) => r.category === "Videos").length;
  emptyMessage.hidden = history.length > 0;

  for (const record of history.slice(0, 100)) {
    const row = document.createElement("tr");
    const fileCell = document.createElement("td");
    const fileName = document.createElement("strong");
    const fileMeta = document.createElement("small");
    fileName.textContent = record.filename;
    fileMeta.textContent = `${record.extension} · ${formatBytes(record.size)}`;
    fileCell.append(fileName, fileMeta);

    const categoryCell = document.createElement("td");
    categoryCell.textContent = record.category;

    const statusCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `table-status ${record.status === "Organized" ? "organized" : "detected"}`;
    badge.textContent = record.status;
    statusCell.append(badge);

    const dateCell = document.createElement("td");
    dateCell.textContent = new Date(record.detectedAt).toLocaleString();

    row.append(fileCell, categoryCell, statusCell, dateCell);
    fileList.append(row);
  }
}

startBtn.addEventListener("click", async () => {
  try {
    await window.organizerAPI.start({ autoOrganize: autoOrganize.checked });
    setStatus(true);
  } catch (error) {
    alert(`Could not start monitoring: ${error.message}`);
  }
});

stopBtn.addEventListener("click", async () => {
  try {
    await window.organizerAPI.stop();
    setStatus(false);
  } catch (error) {
    alert(`Could not stop monitoring: ${error.message}`);
  }
});

selectFolderBtn.addEventListener("click", async () => {
  try {
    const folder = await window.organizerAPI.selectFolder();
    if (folder) folderPath.value = folder;
  } catch (error) {
    alert(`Folder selection failed: ${error.message}`);
  }
});

clearHistoryBtn.addEventListener("click", async () => {
  if (!confirm("Clear all saved activity history? This will not delete your downloaded files.")) return;
  history = await window.organizerAPI.clearHistory();
  renderHistory();
});

const removeFileListener = window.organizerAPI.onFileProcessed(({ record, history: savedHistory }) => {
  history = savedHistory;
  renderHistory();
});

const removeErrorListener = window.organizerAPI.onOrganizerError((message) => {
  console.error(message);
  alert(message);
});

async function initialize() {
  try {
    const state = await window.organizerAPI.initialize();
    folderPath.value = state.folder;
    history = state.history || [];
    setStatus(state.running);
    renderHistory();
  } catch (error) {
    alert(`Application initialization failed: ${error.message}`);
  }
}

window.addEventListener("beforeunload", () => {
  removeFileListener();
  removeErrorListener();
});

initialize();