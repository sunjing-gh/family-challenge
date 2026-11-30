// The screens: Home, Quests, Family Council, Trail, Stats and Settings,
// plus the sheets for logging an Oops or a Sparkle.
import { h, clear, toast, sheet, confetti, put } from './ui.js';
import { img, drawPet, HABIT_ICONS, BUDDIES, BUDDY_NAMES, TOYS, OOPS_ICONS, COLORS, sprite } from './sprites.js';
import { play } from './sound.js';
import { prettyDay, prettyMoment, shortDay, dayOf, addDays, dayNum, localMoment } from './dates.js';
import { personSeason, questList, wheelQuests, weeklyTrend, habitsFor, habitPeople, MAX_HABITS_EACH } from './model.js';
import { addDevice, signOut } from './setup.js';
import { hashPin } from './crypto.js';

export const pretty = prettyDay;
const ROLE_LABEL = { adult: 'grown-up', kid: 'kid' };
const SPARKLE_IDEAS = ['Buckled up without being asked!', 'Stayed at the table till everyone finished', 'Remembered everything for school', 'Helped someone remember', 'Kind words'];
const COLOR_KEYS = Object.keys(COLORS);
const VOTE_FACE = { up: '👍', talk: '🤔', down: '👎' };

const oopsIcon = app => OOPS_ICONS[app.st.settings.oops_icon] || OOPS_ICONS.cloud;
const buddyImg = (m, size = 40) => img(m.buddy || 'bear', size, { alt: '' });
export const buddyName = m => (m && (m.buddy_name || BUDDY_NAMES[m.buddy])) || 'Buddy';
const habitImg = (r, size = 32) => img(r?.icon || 'star', size, { alt: '' });

// ------------------------------------------------------------------ pet

let petTimer;
// Things Mochi can do when tapped. Each picks a face, a move, a sound,
// something that floats up, and a line for the speech bubble.
const TAP_REACTIONS = [
  { face: 'happy', anim: 'dance', sound: 'sparkle', float: 'sparkle', lines: ['Wheee!', 'Again! Again!', 'I’m doing my happy dance!'] },
  { face: 'happy', anim: 'spin', sound: 'confetti', float: 'star', lines: ['Spinny spin!', 'Look, I can twirl!', 'Ta-da!'] },
  { face: 'happy', anim: 'squish', sound: 'boop', float: 'heart', lines: ['Squish! That tickles!', 'Hehehe!', 'Boop!'] },
  { face: 'happy', anim: 'bounce-big', sound: 'jump', float: 'heart', lines: ['I love you, {name}!', 'Hug time, {name}!', '{name} is my favourite!'] },
  { face: 'sleepy', anim: 'sway', sound: 'snore', float: 'zzz', lines: ['Zzz… oh! Hello!', '*yawn* Five more minutes…', 'I was dreaming of ice cream…'] },
  { face: 'puzzled', anim: 'wobble', sound: 'oops', float: 'sparkle', lines: ['Eep! You surprised me!', 'Whoa! Who’s there?', 'Hmm? What’s that?'] },
  { face: 'happy', anim: 'sway', sound: 'tune', float: 'note', lines: ['La la la ♪', 'Sing with me! ♪', 'Doo-bee-doo ♪'] },
  { face: 'happy', anim: 'squish', sound: 'sneeze', float: 'sparkle', lines: ['Ah… ah… ACHOO!', 'Achoo! Excuse me!'] },
  { face: 'happy', anim: 'dance', sound: 'sparkle', float: 'icecream', lines: ['Is it ice cream time yet?', 'Clean week = ice cream!', 'Yum yum yum!'] },
  { face: 'happy', anim: 'bounce-big', sound: 'jump', float: 'star', lines: ['Did you buckle up today?', 'You’re a star, {name}!', 'High five! ✋'] },
];
const EGG_REACTIONS = [
  { anim: 'wobble', sound: 'boop', lines: ['Tap tap… not yet!', '*wiggle wiggle*', 'Is someone out there?'] },
  { anim: 'squish', sound: 'tick', lines: ['Crack? No, not yet!', 'I’m getting cosy in here.', 'Soon!'] },
];
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
// Faces Mochi can pull when tapped (see drawPet in sprites.js).
const FACES = ['happy', 'wink', 'love', 'surprised', 'silly', 'starry', 'sleepy', 'puzzled'];
// Lets the room (sparkles, bricks) steer the pet drawn by petView.
let petCtl = null;

function floatUp(room, sprite, count = 3) {
  if (!room) return;
  for (let i = 0; i < count; i++) {
    const f = img(sprite, 20 + Math.floor(Math.random() * 10), { cls: 'floaty' });
    // Float up from wherever Mochi is standing.
    const cx = room.querySelector('.pet-wrap')?.offsetLeft ?? room.clientWidth * 0.34;
    f.style.left = (cx - 40 + Math.random() * 80) + 'px';
    f.style.bottom = (60 + Math.random() * 40) + 'px';
    f.style.animationDelay = (i * 0.18) + 's';
    room.append(f);
    setTimeout(() => f.remove(), 2200);
  }
}

function petView(app) {
  const { pet } = app.st;
  const el = h('img', { class: 'px pet ' + (app.petAnim ? 'anim-' + app.petAnim : 'anim-bounce'), alt: `${app.st.petName}, feeling ${pet.mood}. Tap to play!`, role: 'button', tabindex: '0' });
  let frame = 0, face = '', faceUntil = 0, last = -1, lastFace = '', taps = [];
  const paint = () => {
    const blink = frame % 7 === 6;
    const f = Date.now() < faceUntil ? face : app.petAnim === 'wobble' ? 'puzzled' : app.petAnim === 'dance' ? 'happy' : pet.mood;
    el.src = drawPet({ stage: pet.stage, mood: f, level: pet.level, frame, blink: blink && f !== 'happy' }).url;
  };
  paint();
  clearInterval(petTimer);
  petTimer = setInterval(() => { if (!document.body.contains(el)) return clearInterval(petTimer); frame++; paint(); }, 650);
  const react = () => {
    const room = el.closest('.room');
    const bubble = room?.querySelector('.bubble');
    const name = app.member(app.me)?.name || 'friend';
    // Lots of quick taps earn a special celebration.
    const now = Date.now();
    taps = taps.filter(t => now - t < 2500).concat(now);
    let r;
    if (pet.stage === 0) r = pick(EGG_REACTIONS);
    else if (taps.length >= 5) { taps = []; r = { face: 'happy', anim: 'spin', sound: 'confetti', float: 'heart', lines: ['So many taps! I feel SO loved! 💛'] }; confetti(); }
    else {
      let i; do { i = Math.floor(Math.random() * TAP_REACTIONS.length); } while (i === last && TAP_REACTIONS.length > 1);
      last = i; r = TAP_REACTIONS[i];
    }
    play(r.sound);
    // A new expression every tap, never the same one twice running.
    if (r.face) {
      let f; do { f = pick(FACES); } while (f === lastFace);
      lastFace = f; face = f; faceUntil = Date.now() + 2200;
    }
    el.className = 'px pet'; void el.offsetWidth; el.className = 'px pet anim-' + r.anim;
    paint();
    if (bubble) bubble.textContent = pick(r.lines).replace('{name}', name);
    if (r.float) floatUp(room, r.float);
  };
  el.addEventListener('click', e => { e.stopPropagation(); react(); });
  petCtl = {
    el,
    setFace(f, ms = 1800) { face = f; faceUntil = Date.now() + ms; paint(); },
    anim(name) { el.className = 'px pet'; void el.offsetWidth; el.className = 'px pet anim-' + name; },
    say(text) { const b = el.closest('.room')?.querySelector('.bubble'); if (b) b.textContent = text; },
    canMove: pet.stage > 0,
  };
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); react(); } });
  if (app.petAnim) setTimeout(() => { app.petAnim = ''; }, 100);
  return el;
}

function petLine(app) {
  if (app.petMsg) { const m = app.petMsg; app.petMsg = ''; return m; }
  const { pet, family, people, season } = app.st;
  if (pet.stage === 0) return 'I’m still an egg! I hatch when the family agrees the starter rules.';
  if (family.owed > 0) return 'A whole clean family week! Ice cream time! 🍦';
  const spin = people.find(p => p.questNeeded);
  if (spin) return `${spin.name}, it’s time to spin for a Helper Quest!`;
  if (pet.mood === 'happy') return 'So many sparkles! I feel bouncy!';
  if (pet.mood === 'sleepy') return 'I’m a bit sleepy… a sparkle would wake me up!';
  if (pet.mood === 'puzzled') return 'Oh no! You’ve got this, though. 👍';
  if (season?.trial) return 'Trial week! Let’s see how we do.';
  const best = [...people].sort((a, b) => b.streak - a.streak)[0];
  return best && best.streak >= 2 ? `${best.name} is on a ${best.streak}-day streak!` : 'Hi family! Who’s been a star today?';
}

// ------------------------------------------------------------------ home

