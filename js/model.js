// Pure game logic. Everything here is worked out from the CSV rows, so the
// files never need to store counts, streaks or levels. No DOM in this file,
// so it can be tested with plain Node.

import { addDays, dayNum, dayOf, numDay, weekStart } from './dates.js';
import { DEFAULT_SETTINGS } from './schema.js';

export const BASE_TYPES = ['oops', 'sparkle', 'quest_start', 'quest_done', 'treat'];

export function settingsMap(rows) {
  const s = { ...DEFAULT_SETTINGS };
  for (const r of rows || []) if (r.key) s[r.key] = r.value;
  return s;
}
const num = (v, d) => (Number.isFinite(+v) && String(v).trim() !== '' ? +v : d);

// ---------------------------------------------------------------- events

// Turns the append-only rows into the current picture: edits applied,
// removed and dropped rows flagged, and a change history kept per event.
export function resolveEvents(rows) {
  const ordered = [...(rows || [])].sort((a, b) =>
    (a.logged_at || a.date || '').localeCompare(b.logged_at || b.date || ''));
  const byId = new Map();
  const list = [];
  for (const r of ordered) {
    if (BASE_TYPES.includes(r.type)) {
      const e = { ...r, removed: false, dispute: null, history: [] };
      byId.set(r.id, e);
      list.push(e);
      continue;
    }
    const t = byId.get(r.replaces_id);
    if (!t) continue;
    const at = r.logged_at || r.date;
    if (r.type === 'edit') {
      const before = { date: t.date, person: t.person, habit: t.habit, note: t.note };
      for (const k of ['date', 'person', 'habit', 'note']) if (r[k] !== undefined && r[k] !== '') t[k] = r[k];
      if (r.note === '-') t.note = '';
      t.history.push({ kind: 'edit', by: r.logged_by, at, before, after: { date: t.date, person: t.person, habit: t.habit, note: t.note } });
    } else if (r.type === 'remove') {
      t.removed = true;
      t.history.push({ kind: 'remove', by: r.logged_by, at, note: r.note });
    } else if (r.type === 'restore') {
      t.removed = false;
      t.history.push({ kind: 'restore', by: r.logged_by, at });
    } else if (r.type === 'dispute') {
      t.dispute = { by: r.logged_by, at, note: r.note, outcome: '' };
      t.history.push({ kind: 'dispute', by: r.logged_by, at, note: r.note });
    } else if (r.type === 'dispute_keep' || r.type === 'dispute_drop') {
      if (t.dispute) t.dispute.outcome = r.type === 'dispute_keep' ? 'kept' : 'dropped';
      if (r.type === 'dispute_drop') t.removed = true;
      t.history.push({ kind: r.type, by: r.logged_by, at });
    }
  }
  list.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.logged_at || '').localeCompare(b.logged_at || ''));
  return list;
}

export const live = events => events.filter(e => !e.removed);

// ---------------------------------------------------------------- seasons

// Trial week, then Season 1 to season1_end, then seasons of season_days.
export function seasons(settings, today) {
  const s = settings;
  const trialStart = s.trial_start || today;
  const trialEnd = addDays(trialStart, num(s.trial_days, 7) - 1);
  const out = [{ n: 0, name: 'Trial week', start: trialStart, end: trialEnd, trial: true }];
  let start = addDays(trialEnd, 1);
  let end = s.season1_end && dayNum(s.season1_end) >= dayNum(start) ? s.season1_end : addDays(start, num(s.season_days, 91) - 1);
  let n = 1;
  for (;;) {
    out.push({ n, name: `Season ${n}`, start, end, trial: false });
    if (dayNum(end) >= dayNum(today) || n > 200) break;
    n++;
    start = addDays(end, 1);
    end = addDays(start, num(s.season_days, 91) - 1);
  }
  return out;
}

export function seasonFor(list, day) {
  return list.find(x => dayNum(day) >= dayNum(x.start) && dayNum(day) <= dayNum(x.end)) || null;
}

// ---------------------------------------------------------------- people

