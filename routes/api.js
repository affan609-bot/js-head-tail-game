const express = require("express");
const { getDB } = require("../config/database");
const { randomUUID } = require("crypto");

const router = express.Router();

function generateId() {
  return randomUUID().replace(/-/g, "").substring(0, 12).toUpperCase();
}

function rollDice() {
  return Math.ceil(Math.random() * 6);
}

function determineTossWinner() {
  return Math.random() < 0.5 ? "A" : "B";
}

router.post("/games", async (req, res) => {
  try {
    const { teamAName, teamBName, turns } = req.body;
    const db = getDB();
    await db.read();

    const tossWinner = determineTossWinner();

    const game = {
      id: generateId(),
      teamAName: teamAName || "Team A",
      teamBName: teamBName || "Team B",
      teamAScore: 0,
      teamBScore: 0,
      teamATurns: 0,
      teamBTurns: 0,
      currentNumberA: 0,
      currentNumberB: 0,
      turnOf: tossWinner,
      turnNum: turns || 5,
      currentTurn: 0,
      status: "playing",
      tossWinner,
      history: [],
      createdAt: new Date().toISOString()
    };

    db.data.games.push(game);
    db.data.stats.totalGames += 1;
    await db.write();

    res.status(201).json(game);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/games/:id", async (req, res) => {
  try {
    const db = getDB();
    await db.read();
    const game = db.data.games.find((g) => g.id === req.params.id);
    if (!game) return res.status(404).json({ error: "Game not found" });
    res.json(game);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/games/:id/roll", async (req, res) => {
  try {
    const db = getDB();
    await db.read();
    const game = db.data.games.find((g) => g.id === req.params.id);
    if (!game) return res.status(404).json({ error: "Game not found" });
    if (game.status !== "playing")
      return res.status(400).json({ error: "Game already finished" });

    const num = rollDice();
    const rollEntry = {
      turn: game.currentTurn + 1,
      team: game.turnOf,
      value: num,
      timestamp: new Date().toISOString()
    };

    if (game.turnOf === "A") {
      game.currentNumberA = num;
      game.teamAScore += num;
      game.teamATurns += 1;
      game.turnOf = "B";
    } else {
      game.currentNumberB = num;
      game.teamBScore += num;
      game.teamBTurns += 1;
      game.currentTurn += 1;
      game.turnOf = "A";

      if (game.currentTurn >= game.turnNum) {
        game.status = "finished";
        if (game.teamAScore > game.teamBScore) {
          game.winner = "A";
        } else if (game.teamBScore > game.teamAScore) {
          game.winner = "B";
        } else {
          game.winner = "draw";
        }

        const winnerName =
          game.winner === "draw"
            ? "Draw"
            : game.winner === "A"
            ? game.teamAName
            : game.teamBName;

        const existing = db.data.leaderboard.find(
          (l) => l.name === winnerName
        );
        if (existing) {
          existing.wins += 1;
        } else {
          db.data.leaderboard.push({ name: winnerName, wins: 1 });
        }
        db.data.leaderboard.sort((a, b) => b.wins - a.wins);
      }
    }

    game.history.push(rollEntry);
    db.data.stats.totalRolls += 1;
    await db.write();

    res.json(game);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/games/:id/history", async (req, res) => {
  try {
    const db = getDB();
    await db.read();
    const game = db.data.games.find((g) => g.id === req.params.id);
    if (!game) return res.status(404).json({ error: "Game not found" });
    res.json({ history: game.history });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/games/:id", async (req, res) => {
  try {
    const db = getDB();
    await db.read();
    const index = db.data.games.findIndex((g) => g.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Game not found" });
    db.data.games.splice(index, 1);
    await db.write();
    res.json({ message: "Game deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/leaderboard", async (req, res) => {
  try {
    const db = getDB();
    await db.read();
    res.json(db.data.leaderboard.slice(0, 20));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const db = getDB();
    await db.read();
    const games = db.data.games;
    const finishedGames = games.filter((g) => g.status === "finished");
    const winsA = finishedGames.filter((g) => g.winner === "A").length;
    const winsB = finishedGames.filter((g) => g.winner === "B").length;
    const draws = finishedGames.filter((g) => g.winner === "draw").length;

    res.json({
      totalGames: db.data.stats.totalGames,
      totalRolls: db.data.stats.totalRolls,
      finishedGames: finishedGames.length,
      winsA,
      winsB,
      draws,
      leaderboardCount: db.data.leaderboard.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
