# Family Challenge

A small pixel-art web app for our family. We look after a shared pet, **Mochi**, together.
Forgetting an agreed habit earns an **Oops**; three Oops earn a **Helper Quest**. Good
moments earn **Sparkles**, clean streaks earn Oops back, and a whole clean family week
means ice cream.

It is a static site (plain HTML, CSS and JavaScript, no build step) served by GitHub Pages.
The family's data lives in CSV files in a separate **private** repo, read and written
through the GitHub API. No Firebase, no server.

## What's in v1

- **Home:** Mochi's room, everyone's buddy with their Oops counter and streak flame, and
  three big buttons: Oops, Sparkle, Quests.
- **Oops:** pick the person, pick the habit, say what happened (optional) and when, and
  confirm the one gentle reminder came first. *Add it, then log another* keeps the time, for
  an end-of-day catch-up. Anyone can log; only grown-ups (family PIN) can edit or remove.
  The person can say "I don't think so" and someone else keeps it or drops it.
- **Mochi's room:** tap an empty spot to drop a sparkle and Mochi runs to catch it. Tap the
  toy bricks and Mochi builds a tower (tap again: crash!). Tap Mochi for a new face (wink,
  heart eyes, starry eyes, silly tongue, surprised and more) plus a random dance, sound and
  line. There is a sofa to lounge by, and toys appear as the family earns clean weeks.
- **Buddies:** each person picks a little pixel buddy and names it: Sunny the sun, Bonbon with
  her bow, Pip, a clever yellow buddy in a graduation cap, and Shelby the turtle, plus a few extras. Tap your
  own buddy on Home → Change my buddy. Grown-ups can change anyone's.

  ![The four family buddies](docs/screenshots/buddies.png)
- **Personal habits:** a habit can be for everyone or just for some people (say, only Rui
  Zhen). When you log an Oops, you only see that person's habits. Suggestions name who a habit
  is for, and grown-ups can change it on the Rules page. Each person has at most 5 habits.
- **Sparkles:** say what happened and when (quick ideas to tap). 5 sparkles clear one Oops.
  A 7-day clean streak clears one too. Grown-ups can change a Sparkle's time or note later in
  the Trail, or remove it.
- **Helper Quests:** at 3 Oops you spin a wheel of 3 to 5 quests from your own agreed list.
  Done by 3 days later; a quest buddy earns a sparkle. Finishing resets your Oops to zero.
- **Rules:** one page with our habits, rules, rewards, everyone's Helper Quest list and
  Mochi's name. The family talks things over; a grown-up (family PIN) taps **+ Add** or ✏️
  to add, edit or remove. No voting in the app. Seatbelts are marked non-negotiable.
- **Trail and Stats:** a timeline per person (edits shown, like "Mum moved this from Mon to
  Tue"), a kind leaderboard (longest streak, most sparkles *given*), and Oops per week by habit.
- **Season summary:** one card per person: Oops by habit with what happened, Sparkles with who
  gave them, sparkles given, quests done, earn-backs and best clean streak. *Copy as text*
  for a family chat. Home shows a link for two weeks after a season ends.
- **Music:** an 8-bit loop (the intro video's tune). Off by default; 🎵 in the top bar.
- **Seasons:** one trial week (Oops only, no quests or rewards), then Season 1 to
  31 Dec 2026, then roughly 3-month seasons. Mochi grows a stage each season.
- **Mochi:** starts as an egg and hatches when the family agrees the starter rules. Mood
  follows the family (bouncy, OK, sleepy, puzzled), never sad or sick.

Counts, streaks, earn-backs and levels are all worked out from the rows, so the files only
hold what happened.

## Setting it up

1. **Create the data repo.** On GitHub make a new **private** repo, e.g.
   `Family-challenge-data`. It can be empty; the app writes the starter files.
2. **Make a key.** GitHub → Settings → Developer settings → Fine-grained tokens → Generate.
   - Repository access: *Only select repositories* → the data repo.
   - Repository permissions: **Contents: Read and write**. Nothing else.
   - Expiration: 1 year. The app reminds you a week before it runs out.
3. **First phone.** Open the app, tap *Set up with GitHub*, enter the owner, repo name and
   key, then choose a 4-digit family PIN.
4. **Other devices.** On the set-up phone: Settings → *Add a device*, enter the PIN, and scan
   the QR code with the new device's camera. It asks for the PIN, and that's it.

The key never goes anywhere except GitHub. It is kept in each device's browser storage.
The QR code holds the key locked with the PIN (PBKDF2 + AES-GCM) after the `#` in the link,
which browsers do not send to any server. The code is shown for 60 seconds and the link stops
working after 10 minutes.

**Lost a phone?** Delete the key on GitHub, make a new one, set up one phone again, and add
the rest by QR. About 5 minutes.

**Just looking?** Tap *Try the demo*. It saves only in that browser; the demo PIN is `1234`.

## The data files

| File | One row per | Columns |
|---|---|---|
| `events.csv` | Oops, sparkle, quest, treat, and every edit | id, date, person, type, habit, note, logged_by, replaces_id, logged_at, buddy |
| `members.csv` | family member | id, name, role, buddy, color, sort |
| `rules.csv` | habit, rule, quest, reward or pet name | id, type, text, icon, owner, status, agreed_on, proposed_by, proposed_on, locked, decided_by |
| `votes.csv` | vote from the old Family Council (no longer used) | proposal_id, member, vote, date |
| `settings.csv` | setting | key, value |

In `rules.csv`, `owner` means who a row is for. For a quest, it is the person whose list it is on. For a habit, it lists member ids separated by spaces (`ruiqi ruizhen`); empty means everyone. A grown-up removing something sets `status` to `retired`, so past Oops keep their habit.

`events.csv` is append-only. An edit, removal or second opinion is a new row whose
`replaces_id` points at the original. If two devices save at once, GitHub refuses the second
save; the app re-reads the file, re-adds its row, and saves again. Every save is a commit with
a readable message ("Oops: Rui Zhen · Click in before we go (logged by Rui Qi)").

## Swapping things

- **Oops counter icon:** rain clouds for now; banana peel, sleepy Zzz and paint drop are
  built in. Grown-ups pick in Settings, or edit `OOPS_ICONS` in `js/sprites.js`.
- **Pixel art:** every sprite is a small text map in `js/sprites.js`. Mochi is drawn in code
  in `drawPet()`.
- **Game numbers:** strikes per quest, streak length, sparkles per earn-back, quest days,
  and season dates are in `settings.csv` (Settings screen, grown-ups only).

## Developing

```sh
npm test            # game rules (Node 20+, no installs needed)
npm run serve       # then open http://localhost:8080
```

Code map: `js/model.js` (all game rules, no DOM), `js/store.js` (GitHub and demo storage),
`js/crypto.js` (PIN lock), `js/views.js` (screens), `js/setup.js` (connecting devices),
`js/sprites.js` (pixel art), `js/sound.js` and `js/music.js` (sounds and music). `vendor/qrcode.mjs` is
[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 (MIT).

Not in v1: saving while offline (queued Oops in the car), voice notes for proposals, one key
per device.
