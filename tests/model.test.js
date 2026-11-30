import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, toCSV } from '../js/csv.js';
import { buildState, resolveEvents, seasons, proposalStatus, personSeason, settingsMap, currentStreak, familyStreak } from '../js/model.js';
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

test('voting: majority passes, a 🤔 waits for council, parents overrule, expiry', () => {
  const members = base().members;
  const p = { id: 'p1', status: 'proposed', proposed_on: '2026-12-01' };
  const v = (member, vote, d) => ({ proposal_id: 'p1', member, vote, date: d });
  let r = proposalStatus(p, [v('ruiqi', 'up', '2026-12-01T10:00'), v('ruizhen', 'up', '2026-12-01T11:00')], members, S, '2026-12-02');
  assert.equal(r.status, 'open');
  r = proposalStatus(p, [v('ruiqi', 'up', '2026-12-01T10:00'), v('ruizhen', 'up', '2026-12-01T11:00'), v('mum', 'up', '2026-12-02T08:00')], members, S, '2026-12-02');
  assert.equal(r.status, 'agreed'); assert.equal(r.agreed_on, '2026-12-02');
  r = proposalStatus(p, [v('ruiqi', 'talk', '2026-12-01T10:00')], members, S, '2026-12-20');
  assert.equal(r.status, 'council');
  r = proposalStatus(p, [v('sun', 'down', '2026-12-01T10:00'), v('mum', 'down', '2026-12-01T10:00')], members, S, '2026-12-02');
  assert.equal(r.status, 'declined');
  r = proposalStatus(p, [], members, S, '2026-12-08');
  assert.equal(r.status, 'expired');
  r = proposalStatus({ ...p, status: 'agreed', agreed_on: '2026-12-03' }, [v('sun', 'down', '2026-12-01T10:00')], members, S, '2026-12-05');
  assert.equal(r.status, 'agreed');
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
