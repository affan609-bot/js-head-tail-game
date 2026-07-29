const assert = require('assert');
const http = require('http');

const BASE = 'http://localhost:3000/api';
let gameId = null;

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const opts = {
      method,
      hostname: 'localhost',
      port: 3000,
      path: `/api${path}`,
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000,
    };
    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    return async () => {
      try {
        await fn();
        passed++;
        console.log(`  ✓ ${name}`);
      } catch (err) {
        failed++;
        console.log(`  ✗ ${name}: ${err.message}`);
      }
    };
  }

  const tests = [
    test('POST /api/games - create a new game', async () => {
      const res = await request('POST', '/games', {
        teamAName: 'Alpha',
        teamBName: 'Beta',
        turns: 3,
      });
      assert.strictEqual(res.status, 201);
      assert.ok(res.body.id);
      assert.strictEqual(res.body.teamAName, 'Alpha');
      assert.strictEqual(res.body.teamBName, 'Beta');
      assert.strictEqual(res.body.turnNum, 3);
      assert.strictEqual(res.body.status, 'playing');
      assert.ok(['A', 'B'].includes(res.body.tossWinner));
      assert.strictEqual(res.body.teamAScore, 0);
      assert.strictEqual(res.body.teamBScore, 0);
      assert.strictEqual(res.body.history.length, 0);
      gameId = res.body.id;
    }),

    test('POST /api/games - create game with default values', async () => {
      const res = await request('POST', '/games', {});
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.teamAName, 'Team A');
      assert.strictEqual(res.body.teamBName, 'Team B');
      assert.strictEqual(res.body.turnNum, 5);
    }),

    test('GET /api/games/:id - get game by id', async () => {
      const res = await request('GET', `/games/${gameId}`);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.id, gameId);
      assert.strictEqual(res.body.teamAName, 'Alpha');
    }),

    test('GET /api/games/:id - 404 for non-existent game', async () => {
      const res = await request('GET', '/games/NONEXISTENT');
      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.error, 'Game not found');
    }),

    test('POST /api/games/:id/roll - roll dice for a team', async () => {
      const res = await request('POST', `/games/${gameId}/roll`);
      assert.strictEqual(res.status, 200);
      assert.ok(res.body.currentNumberA > 0 || res.body.currentNumberB > 0);
      assert.strictEqual(res.body.history.length, 1);
      const roll = res.body.history[0];
      assert.ok(roll.value >= 1 && roll.value <= 6);
      assert.ok(['A', 'B'].includes(roll.team));
    }),

    test('POST /api/games/:id/roll - 400 for finished game', async () => {
      const createRes = await request('POST', '/games', { teamAName: 'X', teamBName: 'Y', turns: 1 });
      const id = createRes.body.id;
      await request('POST', `/games/${id}/roll`);
      await request('POST', `/games/${id}/roll`);
      const res = await request('POST', `/games/${id}/roll`);
      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.error, 'Game already finished');
    }),

    test('GET /api/games/:id/history - get roll history', async () => {
      const res = await request('GET', `/games/${gameId}/history`);
      assert.strictEqual(res.status, 200);
      assert.ok(Array.isArray(res.body.history));
      assert.ok(res.body.history.length >= 1);
    }),

    test('GET /api/leaderboard - get leaderboard', async () => {
      const res = await request('GET', '/leaderboard');
      assert.strictEqual(res.status, 200);
      assert.ok(Array.isArray(res.body));
      assert.ok(res.body.length >= 0);
    }),

    test('GET /api/stats - get stats', async () => {
      const res = await request('GET', '/stats');
      assert.strictEqual(res.status, 200);
      assert.ok(res.body.totalGames >= 2);
      assert.ok(res.body.totalRolls >= 3);
    }),

    test('DELETE /api/games/:id - delete a game', async () => {
      const createRes = await request('POST', '/games', { teamAName: 'Del', teamBName: 'Ete', turns: 1 });
      const id = createRes.body.id;
      const res = await request('DELETE', `/games/${id}`);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.message, 'Game deleted');
      const getRes = await request('GET', `/games/${id}`);
      assert.strictEqual(getRes.status, 404);
    }),

    test('DELETE /api/games/:id - 404 for non-existent game', async () => {
      const res = await request('DELETE', '/games/NONEXISTENT');
      assert.strictEqual(res.status, 404);
    }),
  ];

  console.log('\nAPI Tests\n');
  for (const t of tests) {
    await t();
  }

  console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Test runner error:', err);
  process.exit(1);
});
