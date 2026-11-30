import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, toCSV } from '../js/csv.js';
import { buildState, resolveEvents, seasons, withStatus, seasonSummary, personSeason, settingsMap, currentStreak, familyStreak } from '../js/model.js';
import { seedData } from '../js/schema.js';
import { weekStart, addDays } from '../js/dates.js';

const T0 = '2026-11-30';
let n = 0;
const ev = (o) => ({ id: 'e' + (++n), logged_by: 'sun', note: '', habit: 'h-seatbelt', replaces_id: '', buddy: '', logged_at: '2026-01-01T00:00:00.' + String(n).padStart(3, '0'), ...o });
const base = () => { const d = seedData(T0); return d; };
const S = settingsMap(base().settings);

test('csv round trip keeps commas, quotes, newlines and Chinese', () => {
  const rows = [{ a: 'hi, "you"', b: 'line1\nline2' }, { a: '瑞琪', b: '' }];
  const back = parseCSV(toCSV(['a', 'b'], rows));
  assert.deepEqual(back.header, ['a', 'b']);
  assert.deepEqual(back.rows, rows);
});

test('seasons: trial week, then season 1 to 31 Dec, then 91-day seasons', () => {
  const list = seasons(S, '2027-02-01');
  assert.equal(list[0].start, '2026-11-30'); assert.equal(list[0].end, '2026-12-06');
  assert.equal(list[1].start, '2026-12-07'); assert.equal(list[1].end, '2026-12-31');
  assert.equal(list[2].start, '2027-01-01'); assert.equal(list[2].end, addDays('2027-01-01', 90));
});

test('edits, removals and dropped disputes', () => {
  n = 0;
  const rows = [
    ev({ type: 'oops', person: 'ruizhen', date: '2026-12-08T08:00' }),
    ev({ type: 'oops', person: 'ruiqi', date: '2026-12-08T09:00' }),
    ev({ type: 'oops', person: 'sun', date: '2026-12-08T10:00' }),
  ];
  rows.push(ev({ type: 'edit', replaces_id: 'e1', date: '2026-12-09T08:00', logged_by: 'mum' }));
  rows.push(ev({ type: 'remove', replaces_id: 'e2', logged_by: 'mum' }));
  rows.push(ev({ type: 'dispute', replaces_id: 'e3', logged_by: 'sun' }));
  rows.push(ev({ type: 'dispute_drop', replaces_id: 'e3', logged_by: 'ruiqi' }));
  const r = resolveEvents(rows);
  const e1 = r.find(e => e.id === 'e1');
  assert.equal(e1.date, '2026-12-09T08:00');
  assert.equal(e1.history[0].before.date, '2026-12-08T08:00');
  assert.equal(r.find(e => e.id === 'e2').removed, true);
  assert.equal(r.find(e => e.id === 'e3').removed, true);
  assert.equal(r.find(e => e.id === 'e3').dispute.outcome, 'dropped');
});

test('three Oops need a Helper Quest, finishing it resets to zero', () => {
  n = 0;
  const season = seasons(S, '2026-12-20')[1];
  const rows = [1, 2, 3].map(i => ev({ type: 'oops', person: 'ruizhen', date: addDays('2026-12-07', i) + 'T08:00' }));
  let st = personSeason('ruizhen', resolveEvents(rows), season, S, '2026-12-11');
  assert.equal(st.oops, 3); assert.equal(st.questNeeded, true);
  rows.push(ev({ type: 'quest_start', person: 'ruizhen', date: '2026-12-11T09:00', note: 'Match socks', habit: 'q-rz-1' }));
  st = personSeason('ruizhen', resolveEvents(rows), season, S, '2026-12-11');
  assert.equal(st.questNeeded, false); assert.equal(st.quest.due, '2026-12-14');
  rows.push(ev({ type: 'quest_done', person: 'ruizhen', replaces_id: 'e4', date: '2026-12-12T09:00', buddy: 'ruiqi' }));
  st = personSeason('ruizhen', resolveEvents(rows), season, S, '2026-12-12');
  assert.equal(st.oops, 0); assert.equal(st.quest, null); assert.equal(st.questsDone, 1);
  const buddy = personSeason('ruiqi', resolveEvents(rows), season, S, '2026-12-12');
  assert.equal(buddy.sparkles, 1);
});

test('trial week only records: no quests, no earn-backs', () => {
  n = 0;
  const trial = seasons(S, T0)[0];
  const rows = [1, 2, 3].map(i => ev({ type: 'oops', person: 'sun', date: `2026-12-0${i}T08:00` }));
  const st = personSeason('sun', resolveEvents(rows), trial, S, '2026-12-05');
  assert.equal(st.oops, 3); assert.equal(st.questNeeded, false);
});

test('five sparkles earn one Oops back; a clean week earns one back', () => {
  n = 0;
  const season = seasons(S, '2026-12-31')[1];
  const rows = [ev({ type: 'oops', person: 'ruiqi', date: '2026-12-07T08:00' }), ev({ type: 'oops', person: 'ruiqi', date: '2026-12-07T09:00' })];
  for (let i = 0; i < 5; i++) rows.push(ev({ type: 'sparkle', person: 'ruiqi', date: '2026-12-08T1' + i + ':00' }));
  let st = personSeason('ruiqi', resolveEvents(rows), season, S, '2026-12-09');
  assert.equal(st.oops, 1); assert.equal(st.earnbacks[0].why, 'sparkles');
  // 7 clean days after 7 Dec complete at the end of 14 Dec.
  st = personSeason('ruiqi', resolveEvents(rows), season, S, '2026-12-15');
  assert.equal(st.oops, 0); assert.equal(st.earnbacks[1].why, 'streak');
});