// Walks one person's season day by day. Returns their Oops count, quest
// state, sparkles, streak and a list of derived happy moments (earn-backs)
// for the trail.
export function personSeason(personId, events, season, settings, today) {
  const spq = num(settings.strikes_per_quest, 3);
  const streakDays = num(settings.streak_days, 7);
  const perEarn = num(settings.sparkles_per_earnback, 5);
  const st = {
    person: personId, oops: 0, oopsTotal: 0, sparkles: 0, sparkleProgress: 0,
    questNeeded: false, quest: null, questsDone: 0, earnbacks: [], streakMilestones: 0,
  };
  if (!season) return st;
  const startN = dayNum(season.start);
  const endN = Math.min(dayNum(season.end), dayNum(today));
  const mine = live(events).filter(e => dayNum(dayOf(e.date)) >= startN && dayNum(dayOf(e.date)) <= endN &&
    (e.person === personId || (e.type === 'quest_done' && e.buddy === personId)));
  const byDay = new Map();
  for (const e of mine) {
    const k = dayNum(dayOf(e.date));
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(e);
  }
  const blocked = () => st.questNeeded || !!st.quest;
  const tryEarn = (why, day) => {
    if (season.trial || st.oops <= 0 || blocked()) return false;
    st.oops--;
    st.earnbacks.push({ why, day });
    return true;
  };
  let lastOops = startN - 1;
  for (let d = startN; d <= endN; d++) {
    for (const e of byDay.get(d) || []) {
      if (e.type === 'oops' && e.person === personId) {
        st.oops++; st.oopsTotal++; lastOops = d;
        // A saved-up earn-back clears the new Oops straight away.
        if (!season.trial && st.sparkleProgress >= perEarn && tryEarn('sparkles', numDay(d))) st.sparkleProgress -= perEarn;
        if (!season.trial && st.oops >= spq && !blocked()) st.questNeeded = true;
      } else if (e.type === 'sparkle' && e.person === personId) {
        st.sparkles++;
        if (!season.trial) {
          st.sparkleProgress++;
          if (st.sparkleProgress >= perEarn && tryEarn('sparkles', numDay(d))) st.sparkleProgress -= perEarn;
          // Without an Oops to clear, one earn-back waits (capped).
          st.sparkleProgress = Math.min(st.sparkleProgress, perEarn);
        }
      } else if (e.type === 'quest_start' && e.person === personId) {
        st.questNeeded = false;
        st.quest = { id: e.id, text: e.note, rule: e.habit, start: dayOf(e.date), due: addDays(dayOf(e.date), num(settings.quest_days, 3)) };
      } else if (e.type === 'quest_done') {
        if (e.person === personId && st.quest && e.replaces_id === st.quest.id) {
          st.quest = null; st.oops = 0; st.questsDone++;
        }
        if (e.buddy === personId && !season.trial) {
          st.sparkles++;
          st.sparkleProgress = Math.min(st.sparkleProgress + 1, perEarn);
          if (st.sparkleProgress >= perEarn && tryEarn('sparkles', numDay(d))) st.sparkleProgress -= perEarn;
        }
      }
    }
    if (d < dayNum(today)) {
      const clean = d - lastOops;
      if (clean > 0 && clean % streakDays === 0) {
        st.streakMilestones++;
        tryEarn('streak', numDay(d));
      }
    }
  }
  return st;
}

// Full clean days since the last Oops (today counts once it is over).
export function currentStreak(personId, events, settings, today) {
  const start = settings.trial_start || today;
  let last = dayNum(start) - 1;
  for (const e of live(events)) {
    if (e.type === 'oops' && e.person === personId) last = Math.max(last, dayNum(dayOf(e.date)));
  }
  return Math.max(0, dayNum(today) - last - 1);
}

// Whole-family clean weeks in proper seasons: each one earns ice cream.
export function familyStreak(events, memberIds, seasonList, settings, today) {
  const streakDays = num(settings.streak_days, 7);
  const oopsDays = new Set(live(events).filter(e => e.type === 'oops' && memberIds.includes(e.person)).map(e => dayNum(dayOf(e.date))));
  let earned = 0, cleanNow = 0;
  const earnedDays = [];
  for (const s of seasonList) {
    if (s.trial) continue;
    let last = dayNum(s.start) - 1;
    const end = Math.min(dayNum(s.end), dayNum(today) - 1);
    for (let d = dayNum(s.start); d <= end; d++) {
      if (oopsDays.has(d)) { last = d; continue; }
      if ((d - last) % streakDays === 0) { earned++; earnedDays.push(numDay(d)); }
    }
  }
  // Clean family days so far, counted back from yesterday.
  const startN = dayNum(settings.trial_start || today);
  for (let d = dayNum(today) - 1; d >= startN && !oopsDays.has(d); d--) cleanNow++;
  if (oopsDays.has(dayNum(today))) cleanNow = 0;
  const given = live(events).filter(e => e.type === 'treat').length;
  return { earned, given, owed: Math.max(0, earned - given), cleanNow, earnedDays };
}

