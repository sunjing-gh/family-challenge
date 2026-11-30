// The CSV files in the private data repo, their columns, and the starter data.
import { localDay } from './dates.js';

export const FILES = {
  events: { path: 'events.csv', header: ['id', 'date', 'person', 'type', 'habit', 'note', 'logged_by', 'replaces_id', 'logged_at', 'buddy'] },
  members: { path: 'members.csv', header: ['id', 'name', 'role', 'buddy', 'color', 'sort', 'buddy_name'] },
  rules: { path: 'rules.csv', header: ['id', 'type', 'text', 'icon', 'owner', 'status', 'agreed_on', 'proposed_by', 'proposed_on', 'locked', 'decided_by'] },
  votes: { path: 'votes.csv', header: ['proposal_id', 'member', 'vote', 'date'] },
  settings: { path: 'settings.csv', header: ['key', 'value'] },
};

export const DEFAULT_SETTINGS = {
  pet_name: 'Mochi',
  trial_start: '',          // filled in on setup day
  trial_days: '7',
  season1_end: '2026-12-31',
  season_days: '91',        // later seasons: about 3 months (guess, grown-ups can change it)
  strikes_per_quest: '3',
  streak_days: '7',
  sparkles_per_earnback: '5',
  quest_days: '3',
  proposal_days: '7',
  oops_icon: 'cloud',       // cloud | banana | zzz | paint (still to be picked by the family)
  hatched_on: '',
  pin_hash: '',
  pin_salt: '',
  key_expires: '',
  buddies_v2: '1',         // set once the Nov 2026 buddy switch has run
};

// Buddies the family picked in Nov 2026. Families set up before then are
// switched over once (see app.js); anyone can change theirs again after.
export const BUDDY_SWITCH = { key: 'buddies_v2', to: { sun: ['dog', 'Biscuit'], mum: ['cow', 'Moomoo'], ruiqi: ['chick', 'Peep'], ruizhen: ['turtle', 'Shelby'] } };

export function seedData(today = localDay()) {
  const members = [
    { id: 'sun', name: 'Sun', role: 'adult', buddy: 'dog', color: 'mint', sort: '1', buddy_name: 'Biscuit' },
    { id: 'mum', name: 'Mum', role: 'adult', buddy: 'cow', color: 'peach', sort: '2', buddy_name: 'Moomoo' },
    { id: 'ruiqi', name: 'Rui Qi', role: 'kid', buddy: 'chick', color: 'lilac', sort: '3', buddy_name: 'Peep' },
    { id: 'ruizhen', name: 'Rui Zhen', role: 'kid', buddy: 'turtle', color: 'butter', sort: '4', buddy_name: 'Shelby' },
  ];
  const agreed = (id, type, text, icon, extra = {}) => ({
    id, type, text, icon, owner: '', status: 'agreed', agreed_on: today, proposed_by: 'sun',
    proposed_on: today, locked: '', decided_by: 'sun', ...extra,
  });
  const quest = (id, owner, text) => ({
    id, type: 'quest', text, icon: 'broom', owner, status: 'agreed', agreed_on: today,
    proposed_by: 'sun', proposed_on: today, locked: '', decided_by: 'sun',
  });
  const rules = [
    agreed('h-seatbelt', 'habit', 'Click in before we go', 'seatbelt', { locked: '1' }),
    agreed('h-table', 'habit', "Stay till the table's done", 'plate'),
    agreed('h-ready', 'habit', 'Ready-to-go checklist', 'backpack'),
    agreed('r-reminder', 'rule', 'One gentle reminder comes before an Oops.', 'bell'),
    agreed('r-grownups', 'rule', 'Only grown-ups can change or remove an Oops.', 'lock'),
    agreed('w-icecream', 'reward', 'A whole clean family week = ice cream for everyone!', 'icecream'),
    // Example quest lists from the spec (guesses). Grown-ups edit them on the Rules page.
    quest('q-rz-1', 'ruizhen', 'Match all the socks in the laundry basket'),
    quest('q-rz-2', 'ruizhen', 'Set and clear the table for one dinner'),
    quest('q-rz-3', 'ruizhen', 'Tidy the shoe area'),
    quest('q-rq-1', 'ruiqi', 'Empty the dishwasher'),
    quest('q-rq-2', 'ruiqi', 'Help vacuum the living room'),
    quest('q-rq-3', 'ruiqi', 'Water all the plants for a week'),
    quest('q-sun-1', 'sun', 'Clean out the car'),
    quest('q-sun-2', 'sun', 'Scrub the bathroom'),
    quest('q-sun-3', 'sun', "No phone during one whole dinner, and play the kids' game of choice"),
    quest('q-mum-1', 'mum', 'Clean out the car'),
    quest('q-mum-2', 'mum', 'Scrub the bathroom'),
    quest('q-mum-3', 'mum', "No phone during one whole dinner, and play the kids' game of choice"),
  ];
  const settings = Object.entries({ ...DEFAULT_SETTINGS, trial_start: today }).map(([key, value]) => ({ key, value }));
  return { members, rules, votes: [], events: [], settings };
}
