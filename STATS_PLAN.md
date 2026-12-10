# Plan: a statistics page ("Your record")

*Planned 10 Dec 2026 as the next piece of work after the current polishing. Not started.*

## The idea

A page showing how you've done against the bots over time: not just games won, but how you call, go alone and defend, compared with how good play does in the same spots. It turns the app's simulations into a mirror: "you're euchred on 18% of your calls; League bots, 14%".

Why this next: the competitor audit (10 Dec) found that statistics are what keep players coming back to the big Euchre apps, and that no app compares a player's habits with tested strategy. It needs no server, no accounts and no changes to the game or the bots.

## Decisions already made

- **Browser only, for now.** Records are kept on the device, like the saved game, settings and quiz progress. No sign-in. They don't follow you to another device, and clearing the browser clears them.
- **Supabase comes later, with play-with-friends**, when accounts and a server are needed anyway. Then records can sync between devices and feed a league leaderboard.
- **Records are stored so they can be uploaded later**, so nothing built now is wasted.
- **Hands, not just games.** The per-hand numbers are where the learning is.

## What it would show

**Games:** played and won, by bot level and game length; best and current winning streak; closest wins and heaviest defeats.

**Hands:**
- **Calling:** how often you made trump; how often you were euchred when you did (by round, and by seat).
- **Going alone:** loners tried, marched (4 points), made (1 point), euchred.
- **Defending:** how often your side euchred the makers; defending alone, tried and made.
- **Points per hand** for your side, as makers and as defenders.

**Compared with good play:** for each number, the same rate for League bots in the same situations, worked out once by simulation. Where yours stands out, a link to the guide section or quiz that covers it (as "Your weak spots" does for quiz answers).

## How it would work

1. **Record each finished game** against the bots: date, bot level, length, final score, and one short line per hand (dealer, who called, round, alone or not, defended alone or not, tricks, points). A few hundred bytes per game. Games abandoned part-way are left out.
2. **Benchmarks:** run the League bots through many games and save the same rates, so the page has something real to compare with. Small sample sizes are flagged ("only 6 loners so far").
3. **The page:** reached from the front page (or from Learn; to decide). Totals first, then short tables, perhaps a small chart of wins over time; a "clear my record" button.
4. **Tests** for the recording and the sums, and a check on a phone.

**Size:** about a day of work: two sessions to build, one to check and polish.

## To decide when we start

- Where the page lives: the front page, or inside Learn beside "Your weak spots".
- Whether to sketch it as a mock-up first (recommended), before building.
- Whether games against each bot level are counted together or kept apart by default.

## Later, with Supabase

- **Sync** your record between devices (needs sign-in).
- **League leaderboard** and comparisons with other players (needs nicknames).
- **Optional, anonymous sharing** of game records, with no accounts or names, to learn how real league players call and play and where the guide could help most. Needs a privacy notice and an opt-in.
