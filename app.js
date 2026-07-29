const DICE_ICONS = ['', 'dice-one', 'dice-two', 'dice-three', 'dice-four', 'dice-five', 'dice-six'];
const API_BASE = '/api';
const THEME_KEY = 'dicetoss-theme';

const $ = id => document.getElementById(id);

const els = {
  setupSection: $('setupSection'),
  gameSection: $('gameSection'),
  statsSection: $('statsSection'),
  teamAName: $('teamAName'),
  teamBName: $('teamBName'),
  turns: $('turns'),
  startBtn: $('startBtn'),
  teamANameDisplay: $('teamANameDisplay'),
  teamBNameDisplay: $('teamBNameDisplay'),
  teamAScore: $('teamAScore'),
  teamBScore: $('teamBScore'),
  teamATurns: $('teamATurns'),
  teamBTurns: $('teamBTurns'),
  teamATurnsCounter: $('teamATurnsCounter'),
  teamBTurnsCounter: $('teamBTurnsCounter'),
  currentNumberA: $('currentNumberA'),
  currentNumberB: $('currentNumberB'),
  diceA: $('diceA'),
  diceB: $('diceB'),
  teamABtn: $('teamABtn'),
  teamBBtn: $('teamBBtn'),
  teamAPanel: $('teamAPanel'),
  teamBPanel: $('teamBPanel'),
  tossAnnouncement: $('tossAnnouncement'),
  turnIndicator: $('turnIndicator'),
  totalTurns: $('totalTurns'),
  resultAnnouncement: $('resultAnnouncement'),
  restartBtn: $('restartBtn'),
  historyBtn: $('historyBtn'),
  leaderboardBtn: $('leaderboardBtn'),
  historySection: $('historySection'),
  leaderboardSection: $('leaderboardSection'),
  historyList: $('historyList'),
  leaderboardList: $('leaderboardList'),
  closeHistory: $('closeHistory'),
  closeLeaderboard: $('closeLeaderboard'),
  themeToggle: $('themeToggle'),
  statTotalGames: $('statTotalGames'),
  statTotalRolls: $('statTotalRolls'),
  statFinishedGames: $('statFinishedGames'),
  statTeamAWins: $('statTeamAWins'),
  statTeamBWins: $('statTeamBWins'),
  statDraws: $('statDraws'),
  rollSound: $('rollSound'),
  winSound: $('winSound'),
};

let gameId = null;
let currentTurn = 0;
let turnNum = 5;
let turnOf = null;
let teamAName = 'Team A';
let teamBName = 'Team B';
let teamAScore = 0;
let teamBScore = 0;
let teamATurns = 0;
let teamBTurns = 0;
let isRolling = false;

function setDiceIcon(diceEl, value) {
  const icon = diceEl.querySelector('i');
  icon.className = `fas fa-${DICE_ICONS[value]}`;
}

function playSound(el) {
  el.currentTime = 0;
  el.play().catch(() => {});
}

function showSection(section) {
  [els.setupSection, els.gameSection, els.statsSection].forEach(s => s.classList.add('hidden'));
  section.classList.remove('hidden');
}

function setButtonsDisabled(val) {
  els.teamABtn.disabled = val;
  els.teamBBtn.disabled = val;
}

function updateTurnIndicator() {
  if (!turnOf) {
    els.turnIndicator.innerHTML = '<i class="fas fa-hourglass-half"></i> Waiting for toss...';
    els.turnIndicator.className = 'turn-indicator waiting';
    return;
  }
  const name = turnOf === 'A' ? teamAName : teamBName;
  els.turnIndicator.innerHTML = `<i class="fas fa-dice"></i> ${name}'s Turn`;
  els.turnIndicator.className = 'turn-indicator active-turn';
}

function updateActivePanel() {
  els.teamAPanel.classList.toggle('active', turnOf === 'A');
  els.teamBPanel.classList.toggle('active', turnOf === 'B');
}

function updateScores() {
  els.teamAScore.textContent = teamAScore;
  els.teamBScore.textContent = teamBScore;
  els.teamATurns.textContent = teamATurns;
  els.teamBTurns.textContent = teamBTurns;
  els.teamATurnsCounter.textContent = teamATurns;
  els.teamBTurnsCounter.textContent = teamBTurns;
}

