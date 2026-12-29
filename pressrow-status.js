'use strict';

// Press Row's feed contains a snapshot, not a definitive game-running flag.
// Treat recent, in-period scorekeeper activity as an active game. The panel
// stays hidden for stale, pregame, final or unavailable feeds.
function pressrowGameActive(feed, now = Date.now()) {
  // Hoops broadcasts expose a live flag and status, but those can be set
  // when a scoreboard is prepared ahead of the game.
  if (feed && typeof feed === 'object' && !Array.isArray(feed) &&
      (typeof feed.live === 'boolean' || 'asOf' in feed)) {
    const state = String(feed.status || '').trim().toLowerCase();
    const timestamp = Date.parse(feed.asOf ?? feed.updatedAt);
    const age = now - timestamp;
    // A preloaded Hoops scoreboard may also say live=true (before tipoff).
    // Require an indication of actual play, not just a connected broadcast,
    // and always give the explicit final flag precedence over the live flag.
    if (feed.live !== true || feed.isFinal === true ||
        !/^(live|in[ _-]?progress|active)$/.test(state) ||
        !Number.isFinite(timestamp) || age < -2 * 60 * 1000 || age > 15 * 60 * 1000) return false;
    const positive = value => (typeof value === 'number' || typeof value === 'string') &&
      Number.isFinite(Number(value)) && Number(value) > 0;
    const period = Number(feed.period);
    const playStats = [
      feed.homescore, feed.awayscore, feed.homeScore, feed.awayScore,
      feed.homeTeamFouls, feed.awayTeamFouls, feed.homeFGAttempts, feed.awayFGAttempts,
      feed.homeFTAttempts, feed.awayFTAttempts
    ];
    if (Array.isArray(feed.teams)) {
      for (const team of feed.teams) {
        if (team && typeof team === 'object') {
          playStats.push(team.score, team.teamFouls, team.fgAttempts, team.ftAttempts);
        }
      }
    }
    // A running game clock is valid evidence even at 0–0. Scores, attempts,
    // fouls, later periods and halftime keep a started game visible during pauses.
    // A stopped or empty first-period clock with no play evidence is pregame.
    return feed.gameClockRunning === true || feed.isHalftime === true ||
      (Number.isInteger(period) && period > 1 && period <= 20) ||
      playStats.some(positive);
  }
  const snapshot = feed?.snapshot;
  if (!snapshot || typeof snapshot !== 'object') return false;
  const state = String(snapshot.gameStatus ?? snapshot.status ?? feed.gameStatus ?? feed.status ?? '').trim().toLowerCase();
  if (/final|finish|complet|end|cancel|postpon|suspend|pregame|pre-game|scheduled|not.started/.test(state)) return false;
  const quarter = Number(snapshot.quarter);
  if (!Number.isInteger(quarter) || quarter < 1 || quarter > 20) return false;
  const rawUpdated = feed.updatedAt;
  const numeric = Number(rawUpdated);
  const timestamp = Number.isFinite(numeric) && numeric > 0
    ? (numeric < 1e11 ? numeric * 1000 : numeric)
    : Date.parse(rawUpdated);
  if (!Number.isFinite(timestamp)) return false;
  const age = now - timestamp;
  if (age < -2 * 60 * 1000 || age > 25 * 60 * 1000) return false;
  // A recently edited scoreboard can be active even if the clock is paused
  // for halftime, a timeout or overtime.
  return true;
}

module.exports = { pressrowGameActive };
