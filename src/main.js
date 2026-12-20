const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("node:path");
const { createHistoryStore } = require("./history");
const { startOrganizer, stopOrganizer, isOrganizerRunning } = require("./organizer");

let mainWindow;
let selectedFolder;
let historyStore;

function sendToRenderer(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 900,
    minHeight: 620,
    title: "CODOLT Downloads Organizer",
    backgroundColor: "#f4f6fb",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));
  mainWindow.on("closed", () => { mainWindow = null; });
}

ipcMain.handle("app:initialize", async () => ({
  folder: selectedFolder,
  history: await historyStore.getAll(),
  running: isOrganizerRunning()
}));

ipcMain.handle("folder:select", async () => {
  if (isOrganizerRunning()) {
    throw new Error("Stop monitoring before changing the folder.");
  }
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choose a folder to monitor",
    properties: ["openDirectory", "createDirectory"]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  selectedFolder = result.filePaths[0];
  return selectedFolder;
});

ipcMain.handle("history:clear", async () => {
  await historyStore.clear();
  return [];
});

ipcMain.handle("organizer:start", async (_event, options = {}) => {
  if (isOrganizerRunning()) return "Monitoring is already running.";
  await startOrganizer(selectedFolder, {
    autoOrganize: Boolean(options.autoOrganize),
    onProcessed: async (record) => {
      const saved = await historyStore.add(record);
      sendToRenderer("file:processed", { record, history: saved });
    },
    onError: (message) => sendToRenderer("organizer:error", message)
  });
  return "Monitoring started.";
});

ipcMain.handle("organizer:stop", () => stopOrganizer());

app.whenReady().then(async () => {
  selectedFolder = app.getPath("downloads");
  historyStore = createHistoryStore(app.getPath("userData"));
  await historyStore.load();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("before-quit", () => stopOrganizer());
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});