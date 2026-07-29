const path = require("path");
const fs = require("fs");

let db = null;

const defaultData = {
  games: [],
  leaderboard: [],
  stats: { totalGames: 0, totalRolls: 0 }
};

async function initializeDB() {
  const { Low } = await import("lowdb");
  const { JSONFile } = await import("lowdb/node");
  const dir = path.join(__dirname, "..", "data");
  const file = path.join(dir, "db.json");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const adapter = new JSONFile(file);
  db = new Low(adapter, defaultData);
  await db.read();
  await db.write();
}

function getDB() {
  if (!db) throw new Error("Database not initialized");
  return db;
}

module.exports = { initializeDB, getDB };
