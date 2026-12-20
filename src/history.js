const fs = require("node:fs/promises");
const path = require("node:path");

function createHistoryStore(userDataPath) {
  const historyFile = path.join(userDataPath, "file-history.json");
  let records = [];
  let writeQueue = Promise.resolve();

  async function persist() {
    const tempFile = `${historyFile}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(records, null, 2), "utf8");
    await fs.rename(tempFile, historyFile);
  }

  async function load() {
    await fs.mkdir(userDataPath, { recursive: true });
    try {
      const content = await fs.readFile(historyFile, "utf8");
      const parsed = JSON.parse(content);
      records = Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
      records = [];
    }
    return getAll();
  }

  function getAll() {
    return records.map((record) => ({ ...record }));
  }

  function add(record) {
    records.unshift(record);
    records = records.slice(0, 1000);
    writeQueue = writeQueue.then(persist);
    return writeQueue.then(getAll);
  }

  function clear() {
    records = [];
    writeQueue = writeQueue.then(persist);
    return writeQueue;
  }

  return { load, getAll, add, clear };
}

module.exports = { createHistoryStore };