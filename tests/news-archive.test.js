'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { easternDate, publicationDay, recapArchiveFlags, applyArchive } = require('../public/news-archive');

test('a sport with no recap for exactly four weeks moves entirely to the archive', () => {
  assert.deepEqual(recapArchiveFlags(['2026-11-01', '2026-12-01'], '2026-12-29'), [true, true]);
  assert.deepEqual(recapArchiveFlags(['2026-12-01'], '2026-12-29'), [true]);
});

test('an active sport keeps recent recaps and archives individual 30-day-old recaps', () => {
  assert.deepEqual(recapArchiveFlags(['2026-11-29','2026-11-30','2026-12-02','2026-12-29'], '2026-12-29'), [true,false,false,false]);
});

test('adding a new recap reactivates a sport; no date ordering assumption', () => {
  assert.deepEqual(recapArchiveFlags(['2026-12-01','2026-11-25'], '2026-12-29'), [true,true]);
  assert.deepEqual(recapArchiveFlags(['2026-12-29','2026-12-01','2026-11-25'], '2026-12-29'), [false,false,true]);
});

test('missing or invalid dates do not cause all recaps to disappear', () => {
  assert.deepEqual(recapArchiveFlags(['2026-12-01',null,'2026-02-30'], '2026-12-29'), [false,false,false]);
  assert.deepEqual(recapArchiveFlags([], '2026-12-29'), []);
  assert.equal(publicationDay('2026-02-30'), null);
});

test('calendar dates use Eastern time across midnight and DST changes', () => {
  assert.equal(easternDate(new Date('2026-12-29T03:00:00Z')), '2026-12-28');
  assert.equal(easternDate(new Date('2026-12-29T05:00:00Z')), '2026-12-29');
  assert.deepEqual(recapArchiveFlags(['2026-10-12'], '2026-11-09'), [true]);
});
