const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");

let watcher = null;
let scanTimer = null;
let active = false;
let selectedFolder = "";
let autoOrganizeEnabled = false;
let callbacks = {};
const knownNames = new Set();
const pending = new Map();
const processed = new Set();

const temporaryExtensions = [".crdownload", ".part", ".download", ".tmp"];

const categories = {
  PDFs: [".pdf"],
  Images: [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp", ".tiff"],
  Videos: [".mp4", ".mov", ".mkv", ".avi", ".webm"],
  Audio: [".mp3", ".wav", ".aac", ".m4a", ".ogg", ".flac"],
  Documents: [".doc", ".docx", ".txt", ".rtf", ".odt", ".xls", ".xlsx", ".ppt", ".pptx"],
  Archives: [".zip", ".rar", ".7z", ".tar", ".gz"]
};

function isTemporary(name) {
  const lower = name.toLowerCase();
  return temporaryExtensions.some((ext) => lower.endsWith(ext));
}

function categoryFor(filename) {
  const ext = path.extname(filename).toLowerCase();
  for (const [category, extensions] of Object.entries(categories)) {
    if (extensions.includes(ext)) return category;
  }
  return "Others";
}

async function uniqueDestination(folder, filename) {
  const parsed = path.parse(filename);
  let candidate = path.join(folder, filename);
  let number = 1;
  while (true) {
    try {
      await fsp.access(candidate);
      candidate = path.join(folder, `${parsed.name} (${number++})${parsed.ext}`);
    } catch (error) {
      if (error.code === "ENOENT") return candidate;
      throw error;
    }
  }
}

async function organizeFile(sourcePath, category) {
  const destinationFolder = path.join(selectedFolder, category);
  await fsp.mkdir(destinationFolder, { recursive: true });
  const destinationPath = await uniqueDestination(destinationFolder, path.basename(sourcePath));
  // COPYFILE_EXCL prevents overwriting a file if another process creates the destination.
  await fsp.copyFile(sourcePath, destinationPath, fs.constants.COPYFILE_EXCL);
  await fsp.unlink(sourcePath);
  return destinationPath;
}

async function inspectCandidate(filename) {
  if (!active || !filename || isTemporary(filename)) return;
  const sourcePath = path.join(selectedFolder, filename);
  if (processed.has(sourcePath) || pending.has(sourcePath)) return;

  const task = (async () => {
    let previousSize = -1;
    let stableChecks = 0;
    let lastStats;

    // A short stability check is a heuristic, not a guarantee of download completion.
    for (let attempt = 0; attempt < 12 && active; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      try {
        const stats = await fsp.stat(sourcePath);
        if (!stats.isFile()) return;
        lastStats = stats;
        if (stats.size > 0 && stats.size === previousSize) stableChecks++;
        else stableChecks = 0;
        previousSize = stats.size;
        if (stableChecks >= 3) break;
      } catch (error) {
        if (error.code === "ENOENT") return;
        throw error;
      }
    }

    if (!active || !lastStats || stableChecks < 3) return;
    const category = categoryFor(filename);
    let finalPath = sourcePath;
    let status = "Detected";
console.log("File is stable:", filename);
console.log("Selected category:", category);
console.log("Auto organize:", autoOrganizeEnabled);
   if (autoOrganizeEnabled) {
    console.log("Moving file:", sourcePath);

    finalPath = await organizeFile(sourcePath, category);

    console.log("File moved to:", finalPath);

    status = "Organized";
}

    processed.add(sourcePath);
    knownNames.add(filename);
    await callbacks.onProcessed?.({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      filename,
      extension: path.extname(filename).toLowerCase() || "No extension",
      category,
      size: lastStats.size,
      detectedAt: new Date().toISOString(),
      sourcePath,
      finalPath,
      status
    });
  })().catch((error) => {
    callbacks.onError?.(`Could not process "${filename}": ${error.message}`);
  }).finally(() => pending.delete(sourcePath));

  pending.set(sourcePath, task);
}


async function scanFolder() {
  if (!active) return;

  try {
    const entries = await fsp.readdir(selectedFolder, {
      withFileTypes: true
    });

    for (const entry of entries) {
      if (!entry.isFile()) continue;

      if (!knownNames.has(entry.name)) {
        inspectCandidate(entry.name);
      }
    }

  } catch (error) {
    callbacks.onError?.(
      `Folder scan failed: ${error.message}`
    );
  }
}

async function startOrganizer(folder, options = {}) {
  if (active) return "Monitoring is already running.";
  const stats = await fsp.stat(folder);
  if (!stats.isDirectory()) throw new Error("The selected path is not a folder.");

  selectedFolder = folder;
  autoOrganizeEnabled = Boolean(options.autoOrganize);
  console.log("Auto organize enabled:", autoOrganizeEnabled);
  callbacks = options;
  knownNames.clear();
  pending.clear();
  processed.clear();

  // Snapshot existing top-level files so starting does not reorganize old downloads.
  const existing = await fsp.readdir(folder, { withFileTypes: true });
  for (const entry of existing) if (entry.isFile()) knownNames.add(entry.name);

  active = true;
  watcher = fs.watch(folder, (e, eN) => { scanFolder(e, eN); });
  watcher.on("error", (error) => {
    callbacks.onError?.(`Folder watcher stopped: ${error.message}`);
    stopOrganizer();
  });
  scanTimer = setInterval(scanFolder, 2000);
  return "Monitoring started.";
}

function stopOrganizer() {
  active = false;
  if (watcher) watcher.close();
  watcher = null;
  if (scanTimer) clearInterval(scanTimer);
  scanTimer = null;
  pending.clear();
  return "Monitoring stopped.";
}

function isOrganizerRunning() {
  return active;
}

module.exports = { startOrganizer, stopOrganizer, isOrganizerRunning };