// ---------------------------------------------------------------- summary

// One person's season at a glance, for the end-of-season summary: every Oops
// and Sparkle with its note, quests done, earn-backs and best clean streak.
export function seasonSummary(personId, events, season, settings, today) {
  const startN = dayNum(season.start);
  const endN = Math.min(dayNum(season.end), dayNum(today));
  const inSeason = e => { const d = dayNum(dayOf(e.date)); return d >= startN && d <= endN; };
  const ev = live(events).filter(inSeason);
  const oops = ev.filter(e => e.type === 'oops' && e.person === personId);
  const byHabit = {};
  for (const e of oops) byHabit[e.habit] = (byHabit[e.habit] || 0) + 1;
  const sparkles = ev.filter(e => e.type === 'sparkle' && e.person === personId);
  const given = ev.filter(e => e.type === 'sparkle' && e.logged_by === personId && e.person !== personId);
  const quests = ev.filter(e => e.type === 'quest_done' && e.person === personId);
  const helped = ev.filter(e => e.type === 'quest_done' && e.buddy === personId);
  // Longest run of whole days with no Oops, inside the season so far.
  const oopsDays = [...new Set(oops.map(e => dayNum(dayOf(e.date))))].sort((a, b) => a - b);
  const lastFull = dayNum(season.end) < dayNum(today) ? dayNum(season.end) : dayNum(today) - 1;
  let best = 0, prev = startN - 1;
  for (const d of [...oopsDays, lastFull + 1]) { best = Math.max(best, d - prev - 1); prev = d; }
  const st = personSeason(personId, events, season, settings, today);
  return {
    person: personId, oops, byHabit, sparkles, given, quests, helped,
    earnbacks: st.earnbacks, oopsLeft: st.oops, bestStreak: Math.max(0, best),
  };
}

// ---------------------------------------------------------------- pet

export const STAGES = ['egg', 'baby', 'toddler', 'kid', 'super'];

export function petState({ events, settings, seasonList, people, today, nowMoment }) {
  const current = seasonFor(seasonList, today);
  const done = seasonList.filter(s => !s.trial && dayNum(s.end) < dayNum(today)).length;
  const stage = settings.hatched_on ? Math.min(STAGES.length - 1, 1 + done) : 0;
  const recent = live(events).filter(e => dayNum(today) - dayNum(dayOf(e.date)) <= 1);
  const oops = recent.filter(e => e.type === 'oops').length;
  const sparkles = recent.filter(e => e.type === 'sparkle' || e.type === 'quest_done').length;
  const justOops = nowMoment && live(events).some(e => e.type === 'oops' && minutesBetween(e.date, nowMoment) <= 90 && minutesBetween(e.date, nowMoment) >= 0);
  let mood = 'ok';
  if (sparkles > oops) mood = 'happy';
  else if (oops > sparkles + 1) mood = 'sleepy';
  if (justOops && mood !== 'happy') mood = 'puzzled';
  const level = (people || []).reduce((a, p) => a + (p.streakMilestones || 0), 0);
  return { stage, stageName: STAGES[stage], mood, level, season: current };
}

function minutesBetween(a, b) {
  const t = m => {
    const n = dayNum(m) * 1440;
    const hh = +String(m).slice(11, 13) || 0, mm = +String(m).slice(14, 16) || 0;
    return n + hh * 60 + mm;
  };
  return t(b) - t(a);
}

// ---------------------------------------------------------------- boards

export function leaderboards(members, events, settings, season, today) {
  const ev = live(events);
  const inSeason = e => season && dayNum(dayOf(e.date)) >= dayNum(season.start) && dayNum(dayOf(e.date)) <= dayNum(season.end);
  const streak = members.map(m => ({ id: m.id, value: currentStreak(m.id, events, settings, today) }))
    .sort((a, b) => b.value - a.value);
  const given = members.map(m => ({ id: m.id, value: ev.filter(e => e.type === 'sparkle' && e.logged_by === m.id && e.person !== m.id && inSeason(e)).length }))
    .sort((a, b) => b.value - a.value);
  return { streak, given };
}

// Oops per week (Monday start) per habit, oldest first.
export function weeklyTrend(events, habits, settings, today, maxWeeks = 12) {
  const first = weekStart(settings.trial_start || today);
  const last = weekStart(today);
  const weeks = [];
  for (let w = dayNum(first); w <= dayNum(last); w += 7) weeks.push(numDay(w));
  const shown = weeks.slice(-maxWeeks);
  const series = habits.map(h => ({
    habit: h.id,
    values: shown.map(w => live(events).filter(e => e.type === 'oops' && e.habit === h.id && weekStart(dayOf(e.date)) === w).length),
  }));
  return { weeks: shown, series };
}