export function home(app, screen) {
  const { people, family, pet } = app.st;
  const toysUnlocked = TOYS.slice(0, Math.min(TOYS.length, family.earned));
  const bricks = h('button', { class: 'bricks', 'aria-label': 'Toy bricks' }, img(app.bricksUp ? 'tower' : 'bricks', app.bricksUp ? 40 : 44));
  const wrap = h('div', { class: 'pet-wrap', style: app.petX ? { left: app.petX + 'px' } : null }, petView(app));
  const room = h('div', { class: 'room', title: 'Tap anywhere to drop a sparkle' },
    h('div', { class: 'window' }), h('div', { class: 'wall-stripe' }),
    h('div', { class: 'sofa' }, img('sofa', 132)),
    toysUnlocked.map((t, i) => {
      const spot = [{ left: '8px' }, { left: '96px', bottom: '6px' }, { left: '6px', bottom: '40px' }, { left: '30%', bottom: '2px' }, { right: '8px', bottom: '64px' }][i];
      return h('div', { class: 'toy', style: spot }, img(t, t === 'rug' ? 70 : 30));
    }),
    bricks,
    h('div', { class: 'pet-name' }, app.st.petName.toUpperCase()),
    h('div', { class: 'bubble' }, petLine(app)),
    wrap);
  put(screen, room);
  roomPlay(app, room, wrap, bricks);

  if (pet.stage === 0) {
    put(screen, h('div', { class: 'banner section' }, h('b', {}, 'Ready to hatch? '),
      'Read the starter rules together (Council → Rules). When everyone agrees, a grown-up taps hatch.',
      h('div', { class: 'row', style: { marginTop: '6px' } },
        h('button', { class: 'btn yellow tiny', onclick: () => app.go('council') }, 'See the rules'),
        h('button', { class: 'btn primary tiny', onclick: async () => {
          if (!(await app.requireGrown('Hatch the egg'))) return;
          if (await app.setSettings({ hatched_on: app.today() }, `${app.st.petName} hatched!`)) { app.say('Hello, family! I’m here! 💛', 'dance'); confetti(); app.render(); }
        } }, '🥚 Hatch!'))));
  }
  if (family.owed > 0) {
    put(screen, h('div', { class: 'banner pink section' }, img('icecream', 28), ` A whole clean family week! ${family.owed > 1 ? family.owed + ' ice creams' : 'Ice cream'} earned.`,
      h('button', { class: 'btn tiny', style: { marginLeft: '8px' }, onclick: async () => {
        if (!(await app.requireGrown('Ice cream given?'))) return;
        if (await app.addEvent({ type: 'treat', person: '', note: 'Ice cream!' }, 'Treat: ice cream for everyone')) { confetti(); app.render(); }
      } }, 'We had it!')));
  }
  const disputes = app.st.events.filter(e => e.type === 'oops' && !e.removed && e.dispute && !e.dispute.outcome);
  if (disputes.length) {
    put(screen, h('div', { class: 'banner section' }, `🤔 ${disputes.length} Oops need${disputes.length === 1 ? 's' : ''} a second opinion. `,
      h('a', { href: '#', onclick: e => { e.preventDefault(); app.go('trail'); } }, 'Look in the trail')));
  }

  const spq = +app.st.settings.strikes_per_quest || 3;
  const icon = oopsIcon(app);
  put(screen, h('div', { class: 'buddies' }, people.map(p => {
    const shown = Math.min(p.oops, spq);
    return h('button', { class: `buddy bg-${p.color || 'mint'}`, onclick: () => personSheet(app, p.id), 'aria-label': `${p.name}: ${p.oops} Oops, ${p.streak} day streak` },
      p.questNeeded ? h('span', { class: 'flag' }, 'spin!') : p.quest ? h('span', { class: 'flag' }, 'quest') : null,
      buddyImg(p, 44),
      h('div', { class: 'name' }, p.name),
      h('div', { class: 'oops-row' }, p.oops === 0 ? img('sparkle', 18) : Array.from({ length: shown }, () => img(icon.sprite, 22)), p.oops > spq ? `+${p.oops - spq}` : ''),
      h('div', { class: 'streak' }, img('flame', 16), String(p.streak)));
  })));

  put(screen, h('div', { class: 'big-buttons' },
    h('button', { class: 'big-btn oops', onclick: () => oopsSheet(app) }, img(icon.sprite, 40), 'Oops'),
    h('button', { class: 'big-btn sparkle', onclick: () => sparkleSheet(app) }, img('sparkle', 40), 'Sparkle'),
    h('button', { class: 'big-btn quests', onclick: () => app.go('quests') }, img('broom', 40), 'Quests')));
  put(screen, h('p', { class: 'center small muted section' },
    `${app.st.season.name}: ${prettyDay(app.st.season.start)} – ${prettyDay(app.st.season.end)} · `,
    h('a', { href: '#', onclick: e => { e.preventDefault(); app.go('stats'); } }, 'Stats')));
  // Shows when this device last fetched the family's data, with a manual refresh.
  if (app.store?.kind === 'github') {
    const t = app.syncedAt ? new Date(app.syncedAt) : null;
    put(screen, h('p', { class: 'center small muted' },
      t ? `Up to date as of ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')} · ` : '',
      h('a', { href: '#', onclick: async e => { e.preventDefault(); try { await app.reload(false); toast('Up to date!'); } catch { /* toast shown */ } } }, '↻ Refresh')));
  }
}

// Tapping the room drops a sparkle that Mochi runs to catch. Tapping the
// bricks sends Mochi over to build a tower, or knock it down.
function roomPlay(app, room, wrap, bricks) {
  let chase = 0;
  const half = () => (wrap.offsetWidth || 150) / 2;
  const moveTo = (x, then) => {
    const ctl = petCtl;
    const id = ++chase;
    const w = room.clientWidth;
    const target = Math.max(half() - 30, Math.min(w - half() + 30, x));
    const from = wrap.offsetLeft;
    const dist = Math.abs(target - from);
    const ms = Math.min(1400, 250 + dist * 4);
    wrap.style.transition = `left ${ms}ms ease-in-out`;
    wrap.style.left = target + 'px';
    app.petX = target;
    wrap.classList.toggle('face-left', target < from);
    ctl?.anim('hop');
    setTimeout(() => { if (id === chase) then(); }, ms);
  };
  room.addEventListener('click', e => {
    if (e.target.closest('.bubble, .pet-name, .bricks, .pet')) return;
    const box = room.getBoundingClientRect();
    const x = e.clientX - box.left;
    const floorTop = box.height * 0.62;
    const y = Math.max(floorTop + 6, Math.min(box.height - 22, e.clientY - box.top));
    const spark = img('sparkle', 26, { cls: 'dropped' });
    spark.style.left = (x - 13) + 'px'; spark.style.top = (y - 13) + 'px';
    room.querySelectorAll('.dropped').forEach(d => d.remove());
    room.append(spark);
    play('tick');
    const ctl = petCtl;
    if (!ctl?.canMove) { ctl?.anim('wobble'); ctl?.say(pick(['I can’t chase yet, I’m an egg!', 'Ooh, shiny! Soon I’ll catch it!'])); setTimeout(() => spark.remove(), 1500); return; }
    ctl.setFace(pick(['surprised', 'starry']), 1200);
    ctl.say(pick(['Ooh, a sparkle!', 'Mine! Mine!', 'I’m coming!', 'Shiny!']));
    moveTo(x, () => {
      spark.classList.add('caught');
      setTimeout(() => spark.remove(), 400);
      play('sparkle');
      ctl.setFace(pick(['happy', 'love', 'silly']), 1800);
      ctl.anim(pick(['dance', 'bounce-big', 'squish']));
      ctl.say(pick(['Got it! ✨', 'Yum, sparkly!', 'Caught it! Again?', 'Hehe, too slow, sparkle!']));
    });
  });
  bricks.addEventListener('click', e => {
    e.stopPropagation();
    const ctl = petCtl;
    if (!ctl?.canMove) { play('boop'); ctl?.say('Bricks! I’ll play once I hatch.'); return; }
    const bx = bricks.offsetLeft + bricks.offsetWidth / 2;
    ctl.say(app.bricksUp ? 'Watch this…' : 'Building time!');
    moveTo(bx + (bx > room.clientWidth / 2 ? -half() + 20 : half() - 20), () => {
      app.bricksUp = !app.bricksUp;
      bricks.firstChild.replaceWith(img(app.bricksUp ? 'tower' : 'bricks', app.bricksUp ? 40 : 44));
      play(app.bricksUp ? 'jump' : 'oops');
      ctl.setFace(app.bricksUp ? 'starry' : 'silly', 1800);
      ctl.anim(app.bricksUp ? 'bounce-big' : 'wobble');
      ctl.say(app.bricksUp ? pick(['I built a tower! 🏰', 'Look how tall!', 'Ta-da! A tower!']) : pick(['CRASH! Hehehe!', 'Oops-a-daisy! Again!', 'Boom! Let’s build it again!']));
    });
  });
}

// ------------------------------------------------------------------ who