function showResult(winner) {
  const el = els.resultAnnouncement;
  el.classList.remove('winner-a', 'winner-b', 'draw');
  if (winner === 'A') {
    el.innerHTML = `<i class="fas fa-trophy"></i> ${teamAName} Wins!`;
    el.classList.add('winner-a');
    playSound(els.winSound);
  } else if (winner === 'B') {
    el.innerHTML = `<i class="fas fa-trophy"></i> ${teamBName} Wins!`;
    el.classList.add('winner-b');
    playSound(els.winSound);
  } else {
    el.innerHTML = '<i class="fas fa-handshake"></i> Match Draw!';
    el.classList.add('draw');
  }
  setButtonsDisabled(true);
  updateActivePanel();
}

async function handleRoll(team) {
  if (isRolling) return;
  if (!gameId) return;
  if (turnOf !== team) return;

  isRolling = true;
  setButtonsDisabled(true);

  const diceEl = team === 'A' ? els.diceA : els.diceB;
  diceEl.classList.add('rolling');
  playSound(els.rollSound);

  try {
    const res = await fetch(`${API_BASE}/games/${gameId}/roll`, { method: 'POST' });
    if (!res.ok) throw new Error('Roll failed');
    const game = await res.json();

    setTimeout(() => {
      diceEl.classList.remove('rolling');

      if (team === 'A') {
        setDiceIcon(els.diceA, game.currentNumberA);
        els.currentNumberA.textContent = game.currentNumberA;
        teamAScore = game.teamAScore;
        teamATurns = game.teamATurns;
      } else {
        setDiceIcon(els.diceB, game.currentNumberB);
        els.currentNumberB.textContent = game.currentNumberB;
        teamBScore = game.teamBScore;
        teamBTurns = game.teamBTurns;
      }

      currentTurn = game.currentTurn;
      turnOf = game.turnOf;
      updateScores();
      updateTurnIndicator();
      updateActivePanel();

      if (game.status === 'finished') {
        showResult(game.winner);
      } else {
        setButtonsDisabled(false);
        if (turnOf === 'A') {
          els.teamABtn.disabled = false;
        } else {
          els.teamBBtn.disabled = false;
        }
      }

      isRolling = false;
    }, 800);

  } catch (err) {
    diceEl.classList.remove('rolling');
    isRolling = false;
    setButtonsDisabled(false);
    if (turnOf === 'A') {
      els.teamABtn.disabled = false;
    } else {
      els.teamBBtn.disabled = false;
    }
    console.error('Roll error:', err);
  }
}

async function startGame() {
  teamAName = els.teamAName.value.trim() || 'Team A';
  teamBName = els.teamBName.value.trim() || 'Team B';
  turnNum = parseInt(els.turns.value, 10);

  els.teamANameDisplay.textContent = teamAName;
  els.teamBNameDisplay.textContent = teamBName;
  els.totalTurns.textContent = turnNum;

  teamAScore = 0;
  teamBScore = 0;
  teamATurns = 0;
  teamBTurns = 0;
  currentTurn = 0;
  turnOf = null;
  isRolling = false;
  els.resultAnnouncement.textContent = '';
  els.resultAnnouncement.className = 'result-announcement';
  setDiceIcon(els.diceA, 1);
  setDiceIcon(els.diceB, 1);
  els.currentNumberA.textContent = '0';
  els.currentNumberB.textContent = '0';
  updateScores();

  els.tossAnnouncement.innerHTML = '<i class="fas fa-spinner fa-pulse"></i> Starting game...';
  showSection(els.gameSection);
  updateTurnIndicator();
  updateActivePanel();
  setButtonsDisabled(true);

  try {
    const res = await fetch(`${API_BASE}/games`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teamAName, teamBName, turns: turnNum }),
    });
    if (!res.ok) throw new Error('Failed to create game');
    const game = await res.json();
    gameId = game.id;
    turnOf = game.turnOf;

    const winnerName = turnOf === 'A' ? teamAName : teamBName;
    els.tossAnnouncement.innerHTML = `<i class="fas fa-star"></i> ${winnerName} won the toss!`;

    if (turnOf === 'A') {
      els.teamABtn.disabled = false;
    } else {
      els.teamBBtn.disabled = false;
    }
    updateTurnIndicator();
    updateActivePanel();
  } catch (err) {
    els.tossAnnouncement.innerHTML = `<i class="fas fa-exclamation-triangle"></i> Error: ${err.message}`;
    setTimeout(() => showSection(els.setupSection), 2000);
    console.error('Start error:', err);
  }
}