// ---------------------------------------------------------------- old council

// Works out where a proposal stands. Votes are replayed in time order and the
// first decisive moment sticks. A grown-up decision (status set in the file)
// always wins: that is the parents' final say.
export function proposalStatus(p, votes, members, settings, today) {
  if (p.status && p.status !== 'proposed') return { status: p.status, agreed_on: p.agreed_on, tally: tally(p, votes, members) };
  const n = members.length;
  const need = Math.floor(n / 2) + 1;
  const mine = votes.filter(v => v.proposal_id === p.id).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const latest = new Map();
  for (const v of mine) {
    latest.set(v.member, v.vote);
    const t = count(latest);
    if (t.up >= need) return { status: 'agreed', agreed_on: dayOf(v.date), tally: t };
    if (t.down > n - need) return { status: 'declined', agreed_on: '', tally: t };
  }
  const t = count(latest);
  if (t.talk > 0) return { status: 'council', agreed_on: '', tally: t };
  const days = num(settings.proposal_days, 7);
  if (p.proposed_on && dayNum(today) - dayNum(p.proposed_on) >= days) return { status: 'expired', agreed_on: '', tally: t };
  return { status: 'open', agreed_on: '', tally: t };
}

function count(latest) {
  const t = { up: 0, talk: 0, down: 0, voters: [...latest.keys()] };
  for (const v of latest.values()) if (t[v] !== undefined) t[v]++;
  return t;
}
function tally(p, votes, members) {
  const latest = new Map();
  for (const v of votes.filter(v => v.proposal_id === p.id).sort((a, b) => (a.date || '').localeCompare(b.date || ''))) latest.set(v.member, v.vote);
  return count(latest);
}

// Grown-ups now add and edit rules directly, so there is no more voting.
// Suggestions from the old Family Council still count if the votes already
// passed them; any others become "ideas" a grown-up can add or clear.
export function withStatus(rules, votes, members, settings, today) {
  return rules.map(r => {
    const s = proposalStatus(r, votes, members, settings, today);
    return { ...r, ...s, status: ['open', 'council', 'expired'].includes(s.status) ? 'idea' : s.status };
  });
}

export const activeHabits = rules => rules.filter(r => r.type === 'habit' && r.status === 'agreed');

// A habit's owner column lists who it is for, as member ids separated by
// spaces or commas. Empty means everyone.
export const habitPeople = r => String(r?.owner || '').split(/[\s,;]+/).filter(Boolean);
export const habitApplies = (r, personId) => { const p = habitPeople(r); return !p.length || p.includes(personId); };
export const habitsFor = (rules, personId) => activeHabits(rules).filter(r => habitApplies(r, personId));
export const MAX_HABITS_EACH = 5;
export const questList = (rules, personId) => rules.filter(r => r.type === 'quest' && r.owner === personId && r.status === 'agreed');

export function petName(rules, settings) {
  const names = rules.filter(r => r.type === 'name' && r.status === 'agreed')
    .sort((a, b) => (a.agreed_on || '').localeCompare(b.agreed_on || ''));
  return names.length ? names[names.length - 1].text : settings.pet_name || 'Mochi';
}

// Picks up to 5 quests for the wheel, varied but stable for the day.
export function wheelQuests(list, seed = '') {
  if (list.length <= 5) return list;
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, 5);
}

// ---------------------------------------------------------------- all of it

export function buildState(data, today, nowMoment) {
  const settings = settingsMap(data.settings);
  const members = [...(data.members || [])].sort((a, b) => (+a.sort || 0) - (+b.sort || 0));
  const events = resolveEvents(data.events);
  const seasonList = seasons(settings, today);
  const season = seasonFor(seasonList, today) || seasonList[seasonList.length - 1];
  const rules = withStatus(data.rules || [], data.votes || [], members, settings, today);
  const people = members.map(m => ({
    ...m,
    ...personSeason(m.id, events, season, settings, today),
    streak: currentStreak(m.id, events, settings, today),
  }));
  const family = familyStreak(events, members.map(m => m.id), seasonList, settings, today);
  const pet = petState({ events, settings, seasonList, people, today, nowMoment });
  return {
    settings, members, events, seasonList, season, rules, people, family, pet,
    habits: activeHabits(rules), petName: petName(rules, settings),
    boards: leaderboards(members, events, settings, season, today),
  };
}