export function whoAmI(app, closable) {
  sheet('Who’s playing on this device?', (body, close) => {
    put(body, h('p', { class: 'small muted' }, 'This is who gets the credit for logging and voting. On the shared tablet, tap yourself each time.'),
      h('div', { class: 'pick-grid' }, app.st.members.map(m => h('button', { class: 'pick' + (app.me === m.id ? ' on' : ''), onclick: () => { app.setMe(m.id); play('boop'); close(); app.render(); } }, buddyImg(m, 44), m.name))));
  }, { onClose: () => { if (!closable && !app.me) setTimeout(() => whoAmI(app, false), 50); } });
}

function needMe(app) {
  if (app.me && app.member(app.me)) return true;
  whoAmI(app, true);
  return false;
}

// ------------------------------------------------------------------ person

function personSheet(app, id) {
  const p = app.person(id);
  const spq = +app.st.settings.strikes_per_quest || 3;
  const per = +app.st.settings.sparkles_per_earnback || 5;
  const icon = oopsIcon(app);
  sheet(p.name, (body, close) => {
    put(body, 
      h('div', { class: 'row' }, h('div', { class: 'center' }, buddyImg(p, 72), h('div', { class: 'small' }, buddyName(p))), h('div', {},
        h('div', {}, h('b', {}, `${p.oops} Oops`), ` of ${spq} `, ...Array.from({ length: Math.min(p.oops, spq) }, () => img(icon.sprite, 20))),
        h('div', {}, img('flame', 18), ` ${p.streak}-day streak`),
        h('div', {}, img('sparkle', 18), ` ${p.sparkles} sparkles this season`),
        app.st.season.trial ? null : h('div', { class: 'small muted' }, `${p.sparkleProgress} of ${per} sparkles toward clearing an Oops`))),
      app.me === p.id || app.isGrown() ? h('div', { class: 'row section' },
        h('button', { class: 'btn tiny', onclick: () => { close(); buddySheet(app, p.id); } }, `✏️ Change ${app.me === p.id ? 'my' : p.name + '’s'} buddy`)) : null,
      p.questNeeded ? h('div', { class: 'banner section' }, 'Time to spin the quest wheel! ', h('button', { class: 'btn tiny yellow', onclick: () => { close(); app.go('quests'); } }, 'Go to Quests')) : null,
      p.quest ? h('div', { class: 'banner section' }, `Helper Quest: ${p.quest.text} (by ${prettyDay(p.quest.due)})`) : null,
      h('div', { class: 'big-buttons' },
        h('button', { class: 'big-btn oops', onclick: () => { close(); oopsSheet(app, id); } }, img(icon.sprite, 32), 'Oops'),
        h('button', { class: 'big-btn sparkle', onclick: () => { close(); sparkleSheet(app, id); } }, img('sparkle', 32), 'Sparkle'),
        h('button', { class: 'big-btn quests', onclick: () => { close(); app.trailFor = id; app.go('trail'); } }, img('scroll', 32), 'Trail')));
  });
}

// Pick a buddy and give it a name. Everyone can change their own; grown-ups
// can change anyone's.
function buddySheet(app, id) {
  const m = app.member(id);
  let buddy = m.buddy, name = buddyName(m);
  sheet(`${m.name}’s buddy`, (body, close) => {
    const draw = () => {
      const input = h('input', { class: 'text', value: name, maxlength: 16, oninput: e => { name = e.target.value; } });
      put(clear(body),
        h('div', { class: 'center' }, img(buddy, 96), h('div', {}, h('b', {}, name || BUDDY_NAMES[buddy]))),
        h('p', { class: 'small' }, 'Pick your buddy'),
        h('div', { class: 'pick-grid' }, BUDDIES.map(b => h('button', { class: 'pick' + (buddy === b ? ' on' : ''), onclick: () => {
          play('boop');
          // Switching buddy takes its name too, unless you already renamed it.
          if (!name || name === BUDDY_NAMES[buddy]) name = BUDDY_NAMES[b];
          buddy = b; draw();
        } }, img(b, 44), BUDDY_NAMES[b]))),
        h('label', { class: 'field' }, 'Buddy’s name', input),
        h('button', { class: 'btn primary block section', onclick: async () => {
          const nm = (input.value || '').trim() || BUDDY_NAMES[buddy];
          if (await app.updateRow('members', id, { buddy, buddy_name: nm }, `${m.name}’s buddy is now ${nm}`)) {
            close(); play('sparkle'); app.say(`Hi ${nm}! 👋`, 'dance'); app.render();
          }
        } }, 'Save'));
    };
    draw();
  });
}

// ------------------------------------------------------------------ oops

function oopsSheet(app, presetPerson) {
  if (!needMe(app)) return;
  const pick = { person: presetPerson || '', habit: '' };
  sheet('Add an Oops', body => {
    const draw = () => {
      clear(body);
      if (!pick.person) {
        put(body, h('p', {}, 'Who?'), h('div', { class: 'pick-grid' }, app.st.members.map(m =>
          h('button', { class: 'pick', onclick: () => { play('boop'); pick.person = m.id; draw(); } }, buddyImg(m, 44), m.name))));
        return;
      }
      if (!pick.habit) {
        const mine = habitsFor(app.st.rules, pick.person);
        put(body, h('p', {}, `Which habit for ${app.name(pick.person)}?`),
          mine.length ? null : h('p', { class: 'small muted' }, 'No habits for this person yet.'),
          h('div', { class: 'pick-grid' }, mine.map(r =>
          h('button', { class: 'pick', onclick: () => { play('boop'); pick.habit = r.id; draw(); } }, habitImg(r, 40), r.text))),
          presetPerson ? null : h('button', { class: 'btn ghost tiny section', onclick: () => { pick.person = ''; draw(); } }, '← Back'));
        return;
      }
      const habit = app.habit(pick.habit);
      const note = h('input', { class: 'text', placeholder: 'e.g. left for the trampoline', maxlength: 120 });
      const when = h('input', { class: 'text', type: 'datetime-local', value: app.now(), min: app.st.settings.trial_start + 'T00:00', max: app.now() });
      put(body, 
        h('div', { class: 'row' }, buddyImg(app.member(pick.person), 40), h('b', {}, app.name(pick.person)), '·', habitImg(habit, 28), habit.text),
        h('div', { class: 'card butter section' }, h('b', {}, 'Was there one gentle reminder first?'),
          h('p', { class: 'small' }, 'We always give one friendly reminder before an Oops.'),
          h('button', { class: 'btn yellow block', onclick: () => reminder(app, pick.person, habit) }, '🔔 Not yet: give the reminder now')),
        h('details', { class: 'section' }, h('summary', {}, 'Add a note or change the time'),
          h('label', { class: 'field' }, 'Note (optional)', note),
          h('label', { class: 'field' }, 'When', when)),
        h('button', { class: 'btn warn block section', onclick: async () => {
          if (!okWhen(app, when.value)) return;
          const date = when.value || app.now();
          const row = await app.addEvent({ type: 'oops', person: pick.person, habit: pick.habit, note: note.value.trim(), date },
            `Oops: ${app.name(pick.person)} · ${habit.text} (logged by ${app.name(app.me)})`);
          if (!row) return;
          document.querySelector('.sheet-back')?.remove();
          play('oops');
          toast(`Oops saved for ${app.name(pick.person)}`);
          const p = app.person(pick.person);
          app.say(p.questNeeded ? `Oh no! That’s ${p.oops} for ${p.name}. Time for a Helper Quest!` : `Oh no! You’ve got this, ${p.name}! 👍`, 'wobble');
          app.view = 'home';
          app.render();
        } }, 'Yes, there was. Add the Oops'),
        h('button', { class: 'btn ghost tiny section', onclick: () => { pick.habit = ''; draw(); } }, '← Back'));
    };
    draw();
  });
}

// Oops must fall between the start of the trial week and now.
function okWhen(app, v) {
  if (!v) return true;
  if (v.slice(0, 10) < app.st.settings.trial_start) { toast(`Pick a time from ${prettyDay(app.st.settings.trial_start)} on (that’s when we started).`, true); return false; }
  if (v > app.now()) { toast('That time is in the future!', true); return false; }
  return true;
}

function reminder(app, personId, habit) {
  play('reminder');
  document.querySelector('.sheet-back')?.remove();
  const lines = { seatbelt: 'Seatbelt check! Click!', plate: 'Table check! Are we all finished?', backpack: 'Ready-to-go check! Got everything?' };
  sheet('Gentle reminder', (body, close) => {
    put(body, h('div', { class: 'center' },
      h('img', { class: 'px anim-dance', src: drawPet({ stage: Math.max(1, app.st.pet.stage), mood: 'happy' }).url, width: 140, height: 130, alt: '' }),
      h('p', { style: { fontSize: '26px', fontWeight: 600 } }, habitImg(habit, 36), ' ', lines[habit.icon] || `${habit.text}!`),
      h('p', {}, `${app.name(personId)}, this is your one reminder. You’ve got this!`),
      h('button', { class: 'btn primary', onclick: close }, 'Done')));
  });
}

// ------------------------------------------------------------------ sparkle

