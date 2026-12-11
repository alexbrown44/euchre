# Plan: a statistics page ("Your record")

*Planned 10 Dec 2026; built 11 Dec 2026 (app/src/record/, app/src/ui/Record.tsx).*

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

**Compared with good play: two ways.**

1. **Your calls checked on your own cards (the centrepiece).** Each time you call or pass, the app records what the League bot would have done with the same hand, seat, turned-up card and score. The League bot calls by the rule bot's calling rules, so this is instant, and it's what the strategy guide recommends. The page then lists, for example: "12 hands you passed where good play calls, mostly as dealer in round two" and "5 hands you called where good play passes; 3 were euchred". Because each comparison is on the same cards, it's fair from the first few games; there's no waiting for luck to even out. Also for going alone and defending alone. Each kind of miss links to the guide section or quiz that covers it, and tapping one shows the hand.
2. **Your rates next to League bots' rates**: how often you call (by seat and round), how often you're euchred when you call, loners, euchres made. The bots' rates are worked out once by simulation. Rates need enough hands to mean anything (roughly 100 hands for calling, more for loners), so small samples are flagged and comparisons only appear once there are enough.

## How it would work

1. **Record each finished game** against the bots: date, bot level, length, final score, and one short line per hand (dealer, who called, round, alone or not, defended alone or not, tricks, points). For your own calling decisions, also your cards, the turned-up card and what the League bot would have done, so the hand-by-hand comparison can be shown and the hand opened again. About 1 KB per game, so years of play fit easily. Games abandoned part-way are left out.
2. **Benchmarks:** run the League bots through many games and save the same rates, so the page has something real to compare with. Small sample sizes are flagged ("only 6 loners so far").
3. **The page**, as in the approved mock-up (STATS_MOCKUP.html, 11 Dec):
   - a filter for which bots: all together by default, or one level;
   - three tiles: games, won, winning streak;
   - **"Your calls, checked"**: how many calls and passes were checked and how many matched, then one card per kind of difference (passed a calling hand, called a weak hand, missed a loner...), each with its count, where they cluster, and links to the hands and to the guide or quiz;
   - tapping a card lists those hands: the situation, the turned-down or turned-up card, your cards, what you did, what the League bot would do, and a one-line reason;
   - **"You and League bots"**: your rates beside the bots', with the ones that stand out highlighted and small samples flagged;
   - a "clear my record" button.
4. **Tests** for the recording and the sums, and a check on a phone.

**Size:** about a day and a half of work: two or three sessions to build, one to check and polish.

## Decided when building (11 Dec)

- The page is reached from the front page ("Your record: games and calls"), below "How to play".
- The third tile is the winning streak, as in the mock-up.
- "Replay this hand" is left for later; each hand shows the guide's reason instead (or, near the end of a game, a pointer to "Playing to the score").
- Guided practice games aren't counted; normal games and "Play and review" games are.
- Discards and the blind call on a turned-up Benny aren't checked: a discard isn't a call, and a blind call has no right answer.

## Later, with Supabase

- **Sync** your record between devices (needs sign-in).
- **League leaderboard** and comparisons with other players (needs nicknames).
- **Optional, anonymous sharing** of game records, with no accounts or names, to learn how real league players call and play and where the guide could help most. Needs a privacy notice and an opt-in.
