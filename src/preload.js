const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("organizerAPI", {
  initialize: () => ipcRenderer.invoke("app:initialize"),
  selectFolder: () => ipcRenderer.invoke("folder:select"),
  start: (options) => ipcRenderer.invoke("organizer:start", options),
  stop: () => ipcRenderer.invoke("organizer:stop"),
  clearHistory: () => ipcRenderer.invoke("history:clear"),
  onFileProcessed: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("file:processed", listener);
    return () => ipcRenderer.removeListener("file:processed", listener);
  },
  onOrganizerError: (callback) => {
    const listener = (_event, message) => callback(message);
    ipcRenderer.on("organizer:error", listener);
    return () => ipcRenderer.removeListener("organizer:error", listener);
  }
});