function sparkleSheet(app, presetPerson) {
  if (!needMe(app)) return;
  const pick = { person: presetPerson || '' };
  sheet('Give a Sparkle', body => {
    const draw = () => {
      clear(body);
      if (!pick.person) {
        put(body, h('p', {}, 'Who did something great?'), h('div', { class: 'pick-grid' }, app.st.members.map(m =>
          h('button', { class: 'pick', onclick: () => { play('boop'); pick.person = m.id; draw(); } }, buddyImg(m, 44), m.name))));
        return;
      }
      const note = h('input', { class: 'text', placeholder: 'What did they do?', maxlength: 120 });
      put(body, h('div', { class: 'row' }, buddyImg(app.member(pick.person), 40), h('b', {}, app.name(pick.person))),
        pick.person === app.me ? h('p', { class: 'small muted' }, 'Sparkles you give yourself don’t count on the “given” board, but Mochi still loves them.') : null,
        h('label', { class: 'field' }, 'What happened?', note),
        h('div', { class: 'quick' }, SPARKLE_IDEAS.map(t => h('button', { class: 'chip small', onclick: () => { note.value = t; } }, t))),
        h('button', { class: 'btn yellow block section', onclick: async () => {
          const row = await app.addEvent({ type: 'sparkle', person: pick.person, note: note.value.trim() },
            `Sparkle: ${app.name(pick.person)} (from ${app.name(app.me)})`);
          if (!row) return;
          document.querySelector('.sheet-back')?.remove();
          play('sparkle');
          app.say(`Yay, ${app.name(pick.person)}! ✨`, 'dance');
          app.view = 'home';
          app.render();
        } }, '✨ Sparkle!'),
        presetPerson ? null : h('button', { class: 'btn ghost tiny section', onclick: () => { pick.person = ''; draw(); } }, '← Back'));
    };
    draw();
  });
}

// ------------------------------------------------------------------ quests

export function quests(app, screen) {
  const { people, season, rules } = app.st;
  put(screen, h('h2', {}, 'HELPER QUESTS'),
    h('p', { class: 'small muted' }, `${app.st.settings.strikes_per_quest || 3} Oops make a Helper Quest: a helpful job you’re not wild about, from your own agreed list. Finishing it clears your Oops.`));
  if (season.trial) put(screen, h('div', { class: 'banner' }, `Trial week: no quests yet. They start on ${prettyDay(addDays(season.end, 1))}.`));

  const spinners = people.filter(p => p.questNeeded);
  const active = people.filter(p => p.quest);
  if (spinners.length) put(screen, h('div', { class: 'section' }, h('h3', {}, 'Time to spin!'), spinners.map(p => {
    const list = questList(rules, p.id);
    return h('div', { class: `card bg-${p.color}` }, h('div', { class: 'row spread' }, h('div', { class: 'row' }, buddyImg(p, 36), h('b', {}, p.name)),
      list.length ? h('button', { class: 'btn yellow', onclick: () => wheelSheet(app, p.id) }, '🎡 Spin') : h('span', { class: 'small' }, 'No agreed quests yet')),
      list.length ? null : h('p', { class: 'small muted' }, 'Vote on some quests at the Family Council first.'));
  })));
  if (active.length) put(screen, h('div', { class: 'section' }, h('h3', {}, 'Quests in progress'), active.map(p => {
    const late = dayNum(app.today()) > dayNum(p.quest.due);
    return h('div', { class: 'card mint' }, h('div', { class: 'row' }, buddyImg(p, 36), h('b', {}, p.name)),
      h('p', {}, '🧹 ', p.quest.text),
      h('p', { class: 'small muted' }, late ? `Was due ${prettyDay(p.quest.due)}. Still time to finish!` : `Done by ${prettyDay(p.quest.due)}`),
      h('button', { class: 'btn primary', onclick: () => questDone(app, p) }, '✅ Quest complete'));
  })));
  if (!spinners.length && !active.length && !season.trial) put(screen, h('p', { class: 'center section' }, img('sparkle', 24), ' No quests right now. Nice going, family!'));

  put(screen, h('div', { class: 'section' }, h('h3', {}, 'Our quest lists'),
    h('p', { class: 'small muted' }, 'Everyone keeps 3 to 5 agreed quests. New ones go through the Family Council.'),
    people.map(p => {
      const list = questList(rules, p.id);
      const pending = rules.filter(r => r.type === 'quest' && r.owner === p.id && ['open', 'council'].includes(r.status));
      return h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('div', { class: 'row' }, buddyImg(p, 28), h('b', {}, p.name)),
        h('button', { class: 'btn tiny', onclick: () => proposeSheet(app, { type: 'quest', owner: p.id }) }, '+ Suggest')),
        list.length ? h('ul', { class: 'small' }, list.map(q => h('li', {}, q.text))) : h('p', { class: 'small muted' }, 'None agreed yet.'),
        pending.length ? h('p', { class: 'small muted' }, `${pending.length} waiting for votes`) : null);
    })));
}

function questDone(app, p) {
  if (!needMe(app)) return;
  sheet('Quest complete!', (body, close) => {
    let buddy = '';
    const grid = h('div', { class: 'pick-grid' });
    const paint = () => {
      put(clear(grid), h('button', { class: 'pick' + (!buddy ? ' on' : ''), onclick: () => { buddy = ''; paint(); } }, img('star', 40), 'No buddy'),
        ...app.st.members.filter(m => m.id !== p.id).map(m => h('button', { class: 'pick' + (buddy === m.id ? ' on' : ''), onclick: () => { buddy = m.id; paint(); } }, buddyImg(m, 40), m.name)));
    };
    paint();
    put(body, h('p', {}, `Did someone help ${p.name} as a quest buddy? They earn a sparkle.`), grid,
      h('button', { class: 'btn primary block section', onclick: async () => {
        const ok = await app.addEvent({ type: 'quest_done', person: p.id, replaces_id: p.quest.id, note: p.quest.text, buddy },
          `Quest complete: ${p.name}${buddy ? ' with ' + app.name(buddy) : ''}`);
        if (!ok) return;
        close();
        confetti();
        app.say(`${p.name} did it! The clouds are gone! 🌈`, 'dance');
        app.view = 'home';
        app.render();
      } }, 'Confirm'));
  });
}

function wheelSheet(app, personId) {
  const p = app.person(personId);
  const list = wheelQuests(questList(app.st.rules, personId), personId + app.today());
  sheet(`${p.name}’s quest wheel`, (body, close) => {
    const size = 580;
    const cv = h('canvas', { width: size, height: size, 'aria-label': 'Quest wheel' });
    const ctx = cv.getContext('2d');
    const fills = ['#a8e6cf', '#ffc9a8', '#cdb4f6', '#ffe79a', '#9fd3ff'];
    const seg = (Math.PI * 2) / list.length;
    let angle = 0;
    const drawWheel = () => {
      ctx.clearRect(0, 0, size, size);
      const r = size / 2 - 10;
      ctx.save(); ctx.translate(size / 2, size / 2); ctx.rotate(angle);
      list.forEach((q, i) => {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * seg, (i + 1) * seg); ctx.closePath();
        ctx.fillStyle = fills[i % fills.length]; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#3d3250'; ctx.stroke();
        ctx.save(); ctx.rotate(i * seg + seg / 2); ctx.fillStyle = '#3d3250'; ctx.font = '600 24px "Pixelify Sans", sans-serif'; ctx.textAlign = 'right';
        const words = q.text.split(' '); const lines = []; let line = '';
        for (const w of words) { if ((line + ' ' + w).trim().length > 16) { lines.push(line.trim()); line = w; } else line += ' ' + w; }
        lines.push(line.trim());
        lines.slice(0, 3).forEach((l, k) => ctx.fillText(k === 2 && lines.length > 3 ? l + '…' : l, r - 18, (k - (Math.min(lines.length, 3) - 1) / 2) * 26 + 8));
        ctx.restore();
      });
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fillStyle = '#fffaf3'; ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
      ctx.restore();
    };
    drawWheel();
    const result = h('p', { class: 'center', style: { fontSize: '20px', minHeight: '28px' } });
    const spin = h('button', { class: 'btn yellow block', onclick: () => {
      spin.disabled = true;
      const pickI = crypto.getRandomValues(new Uint32Array(1))[0] % list.length;
      // Pointer is at the top (-90°). Land the middle of segment pickI there.
      const target = -Math.PI / 2 - (pickI * seg + seg / 2);
      const TAU = Math.PI * 2, start = angle, end = start + TAU * 6 + ((((target - start) % TAU) + TAU) % TAU);
      const t0 = performance.now(), dur = 3600;
      let lastTick = 0;
      const step = now => {
        const t = Math.min(1, (now - t0) / dur);
        angle = start + (end - start) * (1 - Math.pow(1 - t, 3));
        drawWheel();
        const k = Math.floor(angle / seg);
        if (k !== lastTick) { lastTick = k; play('tick'); }
        if (t < 1) return requestAnimationFrame(step);
        const q = list[pickI];
        result.textContent = `🧹 ${q.text}`;
        play('sparkle');
        save.classList.remove('hidden'); save.dataset.rule = q.id;
      };
      requestAnimationFrame(step);
    } }, '🎡 Spin!');
    const save = h('button', { class: 'btn primary block section hidden', onclick: async () => {
      const q = list.find(x => x.id === save.dataset.rule);
      const ok = await app.addEvent({ type: 'quest_start', person: personId, habit: q.id, note: q.text }, `Helper Quest for ${p.name}: ${q.text}`);
      if (!ok) return;
      close();
      app.say(`Go ${p.name}! Quest: ${q.text}`, 'dance');
      app.render();
    } }, 'Start this quest');
    put(body, h('div', { class: 'wheel-wrap' }, h('div', { class: 'wheel-pointer' }), cv), result, spin, save,
      h('p', { class: 'small muted center' }, `Done by ${prettyDay(addDays(app.today(), +app.st.settings.quest_days || 3))}. A quest buddy can help!`));
  });
}