function resetToSetup() {
  gameId = null;
  showSection(els.setupSection);
}

async function loadHistory() {
  if (!gameId) return;
  els.historyList.innerHTML = '<p class="no-history"><i class="fas fa-spinner fa-pulse"></i> Loading...</p>';
  els.historySection.classList.remove('hidden');
  try {
    const res = await fetch(`${API_BASE}/games/${gameId}/history`);
    if (!res.ok) throw new Error('Failed to load history');
    const data = await res.json();
    if (!data.history || data.history.length === 0) {
      els.historyList.innerHTML = '<p class="no-history">No rolls yet.</p>';
      return;
    }
    els.historyList.innerHTML = data.history.map(h => {
      const teamName = h.team === 'A' ? teamAName : teamBName;
      const teamClass = h.team === 'A' ? 'a' : 'b';
      return `<div class="history-item">
        <span class="team ${teamClass}"><i class="fas fa-user"></i> ${teamName}</span>
        <span class="value"><i class="fas fa-${DICE_ICONS[h.value]}"></i> ${h.value}</span>
        <span class="turn">Turn ${h.turn}</span>
      </div>`;
    }).join('');
  } catch (err) {
    els.historyList.innerHTML = `<p class="no-history">Error: ${err.message}</p>`;
  }
}

async function loadLeaderboard() {
  els.leaderboardList.innerHTML = '<p class="no-history"><i class="fas fa-spinner fa-pulse"></i> Loading...</p>';
  els.leaderboardSection.classList.remove('hidden');
  try {
    const res = await fetch(`${API_BASE}/leaderboard`);
    if (!res.ok) throw new Error('Failed to load leaderboard');
    const data = await res.json();
    if (!data || data.length === 0) {
      els.leaderboardList.innerHTML = '<p class="no-history">No leaderboard data yet.</p>';
      return;
    }
    const medals = ['gold', 'silver', 'bronze'];
    els.leaderboardList.innerHTML = data.map((entry, i) => {
      const rankIcon = i < 3 ? `<i class="fas fa-medal" style="color: ${medals[i]}"></i>` : `#${i + 1}`;
      return `<div class="leaderboard-item">
        <span class="rank">${rankIcon}</span>
        <span class="name">${entry.name}</span>
        <span class="wins">${entry.wins} win${entry.wins !== 1 ? 's' : ''}</span>
      </div>`;
    }).join('');
  } catch (err) {
    els.leaderboardList.innerHTML = `<p class="no-history">Error: ${err.message}</p>`;
  }
}

async function loadStats() {
  try {
    const res = await fetch(`${API_BASE}/stats`);
    if (!res.ok) throw new Error('Failed to load stats');
    const stats = await res.json();
    els.statTotalGames.textContent = stats.totalGames;
    els.statTotalRolls.textContent = stats.totalRolls;
    els.statFinishedGames.textContent = stats.finishedGames;
    els.statTeamAWins.textContent = stats.winsA;
    els.statTeamBWins.textContent = stats.winsB;
    els.statDraws.textContent = stats.draws;
  } catch (err) {
    console.error('Stats error:', err);
  }
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.body.classList.add('dark');
    els.themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
  } else {
    els.themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
  }
}

function toggleTheme() {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  els.themeToggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
}

els.startBtn.addEventListener('click', startGame);
els.teamABtn.addEventListener('click', () => handleRoll('A'));
els.teamBBtn.addEventListener('click', () => handleRoll('B'));
els.restartBtn.addEventListener('click', resetToSetup);
els.historyBtn.addEventListener('click', loadHistory);
els.leaderboardBtn.addEventListener('click', loadLeaderboard);
els.closeHistory.addEventListener('click', () => els.historySection.classList.add('hidden'));
els.closeLeaderboard.addEventListener('click', () => els.leaderboardSection.classList.add('hidden'));
els.historySection.addEventListener('click', (e) => { if (e.target === els.historySection) els.historySection.classList.add('hidden'); });
els.leaderboardSection.addEventListener('click', (e) => { if (e.target === els.leaderboardSection) els.leaderboardSection.classList.add('hidden'); });
els.themeToggle.addEventListener('click', toggleTheme);

initTheme();
loadStats();