test('streak counts full clean days', () => {
  n = 0;
  const rows = resolveEvents([ev({ type: 'oops', person: 'sun', date: '2026-12-01T08:00' })]);
  assert.equal(currentStreak('sun', rows, S, '2026-12-01'), 0);
  assert.equal(currentStreak('sun', rows, S, '2026-12-04'), 2);
  assert.equal(currentStreak('mum', rows, S, '2026-12-04'), 4);
});

test('family clean week earns ice cream (not in the trial)', () => {
  const list = seasons(S, '2026-12-20');
  const f = familyStreak([], ['sun', 'mum'], list, S, '2026-12-20');
  assert.equal(f.earned, 1); // 7..13 Dec clean; the second week ends on the 20th, not over yet
  assert.equal(f.owed, 1);
});

test('old council suggestions: passed votes still count, the rest become ideas', () => {
  const members = base().members;
  const p = { id: 'p1', type: 'quest', status: 'proposed', proposed_on: '2026-12-01' };
  const v = (member, vote, d) => ({ proposal_id: 'p1', member, vote, date: d });
  const passed = [v('ruiqi', 'up', '2026-12-01T10:00'), v('ruizhen', 'up', '2026-12-01T11:00'), v('mum', 'up', '2026-12-02T08:00')];
  assert.equal(withStatus([p], passed, members, S, '2026-12-02')[0].status, 'agreed');
  assert.equal(withStatus([p], [v('ruiqi', 'talk', '2026-12-01T10:00')], members, S, '2026-12-03')[0].status, 'idea');
  assert.equal(withStatus([p], [], members, S, '2026-12-20')[0].status, 'idea');
  assert.equal(withStatus([{ ...p, status: 'agreed' }], [], members, S, '2026-12-20')[0].status, 'agreed');
  // New families start with the example quests already on their lists.
  assert.equal(buildState(base(), T0, T0 + 'T12:00').rules.filter(r => r.type === 'quest' && r.status === 'agreed').length, 12);
});

test('season summary: Oops by habit with notes, sparkles in and out, best clean streak', () => {
  n = 0;
  const d = base();
  d.events = [
    ev({ type: 'oops', person: 'ruizhen', date: '2026-12-08T08:00', habit: 'h-seatbelt', note: 'forgot in the car park' }),
    ev({ type: 'oops', person: 'ruizhen', date: '2026-12-09T18:00', habit: 'h-table', note: '' }),
    ev({ type: 'oops', person: 'ruizhen', date: '2026-12-20T08:00', habit: 'h-seatbelt', note: 'again' }),
    ev({ type: 'oops', person: 'ruizhen', date: '2026-12-02T08:00', habit: 'h-seatbelt' }), // trial week, not Season 1
    ev({ type: 'sparkle', person: 'ruizhen', date: '2026-12-10T19:00', note: 'Kind words', logged_by: 'ruiqi' }),
    ev({ type: 'sparkle', person: 'ruiqi', date: '2026-12-11T19:00', note: 'Helped', logged_by: 'ruizhen' }),
  ];
  const st = buildState(d, '2027-01-03', '2027-01-03T12:00');
  const s1 = st.seasonList.find(s => s.n === 1);
  const sum = seasonSummary('ruizhen', st.events, s1, st.settings, '2027-01-03');
  assert.equal(sum.oops.length, 3);
  assert.deepEqual(sum.byHabit, { 'h-seatbelt': 2, 'h-table': 1 });
  assert.equal(sum.oops[0].note, 'forgot in the car park');
  assert.equal(sum.sparkles.length, 1); assert.equal(sum.sparkles[0].logged_by, 'ruiqi');
  assert.equal(sum.given.length, 1);
  assert.equal(sum.bestStreak, 11); // 21 to 31 Dec
});

test('a sparkle can be edited (time) and removed', () => {
  n = 0;
  const rows = [ev({ id: 's1', type: 'sparkle', person: 'ruiqi', date: '2026-11-30T19:00', note: 'Kind words' })];
  rows.push(ev({ type: 'edit', replaces_id: 's1', person: 'ruiqi', habit: '', date: '2026-11-30T08:15', note: 'Kind words' }));
  let out = resolveEvents(rows);
  assert.equal(out[0].date, '2026-11-30T08:15');
  rows.push(ev({ type: 'remove', replaces_id: 's1', person: 'ruiqi' }));
  out = resolveEvents(rows);
  assert.equal(out[0].removed, true);
});

test('buildState on seed data', () => {
  const st = buildState(base(), T0, T0 + 'T12:00');
  assert.equal(st.habits.length, 3);
  assert.equal(st.people.length, 4);
  assert.equal(st.season.trial, true);
  assert.equal(st.pet.stage, 0);
  assert.equal(st.petName, 'Mochi');
  assert.equal(weekStart('2026-12-02'), '2026-11-30');
});

test('habits can be just for some people', async () => {
  const { habitsFor, habitPeople } = await import('../js/model.js');
  const rules = [
    { id: 'a', type: 'habit', status: 'agreed', owner: '' },
    { id: 'b', type: 'habit', status: 'agreed', owner: 'ruizhen' },
    { id: 'c', type: 'habit', status: 'agreed', owner: 'ruiqi ruizhen' },
    { id: 'd', type: 'habit', status: 'open', owner: 'ruizhen' },
  ];
  assert.deepEqual(habitsFor(rules, 'ruizhen').map(r => r.id), ['a', 'b', 'c']);
  assert.deepEqual(habitsFor(rules, 'sun').map(r => r.id), ['a']);
  assert.deepEqual(habitPeople({ owner: 'ruiqi, ruizhen' }), ['ruiqi', 'ruizhen']);
});