// ------------------------------------------------------------------ council

export function council(app, screen) {
  const { rules, members } = app.st;
  const open = rules.filter(r => r.status === 'open');
  const talk = rules.filter(r => r.status === 'council');
  // Starter rules (ids h-, r-, w-) were agreed on day one, so leave them out.
  const recent = rules.filter(r => ['agreed', 'declined', 'expired'].includes(r.status) && !/^[hrw]-/.test(r.id) &&
    r.proposed_on && dayNum(app.today()) - dayNum(r.proposed_on) <= 21).slice(-6).reverse();
  put(screen, h('div', { class: 'row spread' }, h('h2', {}, 'FAMILY COUNCIL'), h('button', { class: 'btn lilac tiny', onclick: () => proposeSheet(app, {}) }, '+ Suggest')),
    h('p', { class: 'small muted' }, `A suggestion passes with a majority (${Math.floor(members.length / 2) + 1} of ${members.length} 👍). 🤔 means “let’s talk at the next Family Council”. Grown-ups have the final say.`));
  const openQuests = open.filter(r => r.type === 'quest');
  const owners = [...new Set(openQuests.map(r => r.owner))];
  put(screen, h('div', { class: 'section' }, h('h3', {}, `Open votes (${open.length})`),
    open.length ? null : h('p', { class: 'small muted' }, 'Nothing to vote on. Got an idea? Tap Suggest.'),
    open.filter(r => r.type !== 'quest').map(r => proposalCard(app, r)),
    owners.map(o => h('div', { class: 'card lilac' }, h('div', { class: 'row' }, buddyImg(app.member(o) || {}, 28), h('b', {}, `Quest ideas for ${app.name(o)}`)),
      openQuests.filter(r => r.owner === o).map(r => proposalCard(app, r, true))))));
  if (talk.length) put(screen, h('div', { class: 'section' }, h('h3', {}, '🤔 Talk about at Family Council'), talk.map(r => proposalCard(app, r))));
  if (recent.length) put(screen, h('div', { class: 'section' }, h('h3', {}, 'Recently decided'), recent.map(r => h('div', { class: 'card small' },
    h('b', {}, { agreed: '📜 Agreed: ', declined: '✋ Not this time: ', expired: '⌛ Ran out of time: ' }[r.status]), r.text))));
  rulesPage(app, screen);
}

const TYPE_LABEL = { habit: 'New habit', rule: 'Rule', quest: 'Quest', reward: 'Reward', name: 'Pet name' };

function proposalCard(app, r, compact = false) {
  const mine = app.st.members.length ? lastVote(app, r.id, app.me) : '';
  const t = r.tally;
  const vote = async v => {
    if (!needMe(app)) return;
    const ok = await app.save('votes', rows => [...rows, { proposal_id: r.id, member: app.me, vote: v, date: app.now() }], `Vote ${v} by ${app.name(app.me)}: ${r.text}`);
    if (!ok) return;
    play('boop');
    const now = app.st.rules.find(x => x.id === r.id);
    if (now.status === 'agreed') { confetti(); app.say(`Family Promise! “${now.text}” 📜`, 'dance'); app.view = 'home'; }
    app.render();
  };
  const decide = async status => {
    if (!(await app.requireGrown(status === 'agreed' ? 'Approve' : 'Decline'))) return;
    const patch = { status, decided_by: app.me, agreed_on: status === 'agreed' ? app.today() : '' };
    if (await app.updateRow('rules', r.id, patch, `${status === 'agreed' ? 'Approved' : 'Declined'} by ${app.name(app.me)}: ${r.text}`)) {
      if (status === 'agreed') confetti();
      app.render();
    }
  };
  const votes = h('div', { class: 'vote-row' }, ['up', 'talk', 'down'].map(v => h('button', { class: 'btn tiny' + (mine === v ? ' on' : ''), onclick: () => vote(v), 'aria-label': { up: 'Yes', talk: "Let's talk", down: 'No' }[v] }, `${VOTE_FACE[v]} ${t[v]}`)));
  const grownRow = app.isGrown() ? h('div', { class: 'vote-row' }, h('button', { class: 'btn tiny primary', onclick: () => decide('agreed') }, 'Grown-ups: approve'), h('button', { class: 'btn tiny danger', onclick: () => decide('declined') }, 'Decline')) : null;
  if (compact) return h('div', { class: 'compact-prop' }, h('div', {}, r.text), votes, grownRow);
  return h('div', { class: 'card lilac' },
    h('div', { class: 'row' }, r.type === 'habit' ? habitImg(r, 28) : null, h('span', { class: 'tag' }, TYPE_LABEL[r.type] || r.type),
      r.type === 'habit' ? h('span', { class: 'tag' }, forWhom(app, r)) : r.owner ? h('span', { class: 'tag' }, `for ${app.name(r.owner)}`) : null),
    h('p', {}, h('b', {}, r.text)),
    h('p', { class: 'small muted' }, `Suggested by ${app.name(r.proposed_by)} on ${prettyDay(r.proposed_on)}`,
      t.voters.length ? ` · voted: ${t.voters.map(v => app.name(v)).join(', ')}` : ''),
    votes, grownRow);
}

function lastVote(app, pid, member) {
  const vs = (app.data.votes || []).filter(v => v.proposal_id === pid && v.member === member).sort((a, b) => a.date.localeCompare(b.date));
  return vs.length ? vs[vs.length - 1].vote : '';
}

function proposeSheet(app, preset) {
  if (!needMe(app)) return;
  const f = { type: preset.type || 'habit', owner: preset.owner || app.me, icon: 'star', text: '', who: [] };
  sheet('Suggest something', (body, close) => {
    const draw = () => {
      clear(body);
      // Everyone the new habit would cover must have room for one more.
      const covered = f.who.length ? f.who : app.st.members.map(m => m.id);
      const full = covered.filter(id => habitsFor(app.st.rules, id).length >= MAX_HABITS_EACH);
      const blocked = f.type === 'habit' && full.length > 0;
      const text = h('input', { class: 'text', maxlength: 100, value: f.text, oninput: e => { f.text = e.target.value; }, placeholder: { habit: 'e.g. Brush teeth before bed', rule: 'e.g. Oops can’t be logged at bedtime', quest: 'e.g. Fold the towels', reward: 'e.g. Movie night with popcorn', name: 'e.g. Dumpling' }[f.type] });
      put(body, h('div', { class: 'quick' }, Object.entries(TYPE_LABEL).map(([k, v]) => h('button', { class: 'chip small' + (f.type === k ? ' on' : ''), onclick: () => { f.type = k; draw(); } }, v))),
        blocked ? h('div', { class: 'banner pink section' }, `${full.map(id => app.name(id)).join(', ')} already ${full.length === 1 ? 'has' : 'have'} ${MAX_HABITS_EACH} habits, the most we keep. Pick other people, or a grown-up can retire one on the Rules page first.`) : null,
        h('label', { class: 'field' }, f.type === 'habit' ? 'The habit, said as what we want' : f.type === 'name' ? `A new name for ${app.st.petName}` : 'Your idea', text),
        f.type === 'habit' ? h('div', {}, h('p', { class: 'small' }, 'Pick an icon'), h('div', { class: 'quick' }, HABIT_ICONS.map(i => h('button', { class: 'chip' + (f.icon === i ? ' on' : ''), onclick: () => { f.icon = i; draw(); } }, img(i, 24))))) : null,
        f.type === 'habit' ? h('div', {}, h('p', { class: 'small' }, 'Who is it for?'), whoPicker(app, f.who, next => { f.who = next; draw(); })) : null,
        f.type === 'quest' ? h('label', { class: 'field' }, 'Whose quest list?', h('select', { onchange: e => { f.owner = e.target.value; } }, app.st.members.map(m => h('option', { value: m.id, selected: m.id === f.owner ? true : null }, m.name)))) : null,
        h('button', { class: 'btn lilac block section', disabled: blocked ? true : null, onclick: async () => {
          if (!text.value.trim()) { toast('Write your idea first'); return; }
          const row = { id: app.newId('p'), type: f.type, text: text.value.trim(), icon: f.type === 'habit' ? f.icon : f.type === 'quest' ? 'broom' : 'star', owner: f.type === 'quest' ? f.owner : f.type === 'habit' ? f.who.join(' ') : '',
            status: 'proposed', agreed_on: '', proposed_by: app.me, proposed_on: app.today(), locked: '', decided_by: '' };
          const ok = await app.save('rules', rows => [...rows, row], `Suggestion from ${app.name(app.me)}: ${row.text}`);
          if (!ok) return;
          // Suggesting counts as your own 👍.
          await app.save('votes', rows => [...rows, { proposal_id: row.id, member: app.me, vote: 'up', date: app.now() }], `Vote up by ${app.name(app.me)}: ${row.text}`);
          close(); play('sparkle'); toast('Suggestion added. Time to vote!');
          app.view = 'council'; app.render();
        } }, 'Suggest it'));
    };
    draw();
  });
}

