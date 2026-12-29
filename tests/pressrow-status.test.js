'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { pressrowGameActive } = require('../pressrow-status');

const now = Date.parse('2026-12-29T18:19:01.144Z');
const preloaded = {
  asOf: '2026-12-29T18:14:14.562Z',
  live: true, status: 'live', hometeam: 'Liberty Center', awayteam: 'Bowsher',
  homescore: 0, awayscore: 0, period: 1, isHalftime: false, isFinal: false,
  gameClock: '', gameClockRunning: false, homeTeamFouls: 0, awayTeamFouls: 0,
  homeFGAttempts: null, awayFGAttempts: null,
  teams: [{ side: 'home', score: 0, teamFouls: 0 }, { side: 'away', score: 0, teamFouls: 0 }]
};

test('preloaded live Hoops feed stays hidden until play begins', () => {
  assert.equal(pressrowGameActive(preloaded, now), false);
  assert.equal(pressrowGameActive({ ...preloaded, gameClock: '8:00' }, now), false);
  assert.equal(pressrowGameActive({ ...preloaded, gameClock: '7:00' }, now), false);
});

test('scoreless game is visible once the game clock is running', () => {
  assert.equal(pressrowGameActive({ ...preloaded, gameClockRunning: true, gameClock: '7:52' }, now), true);
});

test('started game remains visible during a stopped clock', () => {
  assert.equal(pressrowGameActive({ ...preloaded, homescore: 2 }, now), true);
  assert.equal(pressrowGameActive({ ...preloaded, homeTeamFouls: 1 }, now), true);
  assert.equal(pressrowGameActive({ ...preloaded, awayFGAttempts: 1 }, now), true);
  assert.equal(pressrowGameActive({ ...preloaded, period: 2 }, now), true);
  assert.equal(pressrowGameActive({ ...preloaded, isHalftime: true }, now), true);
  assert.equal(pressrowGameActive({ ...preloaded, teams: [{ score: 3 }] }, now), true);
});

test('final, inactive, stale or invalid Hoops feed is hidden despite game activity', () => {
  const active = { ...preloaded, homescore: 40, awayscore: 35, period: 4, gameClockRunning: true };
  assert.equal(pressrowGameActive({ ...active, isFinal: true }, now), false);
  assert.equal(pressrowGameActive({ ...active, status: 'final' }, now), false);
  assert.equal(pressrowGameActive({ ...active, live: false }, now), false);
  assert.equal(pressrowGameActive({ ...active, status: 'scheduled' }, now), false);
  assert.equal(pressrowGameActive({ ...active, asOf: new Date(now - 16 * 60_000).toISOString() }, now), false);
  assert.equal(pressrowGameActive({ ...active, asOf: 'invalid' }, now), false);
  assert.equal(pressrowGameActive({ ...active, asOf: new Date(now + 3 * 60_000).toISOString() }, now), false);
  assert.equal(pressrowGameActive(null, now), false);
});

test('Gridiron retains its existing in-period and freshness rules', () => {
  const active = { updatedAt: new Date(now).toISOString(), snapshot: { quarter: 3, gameStatus: 'live' } };
  assert.equal(pressrowGameActive(active, now), true);
  assert.equal(pressrowGameActive({ ...active, snapshot: { quarter: 4, gameStatus: 'Final' } }, now), false);
  assert.equal(pressrowGameActive({ ...active, snapshot: { quarter: 0 } }, now), false);
  assert.equal(pressrowGameActive({ ...active, updatedAt: new Date(now - 26 * 60_000).toISOString() }, now), false);
});