// "Everyone", or the names of the people a habit is for.
function forWhom(app, r) {
  const ids = habitPeople(r);
  return ids.length ? `for ${ids.map(id => app.name(id)).join(' & ')}` : 'for everyone';
}

// Chips to choose who a habit is for. An empty list means everyone.
function whoPicker(app, who, onChange) {
  return h('div', { class: 'quick' },
    h('button', { class: 'chip small' + (!who.length ? ' on' : ''), onclick: () => onChange([]) }, 'Everyone'),
    app.st.members.map(m => h('button', { class: 'chip small' + (who.includes(m.id) ? ' on' : ''), 'aria-pressed': who.includes(m.id) ? 'true' : 'false',
      onclick: () => onChange(who.includes(m.id) ? who.filter(x => x !== m.id) : [...who, m.id]) }, img(m.buddy, 18), m.name)));
}

function whoSheet(app, r) {
  let who = habitPeople(r);
  sheet('Who is this habit for?', (body, close) => {
    const draw = () => {
      put(clear(body), h('p', {}, h('b', {}, r.text)), whoPicker(app, who, next => { who = next; draw(); }),
        h('p', { class: 'small muted' }, 'Past Oops stay in the trail either way.'),
        h('button', { class: 'btn primary block section', onclick: async () => {
          if (await app.updateRow('rules', r.id, { owner: who.join(' ') }, `${r.text}: now ${forWhom(app, { owner: who.join(' ') })}`)) { close(); app.render(); }
        } }, 'Save'));
    };
    draw();
  });
}

function rulesPage(app, screen) {
  const { rules } = app.st;
  const agreed = rules.filter(r => r.status === 'agreed' && r.type !== 'quest');
  const groups = [['habit', 'Our habits'], ['rule', 'Our rules'], ['reward', 'Rewards'], ['name', 'Pet names']];
  put(screen, h('div', { class: 'section' }, h('h2', {}, 'RULES PAGE'), h('p', { class: 'small muted' }, 'Everything the family agreed, with the day it started.'),
    groups.map(([type, title]) => {
      const list = agreed.filter(r => r.type === type);
      if (!list.length) return null;
      return h('div', { class: 'card butter' }, h('h3', {}, title), list.map(r => h('div', { class: 'rule-row' },
        type === 'habit' ? habitImg(r, 28) : img(r.icon || 'scroll', 22),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', {}, r.text),
          h('div', { class: 'small muted' }, type === 'habit' ? `${forWhom(app, r)} · ` : '', `since ${shortDay(r.agreed_on || r.proposed_on)}`,
            r.locked ? h('span', { class: 'tag lock', title: 'A safety rule. It can’t be voted away.', style: { marginLeft: '6px' } }, '🔒 non-negotiable') : null),
          app.isGrown() ? h('div', { class: 'row', style: { marginTop: '6px' } },
            type === 'habit' ? h('button', { class: 'btn tiny', onclick: () => whoSheet(app, r) }, '👥 Who?') : null,
            type === 'habit' ? h('button', { class: 'btn tiny', onclick: async () => {
              await app.updateRow('rules', r.id, { locked: r.locked ? '' : '1' }, `${r.locked ? 'Unlock' : 'Lock'}: ${r.text}`); app.render();
            } }, r.locked ? 'Unlock' : 'Lock') : null,
            !r.locked ? h('button', { class: 'btn tiny danger', onclick: async () => {
              if (!confirm(`Retire “${r.text}”? Its past Oops stay in the trail.`)) return;
              await app.updateRow('rules', r.id, { status: 'retired', decided_by: app.me }, `Retired: ${r.text}`); app.render();
            } }, 'Retire') : null) : null))));
    })));
}

// ------------------------------------------------------------------ trail

export function trail(app, screen) {
  const who = app.trailFor || '';
  const seasonN = app.trailSeason ?? app.st.season.n;
  const season = app.st.seasonList.find(s => s.n === seasonN) || app.st.season;
  put(screen, h('div', { class: 'row spread' }, h('h2', {}, 'THE TRAIL'), h('button', { class: 'btn tiny lilac', onclick: () => app.go('stats') }, '📊 Stats')));
  put(screen, h('div', { class: 'quick' },
    h('button', { class: 'chip small' + (!who ? ' on' : ''), onclick: () => { app.trailFor = ''; app.render(); } }, 'Everyone'),
    app.st.members.map(m => h('button', { class: 'chip small' + (who === m.id ? ' on' : ''), onclick: () => { app.trailFor = m.id; app.render(); } }, m.name))));
  put(screen, h('div', { class: 'quick' }, [...app.st.seasonList].reverse().map(s => h('button', { class: 'chip small' + (s.n === season.n ? ' on' : ''), onclick: () => { app.trailSeason = s.n; app.render(); } }, s.name))));

  const inSeason = e => dayNum(dayOf(e.date)) >= dayNum(season.start) && dayNum(dayOf(e.date)) <= dayNum(season.end);
  const items = app.st.events.filter(e => inSeason(e) && (!who || e.person === who || e.buddy === who || (e.type === 'treat')))
    .map(e => ({ kind: 'event', date: e.date, e }));
  // Earn-backs are worked out, not stored, so add them for the season shown.
  for (const m of app.st.members) {
    if (who && who !== m.id) continue;
    const st = personSeason(m.id, app.st.events, season, app.st.settings, app.today());
    for (const eb of st.earnbacks) items.push({ kind: 'earnback', date: eb.day + 'T23:59', person: m.id, why: eb.why });
  }
  for (const d of app.st.family.earnedDays.filter(d => inSeason({ date: d }))) items.push({ kind: 'family', date: d + 'T23:59' });
  items.sort((a, b) => b.date.localeCompare(a.date) || (b.e?.logged_at || '').localeCompare(a.e?.logged_at || ''));

  const list = h('div', { class: 'section' });
  if (!items.length) list.append(h('p', { class: 'center muted' }, 'Nothing here yet.'));
  for (const it of items) list.append(trailItem(app, it));
  put(screen, h('div', { class: 'season-line' }, `${season.name.toUpperCase()} · ${shortDay(season.start)} – ${shortDay(season.end)}`), list);
}

function trailItem(app, it) {
  if (it.kind === 'earnback') {
    return h('div', { class: 'card trail-item happy' }, img(oopsIcon(app).clear, 32),
      h('div', {}, h('div', { class: 'what' }, `${app.name(it.person)} earned an Oops back`),
        h('div', { class: 'small muted' }, it.why === 'streak' ? `A ${app.st.settings.streak_days}-day clean streak! · ${prettyDay(it.date)}` : `${app.st.settings.sparkles_per_earnback} sparkles! · ${prettyDay(it.date)}`)));
  }
  if (it.kind === 'family') {
    return h('div', { class: 'card trail-item happy' }, img('icecream', 32),
      h('div', {}, h('div', { class: 'what' }, 'Clean family week! Ice cream earned'), h('div', { class: 'small muted' }, prettyDay(it.date))));
  }
  const e = it.e;
  const habit = app.habit(e.habit);
  const icon = e.type === 'oops' ? habitImg(habit, 32) : e.type === 'sparkle' ? img('sparkle', 32) : e.type === 'treat' ? img('icecream', 32) : e.type === 'quest_done' ? img('rainbow', 32) : img('broom', 32);
  const what = {
    oops: `Oops · ${app.name(e.person)} · ${habit?.text || 'habit'}`,
    sparkle: `Sparkle for ${app.name(e.person)}`,
    quest_start: `${app.name(e.person)} spun a Helper Quest`,
    quest_done: `${app.name(e.person)} finished a Helper Quest${e.buddy ? ' with ' + app.name(e.buddy) : ''}! 🎉`,
    treat: 'Ice cream for everyone! 🍦',
  }[e.type];
  const happy = e.type !== 'oops';
  const actions = h('div', { class: 'row', style: { marginTop: '6px' } });
  if (e.type === 'oops' && !e.removed) {
    if (!e.dispute && app.me === e.person) actions.append(h('button', { class: 'btn tiny', onclick: () => dispute(app, e) }, '🤔 I don’t think so'));
    if (e.dispute && !e.dispute.outcome && app.me && app.me !== e.person && app.me !== e.dispute.by) {
      actions.append(h('button', { class: 'btn tiny', onclick: () => settle(app, e, 'dispute_keep') }, 'Keep it'), h('button', { class: 'btn tiny primary', onclick: () => settle(app, e, 'dispute_drop') }, 'Drop it'));
    }
    if (app.isGrown()) actions.append(h('button', { class: 'btn tiny', onclick: () => editSheet(app, e) }, '✏️ Edit'), h('button', { class: 'btn tiny danger', onclick: () => removeOops(app, e) }, 'Remove'));
  }
  if (e.type === 'oops' && e.removed && app.isGrown() && !(e.dispute && e.dispute.outcome === 'dropped')) {
    actions.append(h('button', { class: 'btn tiny', onclick: async () => { if (await app.addEvent({ type: 'restore', replaces_id: e.id, person: e.person }, `Put back an Oops for ${app.name(e.person)}`)) app.render(); } }, 'Put back'));
  }
  return h('div', { class: `card trail-item${happy ? ' happy' : ''}${e.removed ? ' removed' : ''}` }, icon,
    h('div', {}, h('div', { class: 'what' }, what),
      h('div', { class: 'small muted' }, prettyMoment(e.date), e.logged_by ? ` · logged by ${app.name(e.logged_by)}` : ''),
      e.note && e.type !== 'quest_done' ? h('div', { class: 'small' }, `“${e.note}”`) : e.type === 'quest_start' || e.type === 'quest_done' ? h('div', { class: 'small' }, `🧹 ${e.note}`) : null,
      e.dispute ? h('div', { class: 'history' }, `🤔 ${app.name(e.dispute.by)} doesn’t think so${e.dispute.note ? ': “' + e.dispute.note + '”' : ''}. ${e.dispute.outcome === 'kept' ? 'Second opinion: kept.' : e.dispute.outcome === 'dropped' ? 'Second opinion: dropped.' : 'Waiting for a second opinion.'}`) : null,
      e.history.filter(x => ['edit', 'remove', 'restore'].includes(x.kind)).map(x => h('div', { class: 'history' }, describeChange(app, x))),
      actions.childNodes.length ? actions : null));
}

function describeChange(app, x) {
  const by = app.name(x.by);
  if (x.kind === 'remove') return `${by} removed this${x.note ? ': “' + x.note + '”' : ''}.`;
  if (x.kind === 'restore') return `${by} put this back.`;
  const parts = [];
  if (dayOf(x.before.date) !== dayOf(x.after.date)) parts.push(`moved this from ${prettyDay(x.before.date)} to ${prettyDay(x.after.date)}`);
  else if (x.before.date !== x.after.date) parts.push(`changed the time to ${x.after.date.slice(11, 16)}`);
  if (x.before.habit !== x.after.habit) parts.push(`changed the habit to “${app.habit(x.after.habit)?.text || x.after.habit}”`);
  if (x.before.person !== x.after.person) parts.push(`moved it from ${app.name(x.before.person)} to ${app.name(x.after.person)}`);
  if (x.before.note !== x.after.note) parts.push('edited the note');
  return `${by} ${parts.join(', ') || 'edited this'}.`;
}

function dispute(app, e) {
  sheet('I don’t think so', (body, close) => {
    const note = h('input', { class: 'text', placeholder: 'Why? (optional)', maxlength: 120 });
    put(body, h('p', {}, 'Someone else in the family will take a look and keep it or drop it.'), h('label', { class: 'field' }, 'Note', note),
      h('button', { class: 'btn primary block section', onclick: async () => {
        if (await app.addEvent({ type: 'dispute', replaces_id: e.id, person: e.person, note: note.value.trim() }, `${app.name(app.me)} asked for a second opinion`)) { close(); app.render(); }
      } }, 'Ask for a second opinion'));
  });
}

async function settle(app, e, type) {
  if (await app.addEvent({ type, replaces_id: e.id, person: e.person }, `Second opinion from ${app.name(app.me)}: ${type === 'dispute_keep' ? 'keep' : 'drop'}`)) {
    play(type === 'dispute_drop' ? 'sparkle' : 'boop');
    app.render();
  }
}

async function removeOops(app, e) {
  if (!(await app.requireGrown('Remove an Oops'))) return;
  sheet('Remove this Oops?', (body, close) => {
    const note = h('input', { class: 'text', placeholder: 'Why? (optional)', maxlength: 120 });
    put(body, h('p', {}, 'It will show as removed in the trail, so everyone can see what changed.'), h('label', { class: 'field' }, 'Reason', note),
      h('button', { class: 'btn danger block section', onclick: async () => {
        if (await app.addEvent({ type: 'remove', replaces_id: e.id, person: e.person, note: note.value.trim() }, `Removed an Oops for ${app.name(e.person)} (by ${app.name(app.me)})`)) { close(); app.render(); }
      } }, 'Remove'));
  });
}

async function editSheet(app, e) {
  if (!(await app.requireGrown('Edit an Oops'))) return;
  sheet('Edit this Oops', (body, close) => {
    const person = h('select', {}, app.st.members.map(m => h('option', { value: m.id, selected: m.id === e.person ? true : null }, m.name)));
    const allHabits = app.st.rules.filter(r => r.type === 'habit' && (r.status === 'agreed' || r.id === e.habit));
    const habit = h('select', {}, allHabits.map(r => h('option', { value: r.id, selected: r.id === e.habit ? true : null }, r.text)));
    const when = h('input', { type: 'datetime-local', value: e.date.length === 10 ? e.date + 'T12:00' : e.date.slice(0, 16), min: app.st.settings.trial_start + 'T00:00', max: app.now() });
    const note = h('input', { value: e.note || '', maxlength: 120 });
    put(body, h('label', { class: 'field' }, 'Who', person), h('label', { class: 'field' }, 'Habit', habit), h('label', { class: 'field' }, 'When', when), h('label', { class: 'field' }, 'Note', note),
      h('button', { class: 'btn primary block section', onclick: async () => {
        if (!okWhen(app, when.value)) return;
        const fields = { type: 'edit', replaces_id: e.id, person: person.value, habit: habit.value, date: when.value || e.date, note: note.value.trim() || (e.note ? '-' : '') };
        if (await app.addEvent(fields, `Edited an Oops for ${app.name(e.person)} (by ${app.name(app.me)})`)) { close(); app.render(); }
      } }, 'Save changes'));
  });
}

// ------------------------------------------------------------------ stats

// Categorical order checked with the dataviz palette validator against the
// screen colour (#fffaf3): passes CVD separation and contrast.
const SERIES = ['#2f7fc1', '#c46a1c', '#2e9e6e', '#8a5cc2', '#b8406e'];

export function stats(app, screen) {
  const { boards, family, people } = app.st;
  put(screen, h('div', { class: 'row spread' }, h('h2', {}, 'STATS'), h('button', { class: 'btn tiny lilac', onclick: () => app.go('trail') }, '📜 Trail')));
  const board = (title, rows, unit, icon) => h('div', { class: 'card' }, h('h3', {}, title), h('ol', { class: 'board' }, rows.map((r, i) => {
    const m = app.member(r.id);
    return h('li', {}, h('span', { class: 'rank' }, `${i + 1}.`), buddyImg(m, 28), m.name, h('span', { class: 'val' }, img(icon, 16), ` ${r.value} ${unit}`));
  })));
  put(screen, h('div', { class: 'section' },
    board('Longest current streak', boards.streak, 'days', 'flame'),
    board('Most sparkles given (this season)', boards.given, '', 'sparkle'),
    h('div', { class: 'card butter' }, h('h3', {}, 'The whole family'),
      h('p', {}, `🔥 ${family.cleanNow} clean family days in a row`),
      h('p', {}, `🍦 ${family.earned} ice cream${family.earned === 1 ? '' : 's'} earned, ${family.given} enjoyed`),
      h('p', {}, `🧹 ${people.reduce((a, p) => a + p.questsDone, 0)} Helper Quests done this season`))));
  put(screen, h('div', { class: 'section' }, trendChart(app)));
}

function trendChart(app) {
  const habits = app.st.rules.filter(r => r.type === 'habit' && (r.status === 'agreed' || r.status === 'retired'));
  const { weeks, series } = weeklyTrend(app.st.events, habits, app.st.settings, app.today());
  const card = h('div', { class: 'card' }, h('h3', {}, 'Oops per week, by habit'), h('p', { class: 'small muted' }, 'Lines going down mean the habit is getting easier.'));
  const W = 340, H = 190, L = 28, R = 24, T = 12, B = 28;
  const max = Math.max(2, ...series.flatMap(s => s.values));
  const x = i => L + (weeks.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (weeks.length - 1));
  const y = v => T + (H - T - B) * (1 - v / max);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'chart'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Line chart of Oops per week for each habit');
  const add = (tag, attrs, text) => { const el = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); if (text != null) el.textContent = text; svg.append(el); return el; };
  const ticks = max <= 4 ? Array.from({ length: max + 1 }, (_, i) => i) : [0, Math.round(max / 2), max];
  for (const t of ticks) { add('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), stroke: '#ece4f4', 'stroke-width': 1 }); add('text', { x: L - 6, y: y(t) + 4, 'text-anchor': 'end' }, t); }
  const every = Math.ceil(weeks.length / 6);
  weeks.forEach((w, i) => { if (i % every === 0 || i === weeks.length - 1) add('text', { x: x(i), y: H - 8, 'text-anchor': i === weeks.length - 1 && weeks.length > 1 ? 'end' : i === 0 && weeks.length > 1 ? 'start' : 'middle' }, shortDay(w)); });
  series.forEach((s, si) => {
    const color = SERIES[si % SERIES.length];
    if (s.values.length > 1) add('polyline', { points: s.values.map((v, i) => `${x(i)},${y(v)}`).join(' '), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    s.values.forEach((v, i) => add('circle', { cx: x(i), cy: y(v), r: 4, fill: color, stroke: '#fff', 'stroke-width': 2 }));
  });
  const wrap = h('div', { class: 'chart-wrap' });
  const tip = h('div', { class: 'tip hidden' });
  const guide = add('line', { x1: 0, x2: 0, y1: T, y2: H - B, stroke: '#8c87a3', 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' });
  const hit = add('rect', { x: L, y: 0, width: W - L - R, height: H, fill: 'transparent' });
  const move = ev => {
    const box = svg.getBoundingClientRect();
    const px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - box.left) * (W / box.width);
    let i = 0, best = Infinity;
    weeks.forEach((_, k) => { const d = Math.abs(x(k) - px); if (d < best) { best = d; i = k; } });
    guide.setAttribute('x1', x(i)); guide.setAttribute('x2', x(i)); guide.setAttribute('visibility', 'visible');
    clear(tip).append(h('b', {}, `Week of ${shortDay(weeks[i])}`), ...series.map((s, si) => h('div', {}, h('span', { style: { color: SERIES[si], fontWeight: 700 } }, '— '), `${habits[si].text}: ${s.values[i]}`)));
    tip.classList.remove('hidden');
    const left = (x(i) / W) * box.width;
    tip.style.left = Math.min(Math.max(0, left - 90), box.width - 200) + 'px'; tip.style.top = '0px';
  };
  hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
  hit.addEventListener('pointerleave', () => { tip.classList.add('hidden'); guide.setAttribute('visibility', 'hidden'); });
  wrap.append(svg, tip);
  const legend = h('div', { class: 'legend' }, habits.map((r, si) => h('span', {}, h('i', { style: { background: SERIES[si % SERIES.length] } }), r.text)));
  const table = h('table', { class: 'data hidden' }, h('thead', {}, h('tr', {}, h('th', {}, 'Week of'), habits.map(r => h('th', {}, r.text)))),
    h('tbody', {}, weeks.map((w, i) => h('tr', {}, h('td', {}, shortDay(w)), series.map(s => h('td', { class: 'n' }, s.values[i]))))));
  card.append(legend, wrap, h('button', { class: 'btn tiny ghost', onclick: e => { table.classList.toggle('hidden'); e.target.textContent = table.classList.contains('hidden') ? 'Show as a table' : 'Hide table'; } }, 'Show as a table'), table);
  return card;
}

// ------------------------------------------------------------------ settings

export function settings(app, screen) {
  const s = app.st.settings;
  const grown = app.isGrown();
  const store = app.store;
  put(screen, h('h2', {}, 'SETTINGS'),
    h('div', { class: 'card' }, h('h3', {}, 'This device'),
      h('p', {}, 'Playing as: ', h('b', {}, app.name(app.me) || 'nobody yet'), ' ', h('button', { class: 'btn tiny', onclick: () => whoAmI(app, true) }, 'Change')),
      h('p', { class: 'small muted' }, store.kind === 'github' ? `Saving to the private repo ${store.owner}/${store.repo}.` : 'Demo mode: saving in this browser only.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: () => addDevice(app) }, '📱 Add a device'),
        h('button', { class: 'btn', onclick: async () => { try { await app.reload(false); toast('Up to date!'); } catch { /* toast shown */ } } }, '🔄 Refresh'),
        h('button', { class: 'btn ghost', onclick: () => signOut(app) }, 'Sign this device out'))));

  if (!grown) {
    put(screen, h('div', { class: 'card section' }, h('h3', {}, 'Family settings'), h('p', { class: 'small' }, 'Grown-ups unlock these with the family PIN.'),
      h('button', { class: 'btn lilac', onclick: async () => { if (await app.requireGrown('Family settings')) app.render(); } }, '🔒 Unlock')));
    return;
  }

  // Members
  put(screen, h('div', { class: 'card section' }, h('h3', {}, 'The family'), app.st.members.map(m => memberRow(app, m)),
    h('button', { class: 'btn tiny section', onclick: async () => {
      const row = { id: app.newId('m'), name: 'New player', role: 'kid', buddy: 'chick', color: 'pink', sort: String(app.st.members.length + 1) };
      if (await app.save('members', rows => [...rows, row], 'Add a family member')) app.render();
    } }, '+ Add someone')));

  // Oops icon
  put(screen, h('div', { class: 'card section' }, h('h3', {}, 'Oops counter icon'),
    h('p', { class: 'small muted' }, 'Still to be picked. The kids could vote on it at the first Family Council.'),
    h('div', { class: 'quick' }, Object.entries(OOPS_ICONS).map(([k, v]) => h('button', { class: 'chip' + (s.oops_icon === k ? ' on' : ''), onclick: async () => { if (await app.setSettings({ oops_icon: k }, `Oops icon: ${v.label}`)) app.render(); } }, img(v.sprite, 22), v.label)))));

  // Game numbers
  const fields = [
    ['trial_start', 'Trial week starts', 'date'], ['trial_days', 'Trial length (days)', 'number'], ['season1_end', 'Season 1 ends', 'date'],
    ['season_days', 'Later seasons (days)', 'number'], ['strikes_per_quest', 'Oops for a Helper Quest', 'number'], ['streak_days', 'Clean days to earn one back', 'number'],
    ['sparkles_per_earnback', 'Sparkles to earn one back', 'number'], ['quest_days', 'Days to finish a quest', 'number'], ['proposal_days', 'Days to vote', 'number'],
    ['key_expires', 'Family key expires on', 'date'],
  ];
  const inputs = {};
  put(screen, h('div', { class: 'card section' }, h('h3', {}, 'Game rules'), h('p', { class: 'small muted' }, 'Changes here should go through a Family Council vote first.'),
    fields.map(([k, label, type]) => h('label', { class: 'field' }, label, inputs[k] = h('input', { type, value: s[k] || '', min: type === 'number' ? 1 : null }))),
    h('button', { class: 'btn primary section', onclick: async () => {
      const changed = {};
      for (const [k] of fields) if ((inputs[k].value || '') !== (s[k] || '')) changed[k] = inputs[k].value;
      if (!Object.keys(changed).length) { toast('Nothing changed'); return; }
      if (await app.setSettings(changed, 'Update game rules')) { toast('Saved'); app.render(); }
    } }, 'Save game rules')));

  put(screen, h('div', { class: 'card section' }, h('h3', {}, 'Family PIN'),
    h('button', { class: 'btn', onclick: async () => {
      const { askPin } = await import('./ui.js');
      const a = await askPin('New family PIN', 'Pick 4 digits'); if (!a) return;
      const b = await askPin('Same PIN again', 'Just to be sure'); if (!b) return;
      if (a !== b) { toast('Those did not match', true); return; }
      const { hash, salt } = await hashPin(a);
      if (await app.setSettings({ pin_hash: hash, pin_salt: salt }, 'Change the family PIN')) toast('PIN changed. Devices already set up keep working.');
    } }, 'Change PIN'),
    h('p', { class: 'small muted' }, 'Lost a phone? Make a new key on GitHub, delete the old one, then set this device up again and add the others by QR.')));

  put(screen, h('p', { class: 'small muted center section' }, `${app.st.petName} hatched ${s.hatched_on ? prettyDay(s.hatched_on) : 'not yet'} · trial started ${s.trial_start ? prettyDay(s.trial_start) : '?'}`));
}

function memberRow(app, m) {
  const name = h('input', { class: 'text', value: m.name, maxlength: 24 });
  const bname = h('input', { class: 'text', value: buddyName(m), maxlength: 16, 'aria-label': 'Buddy name' });
  const role = h('select', {}, ['adult', 'kid'].map(r => h('option', { value: r, selected: m.role === r ? true : null }, ROLE_LABEL[r])));
  let buddy = m.buddy, color = m.color;
  const pickers = h('div');
  const paint = () => put(clear(pickers), 
    h('div', { class: 'quick' }, BUDDIES.map(b => h('button', { class: 'chip small' + (buddy === b ? ' on' : ''), onclick: () => { if (bname.value.trim() === BUDDY_NAMES[buddy]) bname.value = BUDDY_NAMES[b]; buddy = b; paint(); }, 'aria-label': b }, img(b, 22)))),
    h('div', { class: 'quick' }, COLOR_KEYS.map(c => h('button', { class: 'chip small' + (color === c ? ' on' : ''), style: { background: COLORS[c][0] }, onclick: () => { color = c; paint(); } }, c))));
  paint();
  return h('div', { class: `card bg-${m.color}` }, h('div', { class: 'row' }, buddyImg({ buddy }, 32), name, role), pickers,
    h('label', { class: 'field' }, 'Buddy’s name', bname),
    h('button', { class: 'btn tiny primary', style: { marginTop: '6px' }, onclick: async () => {
      if (await app.updateRow('members', m.id, { name: name.value.trim() || m.name, role: role.value, buddy, color, buddy_name: bname.value.trim() || BUDDY_NAMES[buddy] }, `Update ${m.name}`)) { toast('Saved'); app.render(); }
    } }, 'Save'));
}

void sprite; void localMoment;
