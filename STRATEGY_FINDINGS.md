# Strategy Findings

*From computer simulations of the **Lizard Peninsula Euchre League** rules (see [EUCHRE_RULES.md](EUCHRE_RULES.md)).*

These findings come from bots playing hundreds of thousands of hands under league rules. They are **evidence, not gospel**: the bots are decent but not expert, and real opponents bid differently. Each finding says how strong the evidence is.

---

## Finding 1: Round one, ordering up and picking up

> **Rechecked 20 Nov 2026 with Monte Carlo card play: holds.** One update: on the dealer's right, go alone with 4+ trumps including two top trumps. See Finding 12.

*Experiment run 16 Nov 2026. 200,000 deals and about 640,000 decisions, run twice (the second time with bots retuned from the first run's results).*

### How it was tested
Each time a player had to decide in round one, the same hand was played out every way they could have called it: **pass**, **order up**, or **go alone**. Everything else stayed the same, so any difference in points comes from that one decision. The tables show the **average net points per hand** for that player's team (their points minus the opponents'). A score of 0-0 was assumed.

"Trumps" counts the Benny and the Left Bower. For the dealer, trumps are counted **after** picking up and discarding, so they **include the card picked up**: "2 trumps" means the upcard plus 1 of the dealer's own. This applies to every dealer trump count in these findings.

### The short version

| Your seat | Pass unless you have… | Go alone with… |
|---|---|---|
| **Left of dealer** | 4 trumps (rarely worth just ordering up) | 4 trumps, including two of Benny / Right / Left |
| **Dealer's partner** (Up and Down) | 4 trumps | Up and Down is always alone |
| **Right of dealer** | Almost never order up, even with 4 trumps | Very rarely |
| **Dealer** | 3 trumps after picking up | 4 trumps, or 3 including the Benny |

### What's behind it

**1. Ordering the dealer up costs more than people think.** Ordering up from the dealer's left or right hands the dealer an extra trump. The bots did better **passing** with 3 trumps from either seat: about +0.6 net points by passing versus about 0 by ordering up. Passing keeps two good chances open: euchring the dealer's team if they call, or naming your own suit in round two.

| Left of dealer, by trumps | Pass | Order up | Alone |
|---|---:|---:|---:|
| 2 trumps | −0.05 | −0.90 | −1.74 |
| 3 trumps | **+0.56** | −0.01 | −0.41 |
| 4 trumps | +1.03 | +0.90 | **+1.08** |

From the **right of the dealer** it's even stronger. Passing beat ordering up even with 4 trumps (+1.25 versus +0.85).

This matches league experience: ordering up in round one is rare at the table.

**2. The dealer should pick up with 3 trumps and go alone with 4.** The dealer is the one seat where picking up pays, because the upcard goes into *their* hand.

| Dealer, trumps after pick-up | Pass | Pick it up | Alone |
|---|---:|---:|---:|
| 2 | −0.13 | −0.17 | −1.11 |
| 3 | −0.07 | **+0.56** | +0.30 |
| 4 | −0.02 | +1.18 | **+1.53** |
| 5 | −0.03 | +1.67 | **+3.03** |

With 2 trumps it's a toss-up, close enough that the score or a good off-suit Ace should decide it.

**3. Up and Down needs 4 trumps.** Because the dealer's partner always plays alone when they order up, 3 trumps isn't enough. Even 3 trumps with two top trumps came out behind passing.

| Dealer's partner, by trumps | Pass | Up and Down |
|---|---:|---:|
| 3 | **+0.79** | −0.05 |
| 4 | +0.96 | **+1.29** |

**4. Holding the Benny makes passing in round one more attractive.** The Benny is trump whatever suit is named, so it never loses value if you pass. A dealer holding the Benny with 2 trumps did much better passing (+0.90) than picking up (+0.17). Their team still had round two to come, with a guaranteed top trump in any suit.

**5. A trap: passing with a monster hand.** Holding the Benny, Right **and** Left Bower on the dealer's left, passing (+2.04) beat ordering up (+1.33) and going alone (+1.66). The opponents often call into the hand, and you euchre them, sometimes defending alone for 4. ⚠️ This depends on opponents calling freely, as the bots do. Against cautious opponents it could backfire.

### How much this matters
Bots retuned with these findings won **60.8%** of games against the original bots (20,000 games to 10, sides swapped every game, ±0.7%). Round-one bidding alone made that difference.

### Caveats
- **Bots, not people.** The bots' card play is simple: they draw trump with the boss, lead off-aces, let it go when their partner's winning, and win cheaply. Better play would shift some numbers.
- **Score not considered yet.** Everything assumes 0-0. Near the end of a game, for example when you're "in the hole", the right call can be different.
- **The bots' dealer was looser than this advice.** These runs used bots whose dealer picked up from a strength of about 4 (roughly 2 trumps). Later tests showed the exact threshold barely matters in games (see the note in Finding 2), so the bots now pick up from 5.5, closer to league play.
- **Groups with fewer than 300 hands aren't shown.** Rows marked "(close)" in the full results are within statistical noise.
- Full tables are produced by `npm run exp:order-up` in the `results/` folder (not saved in git).

---

## Finding 2: Round two, naming trump, and "against colour"

> **Rechecked 20 Nov 2026 with Monte Carlo card play: holds.** Both teams also need 3 trumps to name in round two (the non-dealing team can name next with 2 and an off-suit Ace). See Findings 10 and 12.

*Experiment run 16 Nov 2026 (run 2). 1,000,000 deals, with about 395,000 round-two decisions. The bots were calibrated so round two comes up in about **a third of hands** (33.6%), matching the league's estimate of 30–35%.*

### How it was tested
Whenever a player had a turn in round two, the same hand was played out **7 ways**: pass, or each of the three suits they could name, with or without going alone. As before, numbers are **average net points per hand** for that player's team.

"Same colour" means the suit of the same colour as the turned-down card ("next"). In league terms, **against colour** means:
- for the **non-dealing team**: naming the **opposite** colour
- for the **dealing team**: naming the **same** colour

### The short version

| Your seat | Name a suit with… | Go alone with… |
|---|---|---|
| **Left of dealer** | 3 trumps, preferably in **next**. 2 trumps in next is a toss-up. | 4 trumps |
| **Dealer's partner** | 3 trumps in an **opposite-colour** suit. Avoid next unless you have 4. | 4 trumps |
| **Right of dealer** | 3 trumps in **next**; 3 in an opposite-colour suit is a toss-up | 4 trumps (close to just naming it) |
| **Dealer** | Too few hands reached the dealer to say (see the note below) | |

By the time round two reaches the right of the dealer or the dealer, both players before them have passed twice, which tells you something about their hands. Those seats get the turn less often, so their numbers are less certain.

### 1. "Make next" is right for the non-dealing team

Hold the hand the same (same number of trumps and top trumps) and compare naming next with naming an opposite-colour suit. For the **left of the dealer**, next is worth about **+0.3 to +0.6 net points more per hand**:

| Left of dealer, naming the suit vs passing | Next | Opposite colour (against colour) |
|---|---:|---:|
| 2 trumps, 1 top trump | **+0.13** | −0.31 |
| 3 trumps, 1 top trump | **+0.57** | +0.09 |
| 4 trumps, 2 top trumps | **+1.56** | +0.99 |

With 3 trumps, naming next beats passing comfortably. With 3 trumps in an opposite-colour suit it's only slightly better than passing.

### 2. For the dealing team it's the reverse: avoid next

For the **dealer's partner**, naming the **same** colour (against colour for the dealing team) costs about **0.2 to 0.9 net points per hand** compared with the same hand in an opposite-colour suit:

| Dealer's partner, naming the suit vs passing | Opposite colour | Next (against colour) |
|---|---:|---:|
| 2 trumps, 1 top trump | **+0.11** | −0.29 |
| 3 trumps, 0 top trumps | **+0.39** | −0.39 |
| 3 trumps, 1 top trump | **+0.60** | +0.02 |
| 4 trumps, 1 top trump | **+1.40** | +0.75 |

**Why:** the dealer turned the card down, which hints that the dealing team is short in that colour. The data backs up the table wisdom in your glossary: *"if the upcard was turned down, the dealer's team is weak in that colour."* So "against colour" is a real risk for both teams.

### 3. The Benny weakens the colour effect
When your trumps include the Benny, the advantage of following colour roughly halves (about +0.2 to +0.3 instead of +0.4 to +0.6 for the left of the dealer). The Benny is trump whatever suit you name, so colour matters less when it's carrying your hand.

### How much this matters in a game
- Bots using these round-two thresholds beat bots without them **50.9%** of the time (20,000 games to 10, ±0.7%).
- The colour rule **on its own** won 50.3% (40,000 games, ±0.5%), which is within noise over whole games. It's clearly right hand by hand, but it only changes the call when two suits are close in strength.

### Note: run 1 was skewed, and why
The first run of this experiment (also 16 Nov) used bots whose dealer picked up **74%** of hands, so round two came up in only about **15%** of hands. That's far less than at the league. Tests showed how loosely the dealer picks up makes almost no difference to winning games (anywhere from strength 4 to 6.5 wins about 50%), so the bots were recalibrated to pick up from 5.5. That brings round two to about a third of hands. Run 2 confirmed the colour findings but corrected one point: **2 trumps in next from the dealer's left** looked like a call in run 1, but is really a toss-up.

### Caveats
- Who reaches round two depends on how the earlier players bid in round one. These bots rarely order up from the dealer's left or right (see Finding 1), and league players confirm that's rare at the table too.
- Same caveats as Finding 1: bot card play is simple, and the score was always 0-0.
- Full tables are produced by `npm run exp:round-two` in the `results/` folder.

---

## Finding 3: Going alone after the call (defending alone, taking over, answering)

> **Rechecked 20 Nov 2026 with Monte Carlo card play: holds.** One update: defend alone against a loner with 3 trumps including any top trump. See Finding 12.

> **Corrected 27 Dec 2026.** 3 trumps with only one top trump isn't enough to defend alone: against two makers it also needs an outside Ace, and against a loner it needs a second top trump. See Finding 23.

> **Rule correction, 26 Nov 2026.** The league confirmed that the maker's partner, if they still have a turn, may drop the maker and go alone **even when nobody else is alone** (not only to take over a loner or answer a lone defender). The engine allowed only those two cases, so this option was never offered in any experiment. The results below are unaffected: they compare passing with the options that were tested. Finding 18 tests the new option: go alone only with 5 trumps, or 4 or 3 strong trumps plus an off-suit Ace.

*Experiment run 16 Nov 2026, three times. Run 3 used 2,000,000 deals and about 1.6 million decisions, with bots calibrated to the league: makers go alone in about **1 hand in 10**, someone defends alone in about 1 in 20, and round two comes up in about a third of hands. All three runs agreed closely, including runs with loners at 1 in 3 and 1 in 7.*

### How it was tested
Whenever a player had an after-the-call turn where going alone was allowed, the hand was played out both ways from that exact point: **pass** or **"Drop"**. Numbers are average **net points per hand** for that player's team. The "euchre" columns show how often the makers were euchred. A dealer who picks up the upcard is judged on their hand after picking up and discarding.

### The short version

| Situation | Worth it with… |
|---|---|
| **Defend alone against two makers** | 3 trumps including a top trump (Benny, Right or Left). Clearly with 4. |
| **Defend alone against a loner** | Only with 3 trumps including the Benny, or 4 trumps including a top trump |
| **Take over your partner's loner** | Almost never. Even 3 trumps with two top trumps loses about a point. |
| **Dealer takes over Up and Down** | Only with 4 trumps after picking up |
| **Take over your partner's lone defence** | Almost never (rare exception: 3 trumps with a top trump) |
| **Answer a lone defender** | Never. It costs 2–3 points per hand. |

### 1. Defending alone against two makers pays more often than you'd think

Defending alone makes a euchre less likely, because your partner's cards are gone, but a euchre is then worth **4 instead of 2**. With 3 decent trumps the trade is worth it:

| Defender's hand (in trump) | Pass | Defend alone | Euchre if pass | Euchre if alone |
|---|---:|---:|---:|---:|
| 2 trumps, 1 top | −0.21 | −0.71 | 27% | 7% |
| 3 trumps, no top | +0.03 | −0.28 | 35% | 15% |
| 3 trumps, 1 top | +0.41 | +0.43 | 47% | 29% |
| 3 trumps, 2 top incl. Benny | +1.21 | **+2.10** | 74% | 62% |
| 4 trumps, 1 top | +0.94 | **+1.89** | 65% | 58% |

Bots using these thresholds defend alone in about 1 hand in 20, the same as at the league.

### 2. Defending alone against a loner needs more
Against a single opponent, your partner's help matters less, but the loner is usually strong. Only **3 trumps including the Benny** (+0.40 versus +0.12) or **4 trumps including a top trump** (+0.80 versus −0.04) came out ahead. The rarer loners are, the stronger they tend to be, so the bar is high.

### 3. Don't drop a partner who has already gone alone

| Taking over partner's loner | Pass (let partner play) | Take over |
|---|---:|---:|
| 2 trumps, 1 top | +1.77 | −0.67 |
| 3 trumps, 1 top | +1.81 | +0.91 |
| 3 trumps, 1 top incl. Benny | +1.86 | +0.71 |

Your partner only went alone with a strong hand. Dropping them throws that hand away and replaces it with yours. The one exception is the **dealer in Up and Down with 4 trumps after picking up** (+2.42 versus +2.02). The dealer gets the upcard and a discard, so their hand can genuinely be better.

**Answering a lone defender** is worse still: with 2 trumps it costs about 3 points per hand. The lone defender is strong, and halving your own team only helps them.

### How much this matters in a game
Bots using these after-call settings beat bots without them **50.7%** of the time (40,000 games to 10, ±0.5%). It's a small edge, because these situations don't come up often.

### Open question: should dealers go alone more?
Finding 1 suggested a dealer should go alone from about **3 trumps with a top trump** after picking up. Bots that do that go alone in about **1 hand in 3**, far more than the league's estimate of 1 in 10 to 1 in 12. Cutting loners to league levels (1 in 10) cost the bots about **2.5% of games**. There are two possible explanations:
- **League players could profitably go alone more often**, or
- **the bots defend badly against loners**, which makes loners look better than they are.

There is evidence for the second. Against a loner, a defender with a very strong hand sometimes euchred the loner **more often alone than with their partner** (85% versus 49% with 3 trumps including Benny and another top trump). That suggests the bot partners get in each other's way. (Seen in runs 1 and 2; too few such hands in run 3 to show.) A stronger bot (Monte Carlo, which plays out possible hands before each card) would settle this.

### Caveats
- Same caveats as Findings 1 and 2: bots, not people, and the score was always 0-0.
- Some situations are rare, so rows with fewer than 300 hands aren't shown.
- Full tables are produced by `npm run exp:alone` in the `results/` folder.

---

## Finding 4: When the dealer should go alone (testing the league rule)

*Experiment run 16 Nov 2026. 1,000,000 deals, with 429,000 dealer decisions holding 3+ trumps after picking up. Bots calibrated to the league (loners about 1 in 10).*

**The league rule of thumb:** the dealer should go alone with **at least 3 big trumps and only one suit outside, preferably an Ace.** Here, "big trumps" means the Benny, Right, Left and Ace of trumps. Hands were grouped by their shape **after picking up and discarding**, and each was played out three ways: pass, pick up, and pick up alone.

### The rule holds up

| Dealer's hand after the discard | Pick up | Alone | Alone march | Verdict |
|---|---:|---:|---:|---|
| 3 trumps, all big, outside **Ace** | +1.44 | **+2.27** | 45% | Alone, clearly |
| 3 trumps, all big, outside card not an Ace | +1.13 | +1.10 | 11% | Toss-up |
| 4 trumps, 3 big, outside Ace | +1.68 | **+3.19** | 73% | Alone, clearly |
| 4 trumps, 3 big, no outside Ace | +1.40 | **+1.72** | 24% | Alone |

"Preferably an Ace" is exactly right. With 3 trumps, the outside Ace is what turns a toss-up into a clear loner.

### Where the data goes further

| Dealer's hand after the discard | Pick up | Alone | Verdict |
|---|---:|---:|---|
| 3 trumps, 2 big, one outside suit, Ace | +1.10 | **+1.38** | Alone |
| 3 trumps, 2 big, two outside suits, Ace | +0.93 | **+1.14** | Alone |
| 3 trumps, 2 big, no outside Ace | +0.82 | +0.55 | Pick up |
| 4 trumps, 1 big, outside Ace | +1.12 | **+1.60** | Alone |
| 4 trumps, 2 big, outside Ace | +1.42 | **+2.45** | Alone |
| 4 trumps, 2 big, no outside Ace | +1.11 | +1.18 | Alone (narrowly) |
| 5 trumps, any | | | **Always alone** |

- **The outside Ace is the single biggest factor.** In every group it adds about 0.8 to 1.2 points to going alone.
- **One outside suit is better than two,** as the rule says. Two outside suits with an Ace still favour going alone.
- With **3 trumps and no outside Ace**, picking up is better however good the trumps are.

### How to read this
The league rule is a **safe, solid version** of what the data shows. The data suggests going alone a bit more often when you hold an outside Ace. That matches the open question in Finding 3. The same caveat applies: the bots may defend badly against loners, which would flatter going alone. Against good human defenders, the league rule may be just right.

### The two tests: a real chance of all 5, and no extra euchre risk
Going alone only gains when you take **all 5 tricks** (4 points instead of 2). Taking 3 or 4 scores 1 point either way. It costs when it turns a made hand into a **euchre**. So go alone when **both** of these are true:
1. you have a decent chance of all 5, and
2. going alone doesn't noticeably raise the risk of being euchred.

The average points above already weigh both, but here is how the hands actually end:

| Dealer's hand after the discard | All 5: partner → alone | Euchred: partner → alone | Average points: partner → alone |
|---|---|---|---|
| 3 big trumps, 1 outside suit, **Ace** | 48% → **45%** | 1% → **3%** | +1.44 → **+2.27** |
| 3 big trumps, 1 outside suit, no Ace | 22% → 11% | 3% → 7% | +1.13 → +1.10 |
| 3 trumps (2 big), 1 outside suit, Ace | 27% → 21% | 5% → 9% | +1.10 → +1.38 |
| 4 trumps (1 big), 1 outside suit, Ace | 28% → 25% | 5% → 5% | +1.12 → +1.60 |
| 3 trumps (2 big), no outside Ace | 13% → 5% | 10% → 20% | +0.82 → +0.55 |

- **On a strong hand, your partner adds very little.** With 3 big trumps and an outside Ace, the chance of all 5 is 48% with partner and 45% alone. Going alone keeps nearly all the march chances and doubles what they're worth.
- **The outside Ace keeps both tests passing.** Without it, the chance of all 5 halves when you go alone, and the euchre risk doubles.
- **Weaker loners mostly score 1 point.** On a hand like 3 trumps with 2 big trumps and an Ace, about 70% of loners end with 3–4 tricks, scoring the same 1 point as with a partner. Going alone edges ahead only because about 1 in 5 becomes a 4-point march, against a small rise in euchres. That's a thin edge, and it's exactly where weak bot defence against loners would flatter the result.

**So the league rule is the safe line:** it goes alone only when both tests pass comfortably. The data rule also takes the borderline hands.

### Teaching the bots to think in hand shape
Bots were given each rule for the dealer's loner and played 40,000 games head to head (±0.5%). Everything else used the league-calibrated settings.

| Dealer's loner rule | Loners overall | Dealer loners | Result |
|---|---:|---:|---|
| Strength score (previous bots) | 1 in 10 | 0.9% of hands | baseline |
| **League rule** (3 big trumps, one outside suit) | 1 in 8 | 3.6% | Beats the strength score **51.0%** |
| **Data rule** (the "go alone" rows above) | 1 in 4 | 16.3% | Beats the strength score 52.8%, and the league rule **52.3%** |

- **The league rule is a real improvement** on a plain strength score, at a loner rate close to the league's own.
- **The data rule wins more against bots,** but by going alone in a quarter of hands. That's far more than at the league, and it's exactly the open question from Finding 3. Against good human defenders, the league rule may well be the better one.
- For the strongest bots, deciding the dealer's loner by shape played as well as the old approach (50.1%) with fewer loners. It's now their default.

Full table: `npm run exp:dealer-alone`, written to the `results/` folder.

---

## Finding 5: The Monte Carlo bot, and the loner question revisited

*Experiments run 17 Nov 2026.*

### A much stronger card player
The **Monte Carlo bot** imagines many possible deals of the cards it can't see (20 per decision), consistent with everything it has seen: its own hand, the cards played, who has shown out of a suit, and whether the dealer picked up. For each imagined deal it plays out every card it could play, then picks the one that scored best on average. It never peeks at hidden cards.

With **the same bidding**, Monte Carlo card play beat the rule bots' card play in **59.7%** of games (1,500 games to 10, ±2.5%). The rule bots' simple card play was the biggest weakness in Findings 1–4.

### Do extra loners still pay when everyone defends well?
Findings 3 and 4 left an open question: the bots did better going alone more often than the league does, but was that only because rule bots defend loners badly? To test it, **all card play** was done by the Monte Carlo bot, and only the dealer's loner rule differed (everything else used the league-calibrated settings). The main comparison ran **12,000 games** to 10, in four chunks of 3,000.

| Bidding | Goes alone (of its contracts) | Result vs league rule |
|---|---:|---|
| **League rule** (3 big trumps, one outside suit) | 12% | baseline |
| Data rule (Finding 4) | 25% | **51.7% (±0.9%)** |

All four chunks favoured the data rule (51.6%, 52.9%, 51.3%, 50.8%). A separate 3,000-game run with an even more loner-happy setting (dealer alone from strength 8) gave 51.7% (±1.8%).

### The gain from going alone, compared with keeping your partner
The question that matters is not how many points a loner scores, but **how many more it scores than the same hand would with your partner**. So the same dealer hands were played out both ways, with Monte Carlo card play throughout (60,000 deals):

| Dealer's hand | Hands | With partner: all 5 / 3–4 / euchred | Alone: all 5 / 3–4 / euchred | Points with partner | Points alone | **Gain from going alone** |
|---|---:|---|---|---:|---:|---:|
| **League rule says alone** | 2,139 | 54% / 45% / 1% | 46% / 51% / 3% | +1.51 | +2.27 | **+0.76** (±0.06) |
| **Only the data rule says alone** | 7,908 | 34% / 61% / 5% | 27% / 65% / 8% | +1.20 | +1.56 | **+0.36** (±0.03) |
| Neither rule (keep partner) | 2,338 | 12% / 63% / 26% | 4% / 48% / 48% | +0.35 | −0.33 | **−0.68** (±0.07) |

- **The league rule's loners gain +0.76 points per hand** over keeping partner.
- **The extra loners gain +0.36 per hand:** smaller, but clearly real. With partner these hands take all 5 about a third of the time (2 points); alone about a quarter of the time (4 points). Euchres rise only from 5% to 8%.
- **Hands neither rule picks lose 0.68 per hand** by going alone, so keeping your partner is clearly right there.
- **Small gains on many hands add up.** The extra loners are about 3.7 times as common as the league rule's, which is why they move the game win rate.
- **Good defence did not wipe out the extra loners.** With strong card play on both sides, the data rule still won (51.7%, compared with 52.3% under rule-bot play). So "the bots just defend badly" is **not** the explanation.

**Answer:** the league rule is sound, but **a little too cautious**. Going alone with more hands wins slightly more games: in particular **3 trumps (2 big) with an outside Ace**, and **4 trumps (2 big) even without one**. The extra loners mostly score 1 point, as you'd expect, but enough of them become 4-point marches to make them worth it.

One caution remains: this is bots against bots. Bidding is still rule-based (only the card play is Monte Carlo), and real opponents may defend loners differently.

Full results: `npm run exp:mc-loners -- 3000 league-v3-shape league-rule 20 <firstGame>` for each chunk, then `node experiments/mc-loners-combine.ts results/*-from*.json`.

---

## Finding 6: Calling by the score ("in the hole")

*Experiment run 17 Nov 2026. 600,000 deals in games to 10, with league-calibrated rule bots.*

> **Games to 15 or 20:** these rules apply unchanged. What matters is how many points each team still **needs**, not the score itself: 14–14 in a game to 15 is the same position as 9–9 in a game to 10. Read "on 9" as "needing 1", and so on.

### Why points stop mattering
Near the end of a game, what matters is **winning the game**, not points. On 9 in a game to 10, a 4-point loner is worth no more than 1 point, and a euchre can hand the opponents the game. So this experiment judges every choice by **how much it changes your chance of winning the game**.

First, a **win-chance table** was built by playing 2,000 games from every score (0–9 against 0–9), with each team dealing next. Two things stand out:
- **At 9–9, the team dealing next wins about 61% of the time.** The dealer's edge is large at the end.
- At 9 against 5, you win about 92% of the time. At 5 against 9, about 9%.

Then every calling decision was played out every way (pass / call / call alone), and the win chance after each outcome was compared. Situations are from the deciding team's point of view: **neither close** (both on 0–7), **we need 2** (on 8), **we need 1** (on 9, "in the hole"), **they need 1**, and **both need 1** (9–9).

Numbers below are **percentage points of game-winning chance** gained by calling instead of passing, or by going alone instead of keeping your partner. Bold = outside statistical noise. Dealer trump counts **include the card picked up** ("2 trumps" = the upcard plus 1 of their own).

### 1. At 9–9, call with almost anything, and never go alone

| 9–9, round one | Gain from calling vs passing | Gain from going alone vs keeping partner |
|---|---:|---:|
| Dealer, **1 trump** after picking up | **+4.7** | **−32.6** |
| Dealer, 2 trumps | **+24.1** | **−31.0** |
| Dealer, 3 trumps | **+42.6** | **−11.5** |
| Left of dealer, 3 trumps | **+10.0** | **−15.5** |
| Left of dealer, 2 trumps | **+2.6** | **−31.6** |

In round two at 9–9, naming your best suit gains **+20 to +49 points** of winning chance, **even with a single trump**. Whoever makes trump first wins with any 3 tricks, so passing hands the opponents the chance. Going alone adds nothing (one point wins) and only adds euchre risk. This confirms your glossary entry: *"both teams have a stronger incentive to call trump."*

### 2. In the hole (we need 1): call a bit more freely, never go alone

- **Dealer: pick up with 2 trumps** (+1.7). Normally that's slightly negative (−1.2).
- **Left/right of dealer:** still don't order up lightly. Even 3 trumps loses (−3.7). You need 4.
- **Going alone is never worth it** when one point wins: −0.1 to −9 points of winning chance in every case.

### 3. Needing 2 (on 8): don't go alone
A march with your partner (2 points) already wins the game, so going alone only adds risk. It was negative in every group, for example the dealer with 4+ trumps: −1.4. Calling thresholds are about the same as usual, slightly stricter, because a euchre hurts more.

### 4. When they need 1: be bolder
- **Going alone is worth more:** you need big points to catch up. Dealer with 4+ trumps: **+5.3** for going alone. Round two with 4+ trumps from the dealer's left: **+3.4**.
- **Round two: name more freely.** From the dealer's left, naming with only 1–2 trumps gains about **+2.0**. If you pass, the opponents may call, and one more point wins it for them.
- Round one ordering up from the dealer's left or right is still not worth it.

### Testing a league theory: "if the opposition is in the hole, the dealer should always call"
Tested on 1.5 million deals with the opponents on 9 and our team on 0–8, our player dealing.

**Round one: only with 3+ trumps.** Picking up a weak hand risks a euchre, which hands them the game:

| Dealer's trumps after picking up | Win chance if pass | If pick up | Gain from picking up |
|---:|---:|---:|---:|
| 1 | 8.1% | 5.2% | **−2.9** |
| 2 | 9.4% | 8.3% | **−1.0** |
| 3 | 10.5% | 12.1% | **+1.7** |
| 4+ | 11.6% | 16.7% | **+5.2** |

**Round two: yes, call.** If everyone passes and it comes back to the dealer, calling beats a throw-in. A throw-in keeps the score where it is **and gives the opponents the next deal**, which is the dealer's edge, for the team that only needs one point:

| Dealer's trumps in their best suit | Win chance if thrown in | If call | Gain from calling |
|---:|---:|---:|---:|
| 2 | 9.6% | 12.0% | **+2.5** |
| 3 | 9.2% | 15.1% | **+6.0** |
| 4+ | 9.3% | 19.6% | **+10.4** |

**As a whole policy,** "the dealer always calls in both rounds" did slightly worse than normal play: about −0.7 points of win chance on average, over 5,000 games from each score (us 0–8, them 9). It wasn't better at any score. The weak round-one pick-ups cost more than the round-two calls gain.

**How often does "always pick up" survive?** Over about 358,000 hands where it came round to the dealer in round one with the opponents on 9:

| Dealer's trumps after picking up | Always pick up: we make it | Always pick up: euchred (they win) | If pass: they win on this hand | If pass: we score |
|---|---:|---:|---:|---:|
| 1 | 37% | 63% | 67% | 33% |
| 2 | 59% | 41% | 65% | 35% |
| 3 | 81% | 19% | 62% | 38% |
| 4+ | 96% | 4% | 59% | 41% |
| **All hands** | **69%** | **31%** | **63%** | **37%** |

So the dealer who always picks up **stays in the game about twice as often** (69% against 37%). Yet the chance of winning the game barely changes, because:
- **After picking up and making it,** you usually score just 1 point. They still need only 1, and **they deal next**.
- **When you pass and survive,** your team has scored, either by euchring them (+2) or by naming trump in round two and making it (+1, or +2 for a march). *Corrected 24 Nov 2026: an earlier version said this was "usually" a euchre, but the test didn't split these outcomes, so that was an assumption.*

For example, at 5–9 with 2 trumps: picking up survives 59% of the time but leaves you on 6 against their deal (about a 12% chance of winning from there). Passing survives 35% of the time; *if* that were a euchre, it would leave you on 7 (about 20%). These come out nearly even. (This example is an illustration under that assumption; the measured result is the win-chance table above.)

**Refined rule:** when the opponents are in the hole, the dealer picks up in round one **only with 3+ trumps**, but **always calls if it comes back round in round two** (2+ trumps in the best suit, which is almost every hand).

*Caveat:* with these bots, round two almost never reaches the dealer (0.01% of hands), because someone names first. The round-two numbers come from a setup where the other three pass with plausibly weak hands (no suit of strength 5+), not from natural play.

### 5. Neither close
Matches Finding 1: the dealer picks up with 3 trumps, the left and right rarely order up, and going alone pays with 4 trumps.

### Summary table: what changes with the score

| Score | Calling | Going alone |
|---|---|---|
| Neither close | As Findings 1–2 | As Findings 3–5 |
| We need 2 | About the same | **Don't**: a march with partner wins |
| We need 1 (in the hole) | Dealer a bit looser (2 trumps) | **Never** |
| They need 1 | Round two looser | **More often**: you need the points |
| Both need 1 (9–9) | **Call with almost anything**, especially the dealer and in round two | **Never** |

### Teaching the bots to call by the score
The bots were given these rules as an on/off option:
- **Both need 1:** the dealer always picks up; the left of the dealer orders up with 2+ trumps, the right with 3+; always name in round two; never go alone.
- **We need 1:** the dealer picks up with 2+ trumps (including the upcard); never go alone.
- **We need 2:** never go alone.
- **They need 1:** the dealer picks up only with 3+ trumps and goes alone with 4+; name more freely in round two; the dealer always calls if it comes back round.
- **Never defend alone** when a normal euchre already wins the game.

Head to head against identical bots that ignore the score (same deals, sides swapped):

| Bot settings | Full games (100,000) | Games starting from 7–9 each (60,000) |
|---|---:|---:|
| League-calibrated, league loner rule | **50.9%** (±0.3) | **51.8%** (±0.4) |
| Strongest (shape rule) | **50.8%** (±0.3) | **51.9%** (±0.4) |

Calling by the score wins about **1 extra game in 100** overall, and about **2 in 100** in games that are already close. The gain is small over a whole game because the score only matters in the last few hands. Score-aware calling is now on by default for the strongest bots.

### Caveats
- Rule bots and rule-bot card play.
- Games to 10 only. Games to 15 or 20 will have the same pattern near the end, but the table needs rebuilding for each target.
- Full tables: `npm run exp:win-chance`, then `npm run exp:score-aware`, written to the `results/` folder.

---

## Finding 7: Where you sit changes what to do with a strong hand

*Experiment run 18 Nov 2026. 250,000 deals; about 23,000 strong-hand decisions (including 2,000 with the Benny, Right and Left). Monte Carlo card play for all four players, league-calibrated bidding.*

**League theory:** with the Benny, Right and Left on the **dealer's left** you can pass, because you have first call in round two if the dealer doesn't pick up. On the **dealer's right** you should order up, or in round two your partner or the dealer's partner may call another suit.

Each strong hand (in the upcard's suit) was played out three ways from the player's round-one turn. Numbers are average net points per hand.

| Hand (in the upcard's suit) | Seat | Pass | Order up | Alone | Best |
|---|---|---:|---:|---:|---|
| **Benny + Right + Left** | **Left of dealer** | **+2.19** | +1.42 | +2.09 | **Pass** |
| **Benny + Right + Left** | **Right of dealer** | +1.08 | +1.27 | **+1.59** | **Go alone** |
| 4+ trumps | Left of dealer | +0.85 | +0.93 | **+1.10** | Go alone |
| 4+ trumps | Right of dealer | +0.85 | +0.88 | +0.78 | Toss-up |
| 3 trumps, 2 top trumps | Left of dealer | **+1.05** | +0.57 | +0.43 | Pass |
| 3 trumps, 2 top trumps | Right of dealer | **+0.88** | +0.53 | −0.05 | Pass |

**The theory is confirmed.** On the left, passing is best. On the right, passing is the **worst** choice, and going alone is best.

### Why: what happens after you pass with the Benny, Right and Left

| From the dealer's **left** | How often | Points |
|---|---:|---:|
| Round 2: **you** name trump | 77% | +2.25 |
| Dealer picks up, and you euchre them | 23% | +2.00 |

| From the dealer's **right** | How often | Points |
|---|---:|---:|
| Round 2: your **partner** names the other colour | 36% | +0.66 |
| Dealer picks up, and you euchre them | 20% | +2.00 |
| Round 2: your partner names the same colour | 18% | +1.51 |
| Round 2: an **opponent** names the other colour | 17% | −0.11 |
| Round 2: you get to name | 9% | +1.97 |

- **From the left, every outcome is excellent.** Either the dealer picks up into your hand and you euchre them, or you name trump first in round two.
- **Naming next keeps all three top trumps.** In the same-colour suit, the Benny is still trump, your Left Bower becomes the Right Bower, and your Right Bower becomes the Left. So passing costs you nothing.
- **From the right,** half the time someone else names trump in round two. When it's the other colour, your bowers become ordinary Jacks.

### Other seat effects
- **4 trumps:** going alone pays on the dealer's left (+0.25 over passing). On the right it's a toss-up.
- **3 trumps with 2 top trumps:** pass from either seat, but passing is worth more from the left (+1.05 against +0.88), again because of first call in round two.
- **General principle:** the dealer's left can **afford to wait**, because round two comes to them first. The dealer's right **can't**: if they pass, two other players get to name before them in round two.

### Teaching the bots
The bots now use a seat-aware rule in round one:
- **Dealer's left:** pass with the Benny, Right and Left; go alone with 4+ trumps.
- **Dealer's right:** go alone with the Benny, Right and Left; otherwise as normal.

Head to head over **400,000 games** (rule-bot card play), seat-aware bots won **50.1%** (±0.2%), too small a difference to measure. That's expected: these hands are rare (the Benny, Right and Left in the upcard's suit turns up for a given player in about 0.4% of deals). So even a gain of nearly a point per hand adds up to perhaps 1 extra game in 300–500. The hand-by-hand evidence above is solid, so the rule is on by default for the strongest bots.

Full results: `npm run exp:seat`, written to the `results/` folder.

---

## Finding 8: Card play (opening lead, trumping in, let it go)

*Experiments run 18 Nov 2026. 160,000 hands bid and played by Monte Carlo bots; about 250,000 card decisions. Whenever a tactic applied, the hand was played out from that exact card each way (all four players Monte Carlo). Numbers are average net points per hand for the deciding player's team. Only four-handed hands (no loners). Gaps under about 0.05 are within noise.*

### 1. Opening lead by the makers: draw with the top trump; don't open with an off-suit Ace

> **Corrected 20 Nov 2026.** The first version of this table averaged "Off-suit Ace" over every hand, including hands without one, which made the Ace look much worse than it is. The figures below are from a fresh run (96,000 hands) with the hands split by whether the maker holds an off-suit Ace. The advice is the same, but the Ace's gap is smaller.

| Maker holds… | Highest trump (draw) | Low trump (gone fishing) | Low off-suit | Off-suit Ace |
|---|---:|---:|---:|---:|
| 2 trumps **including the top trump**, an off-suit Ace | **+0.84** | +0.67 | +0.62 | +0.78 |
| 3+ trumps **including the top trump**, an off-suit Ace | **+1.28** | +1.02 | +1.05 | +1.01 |
| 3+ trumps **including the top trump**, no off-suit Ace | **+0.96** | +0.60 | +0.86 | |
| 2 trumps, not the top trump, an off-suit Ace | +0.43 | **+0.48** | +0.29 | +0.38 |
| 3+ trumps, not the top trump, an off-suit Ace | +0.95 | **+1.02** | +0.77 | +0.81 |
| 3+ trumps, not the top trump, no off-suit Ace | +0.63 | **+0.64** | +0.58 | |

- **Holding the top trump: draw with it.** It's the best lead every time, by about 0.1–0.3 points.
- **Without it, gone fishing and drawing are about equally good** (gone fishing slightly ahead).
- **Don't open with the off-suit Ace.** It's never the best lead, usually 0.05–0.3 points behind drawing. Draw first and cash the Ace later.
- The **maker's partner** leading should lead trump: with 1 trump, +1.15 against +0.99 for the Ace.

### 2. Opening lead by the defenders: lead an off-suit Ace if you have one; don't lead trump

| Defender's leader holds… | Off-suit Ace | Low off-suit | Low trump |
|---|---:|---:|---:|
| 1 trump, an off-suit Ace | **−0.75** | −0.82 | −0.85 |
| 2 trumps, an off-suit Ace | **−0.11** | −0.19 | −0.35 |
| 1 trump, no off-suit Ace | | **−1.00** | −1.13 |
| 2 trumps, no off-suit Ace | | **−0.40** | −0.70 |

### 3. Trumping in: almost always trump in
When you're out of the suit led and an opponent is winning, trumping in beat throwing off in **every** situation tested:
- **Last to play, or one opponent still to play:** better by about **+0.4 to +1.0**.
- **Two players still to play:** a smaller gain, about **+0.1 to +0.2**, because someone may still over-trump.

### 4. Let it go, when your partner is already winning: only if their card is safe

| Situation | Let it go | Take it |
|---|---:|---:|
| You're last to play (makers) | **+0.81** | +0.42 |
| You're last to play (defenders) | **+0.39** | −0.16 |
| Opponent still to play, partner's card **can't** be beaten (makers) | **+1.13** | +0.91 |
| Opponent still to play, partner's card **can't** be beaten (defenders) | **+0.22** | −0.14 |
| Opponent still to play, partner's card **could** be beaten (makers) | +0.78 | **+1.00** |
| Opponent still to play, partner's card **could** be beaten (defenders) | −0.18 | **+0.10** |

**Let it go when your partner's card is safe. Take the trick when an opponent still to play could beat it.**

### 5. Let it go, when your partner plays after you: only with a weak hand
You play before your partner and could win the trick now, but go low to save your better cards for later tricks:

| Your side, and your trumps | Win it now | Go low (leave it to partner) |
|---|---:|---:|
| Makers, 3+ trumps | **+0.76 to +1.09** | +0.56 to +0.79 |
| Makers, 2 trumps | **+0.42 to +0.95** | +0.23 to +0.72 |
| Makers, 1 trump | **+0.18 to +0.54** | −0.08 to +0.24 |
| Defenders, 2–3 trumps | **−0.24 to +0.25** | −0.38 to +0.10 |
| Defenders, **1 trump**, your winner can't be beaten | −0.50 | **−0.42** |
| Defenders, **1 trump**, your winner could be beaten (suit led) | −0.74 | **−0.68** |

- **With 2+ trumps, win it now.** It's better by about 0.2–0.3 points. If your hand is strong overall, you don't need to save anything.
- **With a weak hand, especially as a defender with 1 trump,** going low is as good or slightly better. You keep your one good card for a later trick.
- Overall it's a **narrow tactic**: in most situations, take a trick you can win.

### Teaching the bots: some tactics need good follow-up play
Each of the three new card-play rules was given to the rule bots on its own and tested over 100,000 games:

| Rule added | Win rate vs bots without it |
|---|---:|
| **Take the trick when an opponent still to play could beat your partner's card** | **51.3%** (±0.3) ✅ |
| Weak defender (1 trump or none) goes low, leaving it to partner | 49.4% (±0.3) ❌ |
| Makers open with a low trump when not holding the top trump (gone fishing) | 48.8% (±0.3) ❌ |

The tactics in sections 1 and 5 were measured with **strong play for the rest of the hand**. With the rule bots' simpler play for the remaining tricks, they backfire. For example, gone fishing gives away the lead cheaply, and only pays if the following tricks are played well. The lesson applies to people too: **the subtler tactics need good follow-up play.** The plain rule, taking a trick your partner could lose, works even for a simple player. The bots now use only that one.

### Caveats
- These test one card choice at a time, with strong (Monte Carlo) play for everything else.
- Loner hands were left out; they need their own tests.
- Full tables: `npm run exp:card-play`, written to the `results/` folder.

---

## Finding 9: The opening lead, and the player on the dealer's left

*Experiment run 19 Nov 2026. 120,000 deals. Monte Carlo card play for all four players, league-calibrated bidding. Part A: about 99,000 four-handed hands, each played out four times. Part B: about 120,000 call-or-pass decisions.*

**Question:** the player on the dealer's left always leads the first trick. Can they take advantage of that, beyond passing with the Benny, Right and Left (Finding 7)?

### Part A: leading the first trick is worth very little in itself
Each hand was played out with the same cards and trump, changing **only who leads the first trick**. Numbers are the change in net points for the left player's team if they had **not** led (bold = outside noise).

| Left player is… | Hands | Leads (normal) | Plays second | Plays third (partner leads) | Plays last (back hand) |
|---|---:|---:|---:|---:|---:|
| **Maker** | 25,347 | +0.54 | **−0.03** | −0.01 | −0.00 |
| Maker's partner | 2,345 | +0.75 | **+0.10** | **+0.08** | −0.00 |
| Maker's partner, **no trumps** | 526 | +0.44 | **+0.33** | **+0.24** | **+0.12** |
| **Defender** | 71,312 | −0.60 | **+0.03** | **+0.07** | **+0.04** |
| Defender, 2 trumps | 23,288 | −0.33 | +0.00 | **+0.11** | **+0.09** |
| Defender, **3+ trumps** | 5,965 | +0.49 | **+0.10** | **+0.14** | **+0.18** |

- **For a maker, the opening lead is worth only about 0.03 points per hand.** Holding the trumps matters; who leads hardly does. It's **not a reason to call on a weaker hand.**
- **For a defender, leading is a slight disadvantage.** A defender with trumps would rather sit **behind** the makers (back hand), so they can over-trump or let it go. The gain is +0.18 for a defender with 3+ trumps playing last.
- The left player is a **defender in about 70%** of hands, so most of the time the lead isn't helping them at all.
- **Worst case:** the maker's partner on the left with **no trumps**. They have to lead from nothing, and would be +0.33 better off playing second.

### Part B: calling by seat, the same hand on the left and the right
Call against pass for the same hand shape. If the left player's team makes trump, the left player leads. If the right player's team makes it, the left player (an opponent) leads.

**Round one (order up, keep partner), trumps in the upcard's suit:**

| Hand | Left: call vs pass | Right: call vs pass | Left minus right |
|---|---:|---:|---:|
| 2 trumps (any) | **−1.11** | **−0.93 to −1.17** | small |
| 3 trumps, no or 1 top trump | **−0.52 to −0.76** | **−0.62 to −0.82** | +0.07 to +0.10 |
| 3 trumps, **2+ top trumps** | **−0.54** | **−0.28** | **−0.27** |
| 4+ trumps, 1 top trump | **+0.29** | +0.06 | +0.23 (noise) |
| 4+ trumps, **2+ top trumps** | −0.04 | **+0.32** | **−0.37** |

*(Top trumps = the Benny, Right and Left.)*

- **Ordering up with 2–3 trumps loses from either seat,** which confirms Finding 1.
- **The seat difference is in the strong hands, and it goes against calling from the left.** With 2 or more top trumps, ordering up is worth 0.27–0.37 **less** from the left than from the right. This is the Finding 7 effect: the left player gets first say in round two, so they can afford to pass. The right player can't.
- **4+ trumps with 2+ top trumps:** on the right, order up (+0.32). On the left, ordering up gains nothing over passing. (Finding 7 shows going alone is better still from the left.)

**Round two (name your best suit, keep partner):**

| Hand | Left of dealer (speaks first) | Right of dealer (speaks third) |
|---|---:|---:|
| 2 trumps, 1 top trump | **−0.20** | −0.11 |
| 3 trumps, 1 top trump | **+0.27** | **+0.55** |
| 3 trumps, 2+ top trumps | **+0.42** | **+0.37** |

- **On the left, name with 3 trumps including a top trump. Pass with 2.** Your partner and the right of dealer still get a chance.
- The right of dealer rarely gets a 3-trump chance in round two (about 300 hands each), but when they do, naming pays well, because passing usually means a throw-in.

### The short version
- **The opening lead is not much of an advantage in itself:** about 0.03 points per hand for a maker. Don't call lighter because you'll lead.
- **The left seat's real advantage is first say in round two.** With strong hands (2+ top trumps), pass more readily in round one from the left than from the right. Finding 7 is the extreme case of this.
- **As a defender, the back hand beats the lead** when you hold trumps.

No bot change was needed: the seat-aware rules from Finding 7 already cover the hands where this matters. (Finding 10 follows up the round-two result.)

### Caveats
- With strong players everywhere, the lead may matter less than at the pub, where an early lead can set the tone. The test can't measure that.
- Only four-handed hands; loners leave out a player and change who leads.
- Full tables: `npm run exp:lead`, written to the `results/` folder.

---

## Finding 10: Making next needs 3 trumps (or 2 and an off-suit Ace)

*Experiment run 20 Nov 2026. 240,000 deals; about 130,000 round-two decisions by the non-dealing team. Every suit the player could name with 2+ trumps was played out against passing, from the same position. Monte Carlo card play for all four players, league-calibrated bidding.*

**Question:** Finding 2 says the non-dealing team should make next. Finding 9 says the dealer's left should pass in round two with only 2 trumps. Which wins when the 2 trumps are in next?

### Both are right: next is much better, but 2 trumps still isn't enough
Gain from naming the suit (partner kept) instead of passing, for the player on the **dealer's left**. Bold = outside noise.

| Trumps in the suit | Top trumps | **Next** | Opposite colour |
|---|---|---:|---:|
| 2 | none | **−0.23** | **−0.67** |
| 2 | 1 | **−0.20** | **−0.60** |
| 2 | 2+ | **−0.18** | **−0.53** |
| 3+ | none | **+0.39** | +0.04 |
| 3+ | 1 | **+0.50** | **+0.14** |
| 3+ | 2+ | **+0.71** | **+0.30** |

*(Top trumps = the Benny, Right and Left in that suit.)*

- **Next is worth about 0.4 points more than the opposite colour** for every hand shape. Finding 2 holds strongly.
- **But with only 2 trumps, even next loses** (about −0.2). Passing is better, because your partner and the dealer's right still get a turn.
- **With 3 trumps, make next** even without a top trump (+0.39). The opposite colour needs a top trump to pay.

### The off-suit Ace tips the 2-trump hands

| 2 trumps in next, top trumps | With an off-suit Ace | Without |
|---|---:|---:|
| none | −0.11 | **−0.36** |
| 1 | −0.09 | **−0.32** |
| 2+ | +0.04 | **−0.31** |

- **2 trumps in next plus an off-suit Ace is about break-even.** Naming is fine.
- **2 trumps in next with no off-suit Ace: pass** (about −0.3).
- In the opposite colour, 2 trumps loses even with an Ace (−0.40 to −0.57).

The dealer's right (speaking third) shows the same pattern, from fewer hands: 2 trumps loses (−0.2 to −0.5), and 3 trumps in next pays well (+0.79 to +0.88).

### The rule
**Non-dealing team in round two: make next with 3 trumps, or with 2 trumps and an off-suit Ace. Don't name the opposite colour with only 2 trumps.**

### Teaching the bots
The bots were naming next with only 2 trumps about 80% of the time. That's a common hand: a left-of-dealer player holds 2 trumps in next in round two in about 1 deal in 8. With the new rule, the bots won **50.5%** (±0.2%) over **200,000 games**. It's a small gain but a real one, unlike the rare-hand rules of Finding 7. It's now on by default for the strongest bots.

### Caveats
- At the pub, "make next" with 2 trumps may be the common habit. The test assumes the passing player's partner and the dealer's right call sensibly after them.
- Full tables: `npm run exp:next`, written to the `results/` folder.

---

## Finding 11: The dealer's discard (shape, the off-suit Ace, and voids)

*Experiment run 20 Nov 2026. 120,000 deals; about 50,000 dealer pickups, each played out once for every sensible discard (every off-suit card, and the lowest trump). Monte Carlo card play for all four players, league-calibrated bidding. A turned-up Benny (blind call) is left out.*

**Question:** apart from trumps, is it better to keep **one suit outside**, or **more suits that might include an Ace**?

### 1. Keep the off-suit Ace, even if it means an extra suit
Off-suit discards from the same hand, compared by the shape they leave. Trumps are counted after the pickup, so they're the same either way. Positive = the first shape is better. Bold = outside noise.

| Trumps | Shape left | vs | Dealer with partner | Dealer alone |
|---|---|---|---:|---:|
| 3 | 1 suit, no Ace | 2 suits, **with an Ace** | **−0.21** | – |
| 2 | 1 suit, no Ace | 2 suits, **with an Ace** | **−0.27** | – |
| 3 | 1 suit, no Ace | 2 suits, no Ace | **+0.21** | **+0.48** |
| 3 | 1 suit, **with an Ace** | 2 suits, with an Ace | **+0.20** | **+1.33** |
| 3 | 1 suit, **with an Ace** | 2 suits, no Ace | **+0.54** | **+1.73** |
| 4 | 1 suit, no Ace | 1 suit, **with an Ace** | **−0.33** | **−1.52** |

- **The Ace comes first.** Keeping an off-suit Ace is worth about 0.2–0.35 points, more than the 0.2 gained from having one fewer suit.
- **With the Ace settled, fewer suits are better,** by about 0.2 points with a partner and far more when alone (+0.5 to +1.3).
- **The best shape is trumps plus one outside suit holding the Ace.** That's the league's dealer-loner rule (Finding 4), and the alone column shows why: +1.33 to +1.73 over two outside suits.

### 2. Never throw a lone off-suit Ace to make a void
Discarding a lone Ace instead of a low card from another suit: **−0.44** with a partner (−1.75 alone), even when the low card would also make a void. Against a low card from a longer suit it's **−0.18**.

### 3. Make a void with any other lone card, even a King
Discarding a lone off-suit card (making a void) against the lowest card of a longer suit:

| Lone card | vs 10 or 9 from a 2-card suit | vs Queen or Jack from a 2-card suit | vs King from a 2-card suit |
|---|---:|---:|---:|
| 10 or 9 | **+0.23** | **+0.27** | **+0.39** |
| Queen or Jack | **+0.22** | **+0.24** | **+0.38** |
| **King** | **+0.13** | **+0.15** | **+0.25** |

Making a void won in **every** case (+0.6 to +1.3 when alone). A lone King is worth less than a void, because the King rarely wins once the Ace is out, while a void lets you trump in.

### 4. Don't throw a trump
Throwing the lowest trump instead of an off-suit card costs **0.4–0.7 points** with 2–4 trumps (up to 2.3 when alone).
- **5 trumps and an off-suit Ace (keep the fifth trump or the Ace?):** a toss-up with a partner (−0.04). Alone, throwing the Ace is slightly better (+0.13), so keep the fifth trump.
- **5 trumps and a non-Ace:** throw the off-suit card and keep all trumps (+0.39 with a partner, +1.76 alone).

### The rule
**Never throw a trump or an off-suit Ace. Otherwise, make a void if you can (throw any lone card, even a King). If not, throw your lowest card.** The resulting priority: trumps, then the off-suit Ace, then as few outside suits as possible.

### Teaching the bots
The bots made a void only with a lone 9, 10 or Jack, and kept a lone King or Queen. With the new rule they won **50.8%** (±0.2%) over **200,000 games**, the biggest gain from a single rule so far, because the dealer discards in about half of all hands. It's now on by default for the strongest bots.

### Caveats
- These compare one discard at a time, with strong (Monte Carlo) play for the rest of the hand.
- The Benny turned up (a blind call) was left out.
- Full tables: `npm run exp:discard`, written to the `results/` folder.

---

## Finding 12: Findings 1–3 rechecked with strong card play

*Experiment run 20 Nov 2026. 96,000 deals; about 250,000 decisions. Findings 1–3 were first measured with the rule bots' simpler card play. Here each decision was played out every way from the same position with Monte Carlo card play for all four players (league-calibrated bidding). Numbers are the gain over passing, in net points per hand; bold in the tables below = outside noise.*

**Verdict: all three findings hold.** The stronger card play changed the sizes a little but not the advice, apart from three small refinements (marked ✱).

### Round one (Finding 1)

| Seat | Hand | Pick up / order up | Alone | Advice |
|---|---|---:|---:|---|
| **Dealer** (trumps incl. the upcard) | 2 trumps | −0.01 to −0.06 | −1.0 | Pass |
| | 3 trumps | **+0.55 to +0.67** | −0.21 to +0.64 | Pick up |
| | 3 trumps, 2+ top trumps | +0.55 | **+0.64** | Toss-up: either |
| | 4+ trumps with a top trump | +1.04 to +1.36 | **+1.55 to +1.83** | Go alone |
| | 4+ trumps, no top trump | **+1.39** | +1.11 | Pick up |
| **Dealer's partner** (Up and Down) | 2–3 trumps | | −0.15 to −1.53 | Pass |
| | 4+ trumps | | **+0.91 to +0.97** | Up and Down |
| **Left of dealer** | 3 trumps | −0.53 to −0.68 | −0.63 to −1.61 | Pass |
| | 4+ trumps, 2+ top trumps | −0.09 | **+0.47** | Go alone |
| **Right of dealer** | 3 trumps | −0.33 to −0.81 | −0.86 to −1.80 | Pass |
| | 4+ trumps, 1 top trump | −0.11 | −0.46 | Pass |
| | ✱ 4+ trumps, 2+ top trumps | +0.24 | **+0.43** | Go alone |

✱ Finding 1 said the right of dealer should almost never order up, even with 4 trumps. With strong play, 4+ trumps including two top trumps is worth going alone from the right, which fits Finding 7.

### Round two, the dealing team (Finding 2)
The non-dealing team was rechecked in Finding 10.

| Who | Hand | Next | Opposite colour |
|---|---|---:|---:|
| Dealer's partner | 2 trumps | **−0.36 to −0.81** | **−0.13 to −0.23** |
| | 3 trumps, no top trump | **−0.31** | **+0.29** |
| | 3 trumps with a top trump | **+0.12 to +0.32** | **+0.44 to +0.48** |
| | 4+ trumps | **+0.70 to +0.79** | **+1.09 to +1.25** |
| Dealer (last to speak) | 2 trumps | −0.23 | −0.27 to −0.88 |
| | 3 trumps, 1 top trump | – | **+0.32** |

- **Confirmed: the dealing team should prefer the opposite colour.** That's "against colour" for the dealing team. Next is worse in every row.
- ✱ **The dealing team needs 3 trumps too.** With 2 trumps, pass in either colour. With 3 in next and no top trump, pass.
> **Narrowed 27 Dec 2026.** 2 trumps including the Right Bower can be worth naming: see Finding 25.

- **The dealer, last to speak in round two, should pass with 2 trumps** and let the hand be thrown in. A throw-in scores nothing; naming on 2 trumps loses about 0.25–0.9.

The bots were also tested with this round-two rule for the dealing team: 49.8% (±0.2%) over 200,000 games, no gain. They already call close to it, so it's left off.

### After the call (Finding 3)

| Situation | Hand | Drop vs pass | Advice |
|---|---|---:|---|
| Defend alone against two makers | 2 trumps | −0.35 to −0.48 | Pass |
| | 3 trumps, no top trump | −0.25 | Pass |
| | **3 trumps with a top trump** | **+0.11 to +0.95** | Defend alone |
| | 4+ trumps | **+1.05 to +1.85** | Defend alone |
| Defend alone against a loner | 2 trumps | −0.29 to −1.00 | Pass |
| | ✱ **3 trumps with a top trump** | **+0.32** | Defend alone |
| | 3 trumps, no top trump | −0.49 | Pass |
| Take over partner's loner | 2–3 trumps | **−1.2 to −2.8** | Never |
| Dealer takes over Up and Down | 2–3 trumps | **−0.4 to −2.4** | Never |
| Take over partner's lone defence | 2 trumps | −2.55 | Never |
| Answer a lone defender | 2 trumps | **−2.4 to −2.8** | Never |

> **Corrected 27 Dec 2026.** The "3 trumps with a top trump" rows mixed strong and weak hands. Finding 23 splits them, and replaces this advice.

✱ Finding 3 said to defend alone against a loner only with 3 trumps including **the Benny**. With strong play, any top trump (Benny, Right or Left) is enough. These hands are rare (about 1 in 200 deals), so the bots weren't changed.

### Finding 4 and the others
- Finding 4 (the dealer's loner shape) was rechecked with Monte Carlo play in Finding 5, and the discard results (Finding 11) support it from another angle.
- The round-one seat effects were rechecked in Finding 9, and the non-dealing team's round two in Finding 10.

Full tables: `npm run exp:recheck`, written to the `results/` folder.

---

## Finding 13: Card play in loner hands

*Experiment run 20 Nov 2026. 360,000 deals; about 33,000 loner hands and 13,000 lone-defence hands. Whenever a decision came up, the hand was played out from that exact card each way (all players Monte Carlo). Numbers are average net points per hand for the deciding player's team.*

> **Corrected 20 Nov 2026.** The first version averaged "Off-suit Ace" over hands without one, which exaggerated its gaps. These tables are from a fresh run (360,000 deals) split by whether the player holds an off-suit Ace. The advice stands; some gaps are smaller.

### 1. The loner: always draw trump while any are out
| Loner holds (and an off-suit Ace) | Highest trump (draw) | Low trump | Low off-suit | Off-suit Ace |
|---|---:|---:|---:|---:|
| First lead, 3+ trumps, **with** the top trump | **+2.48** | +1.31 | +1.60 | +1.85 |
| First lead, 3+ trumps, **without** the top trump | **+1.91** | +1.11 | +1.17 | +1.41 |
| Later lead, 2 trumps, with the top trump | **+2.81** | +2.35 | +1.98 | +2.24 |
| Later lead, 1 trump, with the top trump | **+2.53** | | +1.85 | +2.21 |

- **Draw with your highest trump on every lead until the defenders' trumps are gone**, even when you don't hold the top trump. It was best in all 17 situations tested, usually by 0.3–0.7 points.
- **Cash the off-suit Ace after the trumps are drawn.** Leading it early costs about 0.3–0.6 points. With your partner out, a defender who is void in that suit just trumps it.
- Gone fishing (a low trump) doesn't suit a loner: you have no partner to win the trick for you.

### 2. Defending against a loner: lead off-suit, never trump
| Defender's first lead | Off-suit Ace | Low off-suit | High off-suit (not an Ace) | Low trump | High trump |
|---|---:|---:|---:|---:|---:|
| 1 trump, holding an off-suit Ace | −2.06 | −2.11 | **−2.05** | −2.43 | −2.43 |
| 1 trump, no off-suit Ace | | **−2.32** | −2.34 | −2.74 | −2.74 |
| 2 trumps, no off-suit Ace | | **−1.94** | −1.95 | −2.46 | −2.62 |
| 3+ trumps, no off-suit Ace | | **−1.08** | −1.08 | −1.77 | −2.12 |

- **Never lead trump against a loner.** It costs about 0.3–1.0 points, because it helps the loner draw.
- **Which off-suit card hardly matters** (within about 0.05). Lead the Ace if you have one.

### 3. Defending against a loner: trump in, and let it go only when it's safe
- **Trump in when you can't follow and the loner is winning**, every time. Last to play on the first trick, it's worth **+1.5** (−0.74 against −2.27), because it stops the march.
- **Partner winning:** the same rule as Finding 8. Let it go if partner's card is safe (+0.14 to +0.27); take it if the loner, still to play, could beat it (+0.22).

### 4. Against a lone defender, the makers should NOT draw trump
| Makers' first lead | Off-suit Ace | Low off-suit | Low trump | Highest trump (draw) |
|---|---:|---:|---:|---:|
| 3+ trumps with the top trump, an off-suit Ace | **−0.20** | **−0.20** | −0.77 | −0.45 |
| 3+ trumps with the top trump, no off-suit Ace | | **−0.36** | −1.29 | −1.00 |
| 3+ trumps without the top trump, an off-suit Ace | −1.22 | −1.28 | **−1.20** | −1.86 |
| 3+ trumps without the top trump, no off-suit Ace | | **−1.51** | −1.56 | −2.22 |
| 2 trumps without the top trump, an off-suit Ace | **−2.12** | −2.32 | −2.68 | −3.13 |
| 2 trumps with the top trump, an off-suit Ace | −1.02 | **−0.71** | −2.18 | −2.03 |

- **This is the opposite of normal play.** A lone defender usually holds 3+ good trumps, so drawing just feeds them tricks. **Lead off-suit (the Ace or a low card, about equally good)** and make the lone defender use their trumps on your side suits, where your partner can over-trump.
- **Drawing with your highest trump was the worst or second-worst first lead every time,** about **0.3–1.0 points** behind leading off-suit.
- **One exception, later in the hand:** if you're down to **one trump and it's the top trump**, cash it (−0.24 against −1.01 for a low off-suit card).

### 5. The lone defender's own leads
- **With an off-suit Ace, lead it** (2 trumps: +2.38, against +1.36 for a low trump).
- **Otherwise lead a low off-suit card;** a low trump is the worst lead.
- The lone defender is never on the dealer's left (that player has always had their turn before the call, so can't defend alone), so they never lead the first trick.

### Teaching the bots
The bots already defended against loners correctly (off-suit leads, trumping in, let it go only when safe). Two changes were made to their leads:

| Rule added | Win rate vs bots without it |
|---|---:|
| **The loner always draws while trumps are out** | **51.4%** (±0.2) ✅ |
| **Against a lone defender, makers lead an off-suit Ace, else low off-suit** | **50.4%** (±0.2) ✅ |
| **Both** | **51.7%** (±0.2) ✅ |

Over 200,000 games each, this is **the biggest gain from any rule so far**. Loner hands are only about 1 in 10, but each one swings up to 4 points. Both rules are now on by default for the strongest bots.

Full tables: `npm run exp:loner-play`, written to the `results/` folder.

---

## Finding 14: Leads after the first trick, and throwing off against a loner

*Experiments run 20 Nov 2026. Later leads: 96,000 four-handed hands, about 190,000 lead decisions. Throwing off: about 72,000 decisions in loner hands from the Finding 13 run. Every option was played out from the same position (all players Monte Carlo). Numbers are average net points per hand for the deciding player's team.*

### 1. Leads after the first trick (four-handed)
Whoever wins a trick leads the next. Options: an **off-suit winner** (an Ace, or a King once the Ace has gone), a low off-suit card, the highest or lowest trump, or leading back a suit your partner led earlier.

| Leader | Holds | Off-suit winner | Low off-suit | Highest trump | Partner's suit |
|---|---|---:|---:|---:|---:|
| Makers | the **top trump** (1 trump) | +0.97 | +0.88 | **+1.03** | +0.85 |
| Makers | the **top trump** (2+ trumps) | +1.18 | +1.16 | **+1.25** | +1.13 |
| Makers | 1 trump, not the top one | **+0.87** | +0.79 | +0.70 | +0.80 |
| Makers | 2+ trumps, not the top one | +0.83 | +0.80 | +0.81 | +0.83 |
| Makers | no trumps | **+0.82** | +0.63 | | +0.66 |
| Defenders | the top trump, 2+ trumps | **+1.40** | +1.33 | +0.95 | +1.22 |
| Defenders | 1–2 trumps, not the top one | **+0.06 to +0.47** | −0.02 to +0.46 | −0.22 to +0.20 | −0.01 to +0.46 |
| Defenders | no trumps | **−0.21** | −0.33 | | −0.27 |

- **Makers holding the top trump: keep drawing with it** (about +0.06 to +0.07 over the next best).
- **Makers without the top trump: cash an off-suit winner if you have one.** Don't lead a trump that can be beaten.
- **Defenders: cash an off-suit winner if you have one; otherwise lead low off-suit.** Don't lead trump, even when you hold the top trump: with 2+ trumps, cashing a winner is +1.40 against +0.95 for drawing. As a defender, your trumps are worth more for trumping in.
- **Leading back your partner's suit was never better than the plain choices.** It's fine, but not a special play.

### 2. Throwing off against a loner: it hardly matters
> **Narrowed 27 Dec 2026.** This didn't look at Aces separately. Keep an outside Ace and throw a lower card: see Finding 24.

When a defender can't follow suit against a loner, the options tried were: the lowest card, making a void (a lone card), a card from a longer suit (keeping something in every suit), and a card from, or away from, the suit their partner led.

- **In almost every situation, all the options were within about 0.03 points of each other.** Which card you throw off barely matters, so **throw your lowest card**.
- **One small exception, late in the hand (tricks 3–4):** if your partner led a suit earlier, **throw from your partner's suit and keep your own** (−2.56 against −2.66). Your partner is guarding that suit, so you guard the others. It applies in about 3 throw-offs in 10, worth about 0.1 points each.

### Teaching the bots
The bots already lead this way (draw with the top trump; otherwise an off-suit winner, then a low off-suit card; defenders don't lead trump) and throw their lowest card. No change was needed.

Full tables: `npm run exp:card-play-leads` and `npm run exp:loner-play`, written to the `results/` folder.

---

## Finding 15: Worked example: should the dealer make on Queen, 10, 9?

*Experiment run 22 Nov 2026, a league question. 48,000 samples: about 43,000 round-one decisions and 45,000 round-two decisions. The dealer's hand is fixed to the shape being tested; everything else is dealt at random each time. Monte Carlo card play for all four players, league-calibrated bidding. Bold in the tables = outside noise.*

**The hand:** Queen, 10 and 9 of trumps (no Benny, Right, Left, Ace or King) plus two outside cards, in four shapes. In round one, one of the three is the upcard, so the dealer's count **includes the card picked up**.

### Round one: always pick up (with your partner)
Everyone has passed to the dealer. Gain over passing, in net points per hand:

| Shape | Pick up | Go alone | If you pick up: made 3–4 | Marched | Euchred |
|---|---:|---:|---:|---:|---:|
| **One outside suit, with its Ace** | **+0.82** | +0.11 | 60% | 12% | 29% |
| One outside suit, no Ace | **+0.63** | −0.62 | 52% | 7% | 41% |
| Two outside suits, one card an Ace | **+0.58** | −0.26 | 55% | 8% | 37% |
| Two outside suits, no Ace | **+0.30** | −0.90 | 45% | 4% | 51% |

- **Pick it up, whatever the shape.** Even the weakest shape (two suits, no Ace), which is euchred half the time, does better than passing.
- **Why?** Passing is worse. If the dealer passes, the opponents name trump in round two about **4 times in 5** and make it most of the time. The dealer's three trumps are then mostly wasted: their suit was turned down, so it can't be trump.
- **Never go alone** on this hand. Picking up with your partner beats it by 0.7–1.3 points.
- **The shape matters as Finding 11 predicts:** one outside suit with its Ace is best, two outside suits with no Ace is worst. The Ace is worth about 0.2–0.3 points; one fewer outside suit, about 0.05–0.25.

### Round two: it's come back to you as the dealer, last to speak
The dealer holds Q-10-9 of a suit that wasn't turned down. Passing means the hand is thrown in (0 points).

| Shape | Name it: next | Name it: opposite colour |
|---|---:|---:|
| **One outside suit, with its Ace** | **+0.61** | **+0.15** |
| One outside suit, no Ace | +0.06 | **−0.69** |
| Two outside suits, one card an Ace | **+0.23** | **−0.34** |
| Two outside suits, no Ace | **−0.42** | **−1.04** |

- **Next: name it if you have an off-suit Ace.** With one outside suit and no Ace it's break-even; with two suits and no Ace, pass and let it be thrown in.
- **Opposite colour: only with one outside suit and its Ace** (+0.15). Otherwise pass.
- **Next does better than the opposite colour here.** By the time it comes round to the dealer, both opponents have passed in round two. The non-dealing team makes next readily, so their passes suggest they're weak in that colour; they'd need a stronger hand to name the opposite colour, so their passes say less about it (untested reasoning). The dealer's partner in Finding 12 has seen only one opponent pass in round two, and the "avoid next" hint is about the dealer's hand, which the dealer can see.
- Never go alone.

### The short version
- **Round one, dealer with Q-10-9 (counting the upcard): pick up.** Best with one outside suit and its Ace, still right with two suits and no Ace.
- **Round two, last to speak: name next with an off-suit Ace; name the opposite colour only with one outside suit and its Ace; otherwise let it be thrown in.**

Full tables: `npm run exp:dealer-q109`, written to the `results/` folder.

---

## Finding 16: Worked example: should the dealer pick up with two trumps, one the Right Bower?

*Experiment run 22 Nov 2026, a league question. 48,000 samples, about 45,000 round-one decisions. Same method as Finding 15. Round one only: everyone has passed to the dealer.*

**The hand after picking up:** the Right Bower plus one other trump (9, 10, Queen, King or Ace), and three outside cards in four shapes. One of the two trumps is the upcard. Gain over passing, in net points per hand (all outside noise):

| Shape (three outside cards) | **Right Bower turned up** | **Dealer holds the Right**, other trump turned up | If you pick up: euchred |
|---|---:|---:|---:|
| One suit, with its Ace | **+0.55** | **+0.36** | 33% |
| One suit, no Ace | **+0.45** | **+0.42** | 38–41% |
| Two suits, one card an Ace | **+0.43** | **+0.28** | 35% |
| Two suits, no Ace | **+0.31** | **+0.08** | 45–46% |

- **Pick it up in every shape.** With the Right Bower and one more trump, picking up beats passing, though it's euchred about a third of the time.
- **It's stronger when the Right Bower is the card turned up** (by about 0.1–0.2). Everyone has seen it go to the dealer, and the opponents have passed in round one knowing that.
- **The weakest case is close:** the dealer holds the Right, a low trump is turned up, and there are two outside suits with no Ace. That's only +0.08.
- **The second trump hardly matters:** an Ace or King scored within about 0.05 of a 9, 10 or Queen.
- **Never go alone:** it loses 0.5–1.2 points against passing.
- **Why picking up pays:** as in Finding 15, passing is worse. After a pass the opponents name trump in round two more than half the time, and your Right Bower is no longer a top trump in their suit.

**How this fits Finding 12.** Finding 12 found the dealer with 2 trumps including a top trump roughly break-even (−0.05). That average included hands where the top trump is only the Left Bower, and hands with **three** outside suits, the worst shape after picking up. This test covers one or two outside suits. So the rule is: **with the Right Bower and one more trump, pick up if your outside cards are in at most two suits.** With three outside suits, expect it to be roughly break-even or worse (untested).

Full tables: `npm run exp:dealer-right2`, written to the `results/` folder.

---

## Finding 17: Worked example: dealer with 3 trumps and two outside cards: two Aces, or one suit Ace high?

*Experiment run 25 Nov 2026, a league question. 60,000 samples, about 57,500 round-one decisions. Same method as Findings 15 and 16. Round one only: everyone has passed to the dealer.*

**The hand after picking up:** 3 trumps (drawn at random from the Right, Left, Ace, King, Queen, 10 and 9 of trumps, never the Benny; one of them is the upcard) and two outside cards in three shapes. Average net points per hand for the dealer's team:

| Outside cards | Pick up | Alone | If you pick up: made 3–4 | Marched | Euchred | Alone: marched |
|---|---:|---:|---:|---:|---:|---:|
| **Two Aces, different suits** | **+0.88** | **+0.96** | 67% | 22% | 11% | 16% |
| One suit, Ace high (the Ace + another card of that suit) | +0.69 | +0.36 | 65% | 18% | 16% | 12% |
| For reference: an Ace + a non-Ace of another suit | +0.51 | −0.11 | 68% | 12% | 20% | 3% |

Picking up beats passing in every shape (+0.88 to +1.05).

**Two Aces minus one suit Ace high** (independent samples, ± is 2 standard errors):

| Trumps | Picking up | Going alone | Best choice, two Aces | Best choice, one suit Ace high |
|---|---:|---:|---|---|
| All 3-trump hands | **+0.19** (±0.02) | **+0.60** (±0.04) | | |
| No top trump | **+0.25** (±0.05) | **+0.58** (±0.06) | Pick up (+0.64; alone +0.36) | Pick up (+0.39; alone −0.23) |
| With a top trump (Right or Left) | **+0.17** (±0.03) | **+0.61** (±0.05) | **Alone (+1.19; pick up +0.98)** | Pick up (+0.81; alone +0.59) |

- **Two Aces are better than one suit Ace high**, by about 0.2 points when you pick up and about 0.6 when you go alone.
- **Why it's better:** the second Ace is a second likely trick. With two Aces the dealer is euchred 11% of the time against 16%, and marches 22% against 18%.
- **Likely why (untested) the void doesn't make up for it:** one suit Ace high leaves you void in two suits, so you can trump in more often. But the second card of that suit (King or lower) rarely wins a trick, while the second Ace usually does. A trick in hand beats a chance to trump in. This fits Finding 11: keep a lone off-suit Ace rather than throw it for a void.
- **Going alone:** with 3 trumps **including a top trump and two outside Aces, go alone** (+0.21 over picking up). With no top trump, pick up. One suit Ace high should pick up, not go alone, in both cases.
- **How this fits Finding 11.** Finding 11 said the best shape is trumps plus one outside suit holding its Ace, compared with shapes that have **one** Ace. A second Ace is worth more than one fewer outside suit.

Full tables: `npm run exp:dealer-two-aces`, written to the `results/` folder.

---

## Finding 18: The maker's partner going alone

*Experiment run 26 Nov 2026, after the league confirmed that the maker's partner may drop the maker and go alone even when nobody else is alone (see the note on Finding 3). 2.7 million random deals bid by league-calibrated bots, giving about 73,000 decisions where the maker's partner still had a turn, nobody was alone, and they held 3+ trumps. Each was played out both ways from that point (pass, or go alone with the maker sitting out), with Monte Carlo card play.*

**Gain from going alone instead of passing**, in net points per hand (± is 2 standard errors):

| Your hand (trumps in the suit your partner called) | No off-suit Ace | With an off-suit Ace |
|---|---:|---:|
| 3 trumps, no top trump | **−1.75** | **−0.64** |
| 3 trumps, 1 top trump | **−1.10** | **−0.14** |
| 3 trumps, 2+ top trumps | **−0.56** | **+0.27** (±0.04) |
| 4 trumps, no top trump | **−0.39** | +0.16 (±0.29, few hands) |
| 4 trumps, 1 top trump | **−0.10** | **+1.10** (±0.11) |
| 4 trumps, 2+ top trumps | +0.04 (break-even) | **+1.67** (±0.08) |
| 5 trumps | **+1.51 to +1.85** | (no off-suit card) |

- **Go alone with:** 5 trumps; 4 trumps including a top trump **and** an off-suit Ace; or 3 trumps including two top trumps **and** an off-suit Ace. Otherwise pass.
- **The off-suit Ace decides it**, as in the dealer's loner (Finding 4). With 4 trumps and two top trumps, going alone marched 85% of the time with an Ace, 24% without.
- **Why passing is usually better:** your partner called on a decent hand, so with you both playing the team already marches often (29–88% in the rows above) and is almost never euchred (0–6%). Going alone only gains on a march, and you lose your partner's trumps.
- **Benny, Right and Left together:** break-even overall (−0.02 ±0.10, 574 hands). Mostly these are 3-trump hands; with an off-suit Ace they fall in the +0.27 row.
- **By situation:** almost every case is round two (your partner named a suit and you are on the dealer's right, or you are the dealer). Round one (your partner on the dealer's left orders up, you on the right) was rare (930 hands), and going alone lost there on average (−1.29). Likely why (untested): ordering up hands the dealer, an opponent, an extra trump, so the defence is stronger than in round two.
- **How often:** the hands that gain come up about **1 hand in 400**.

**Bots:** taught as `partnerAloneRule` (on in the default settings). Too rare to measure over whole games.

Full tables: `npm run exp:partner-alone`, written to the `results/` folder.

---

## Finding 19: The Benny turned up: going alone after the blind call

*Experiment run 27 Nov 2026, after the league confirmed that the dealer decides whether to go alone after picking up their cards, not when naming trumps blind. 240,000 random deals with the Benny as the upcard (each a shuffled deal with the Benny swapped into the upcard's place). The dealer named a suit at random, picked up, and discarded as the bots do; each hand was then played out both ways from that point, with partner and alone, with Monte Carlo card play for all four players.*

**Which suit to name doesn't matter.** Spades, hearts, diamonds and clubs each scored +0.60 to +0.62 with partner, and the gain from going alone was −0.39 to −0.41 for all four (60,000 hands each, ±0.01). Players who always name the same suit lose nothing.

**Gain from going alone instead of keeping your partner**, in net points per hand (± is 2 standard errors). Trumps include the Benny; "Bowers" are the Right and Left:

| Dealer's hand after the discard | Hands | Points with partner | Euchred with partner | Points alone | March alone | Euchred alone | **Gain from going alone** |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 trump, no Ace | 11,306 | −0.73 | 59% | −1.94 | 0% | 98% | **−1.21** (±0.03) |
| 1 trump, an Ace | 23,759 | −0.31 | 46% | −1.50 | 1% | 84% | **−1.19** (±0.02) |
| 2 trumps, no Bower, no Ace | 28,216 | +0.00 | 35% | −1.40 | 1% | 80% | **−1.40** (±0.02) |
| 2 trumps, no Bower, an Ace | 38,831 | +0.43 | 24% | −0.12 | 6% | 43% | **−0.55** (±0.02) |
| 2 trumps, 1 Bower, no Ace | 11,367 | +0.29 | 26% | −1.20 | 1% | 74% | **−1.49** (±0.03) |
| 2 trumps, 1 Bower, an Ace | 15,850 | +0.80 | 14% | +0.40 | 13% | 33% | **−0.41** (±0.03) |
| 3 trumps, no Bower, no Ace | 20,516 | +0.64 | 17% | +0.12 | 3% | 33% | **−0.52** (±0.02) |
| 3 trumps, no Bower, an Ace | 17,838 | +1.02 | 8% | +1.18 | 20% | 14% | **+0.16** (±0.02) |
| 3 trumps, 1 Bower, no Ace | 20,544 | +1.03 | 6% | +0.97 | 10% | 12% | **−0.06** (±0.02) |
| 3 trumps, 1 Bower, an Ace | 17,662 | +1.41 | 2% | +2.13 | 43% | 5% | **+0.72** (±0.02) |
| 3 trumps, 2 Bowers, no Ace | 2,026 | +1.28 | 0% | +1.49 | 16% | 0% | **+0.21** (±0.05) |
| 3 trumps, 2 Bowers, an Ace | 1,769 | +1.63 | 0% | +2.63 | 54% | 0% | **+1.00** (±0.06) |
| 4 trumps, no Bower, no Ace | 5,053 | +1.21 | 3% | +1.34 | 17% | 5% | **+0.14** (±0.03) |
| 4 trumps, no Bower, an Ace | 2,559 | +1.51 | 1% | +2.49 | 52% | 2% | **+0.97** (±0.05) |
| 4 trumps, 1 Bower, no Ace | 10,307 | +1.42 | 1% | +1.81 | 28% | 1% | **+0.39** (±0.03) |
| 4 trumps, 1 Bower, an Ace | 5,068 | +1.76 | 0% | +3.29 | 77% | 1% | **+1.53** (±0.03) |
| 4 trumps, 2 Bowers, no Ace | 2,583 | +1.55 | 0% | +2.03 | 34% | 0% | **+0.48** (±0.05) |
| 4 trumps, 2 Bowers, an Ace | 1,325 | +1.94 | 0% | +3.82 | 94% | 0% | **+1.88** (±0.04) |
| 5 trumps | 3,421 | +1.89 | 0% | +3.66 | 89% | 0% | **+1.77** (±0.02) |

- **Go alone with:** 4 or 5 trumps; 3 trumps with an off-suit Ace; or the Benny with both Bowers. Otherwise keep your partner.
- **The off-suit Ace decides the 3-trump hands**, as in the dealer's loner (Finding 4): with one Bower, −0.06 without an Ace and +0.72 with one.
- **4 trumps go alone even without an Ace**, though only just when neither Bower is among them (+0.14).
- **The blind call itself is good for the dealer's team:** +0.61 a hand with partner, euchred 20% of the time. Mostly 2- or 3-trump hands, and the Benny is always one of them.
- **How often:** the hands that should go alone are about 29% of turned-up-Benny hands, roughly 1 hand in 90 overall.

**Bots:** the Medium bot (rule bot) now goes alone after a blind call by this rule, and the app's practice coach gives it as the hint.

Full tables: `npm run exp:benny-alone`, written to the `results/` folder.


## Finding 20: Alex's quiz review: Up and Down with 3 trumps, and going alone in round two

*Experiment run 2 Dec 2026. Alex, an experienced league player, went through the 20 "Would you call?" quiz hands where the guide's rule of thumb and the simulator disagreed, and said which he'd play. His verdicts pointed at three rules worth testing again. 240,000 ordinary deals, bid by league-calibrated bots; at each decision that fitted a test, the hand was played out both ways from the same position, with the League bot's card play (Monte Carlo, imagined deals that fit the calls) for all four players. Net points per hand for the player's team; ± is 2 standard errors.*

**1. Up and Down with 3 trumps (the dealer's partner, round one).** The guide said 4+ trumps only. Alex would call it with 3 including both Bowers and an off-suit Ace.

| Hand | Hands | Pass | Up and Down | **Gain from Up and Down** |
|---|---:|---:|---:|---:|
| 3 trumps, both Bowers, off-suit Ace | 1,018 | +0.79 | +1.21 | **+0.42** (±0.13) |
| 3 trumps, one Bower, off-suit Ace | 4,603 | +0.73 | +1.02 | **+0.29** (±0.06) |
| 3 trumps, no Bower, off-suit Ace | 2,842 | +0.76 | +0.87 | **+0.11** (±0.07) |
| 3 trumps, both Bowers, no off-suit Ace | 2,063 | +0.56 | +0.19 | **−0.37** (±0.09) |
| 3 trumps, one Bower, no off-suit Ace | 9,314 | +0.57 | +0.04 | **−0.53** (±0.04) |
| 3 trumps, no Bower, no off-suit Ace | 5,747 | +0.57 | −0.15 | **−0.72** (±0.05) |
| 4+ trumps (by Bowers and Ace) | 3,337 | +0.48 to +0.74 | +1.33 to +2.79 | **+0.77 to +2.07** |

- **Call Up and Down with 4+ trumps, or with 3 trumps and an off-suit Ace.** Alex was right, and the rule reaches a little further than his hands: the off-suit Ace is what decides it, and the Bowers add to the gain.
- **This refines Findings 1 and 12**, which said to pass with 3 trumps. Those tests didn't split the 3-trump hands by the off-suit Ace, and most 3-trump hands (two in three) have none.

**2. Going alone in round two (any seat, naming a suit).** The guide said 4+ trumps; with 3, keep your partner. Alex would go alone with some strong 3-trump hands.

| Hand | Hands | **Gain from going alone** |
|---|---:|---:|
| 3 trumps, 2+ of the Benny and Bowers, off-suit Ace | 7,154 | **+0.45 to +0.56** |
| 3 trumps, 2+ of the Benny and Bowers, no off-suit Ace | 13,950 | **−0.26 to −0.32** |
| 3 trumps, 1 of them, trump Ace and off-suit Ace | 4,974 | +0.09 (±0.04) |
| 3 trumps, 1 of them, otherwise | 26,657 | **−0.12 to −0.85** |
| 3 trumps, none of them | 7,635 | **−0.57 to −1.32** |
| 4+ trumps, 2+ of them | 6,238 | **+0.58 to +1.53** |
| 4+ trumps, 1 of them, an Ace (trump or off-suit) | 2,778 | **+0.16 to +0.82** |
| 4+ trumps, 1 of them, no Aces | 1,164 | −0.01 (±0.08) |
| 4+ trumps, none of them | 465 | **−0.48** (with the trump Ace; others too rare) |

- **Go alone with 4+ trumps including the Benny or a Bower, or with 3 trumps including two of them plus an off-suit Ace.** Otherwise keep your partner.
- Alex's verdicts: right on the quiz hands without an off-suit Ace (keep your partner), and the hands he split (one top trump, the trump Ace and an off-suit Ace) are a toss-up. The one he'd go alone on with the Benny, the Right Bower and the Ace but no off-suit Ace loses about a quarter of a point.

**3. Two trumps in next (round two, non-dealing team).** The guide says name it with an off-suit Ace. Alex would pass.

| Seat | Off-suit Ace | Hands | **Gain from naming next** |
|---|---|---:|---:|
| Left of dealer | yes | 14,411 | −0.07 to +0.03 |
| Right of dealer | yes | 1,526 | **+0.15 to +0.28** |
| Either | no | 16,818 | **−0.29 to −0.50** |

- **The guide's rule stands.** On the dealer's left, passing and naming are level, so Alex's passes lose nothing; on the right, naming is slightly better.

**Bots:** the Medium bot (rule bot) now calls Up and Down and goes alone in round two by these rules (as the Regular bots, these rules beat the old ones in 50.4% of 200,000 games, ±0.2%), and the app's coach and calling quiz give them as the guide's view.

Full tables: `node experiments/alex-review.ts run 20000 0 20` in batches, then `combine`, written to `results/alex-review.md`.

---

## Finding 21: Defenders leading trump, rechecked with the League bot

**The question (Alex, 9 Dec 2026).** The League bot's defenders sometimes open with a trump, although Finding 8 says not to. Is it optimising the trick rather than the hand, and is the trump lead ever right? A follow-up: a defender with one low trump, when the maker plays straight after them (so the maker must decide with the other defender still to play), might make things awkward for the maker. Is that an exception?

**What the League bot does.** It already plays for the whole hand: for each card it could play it imagines 40 deals that fit the calls, plays each to the end of the hand and counts the hand's points (euchres and marches included). As a defender on the opening lead, holding another suit, it led a trump in **22.8%** of 44,419 such leads. The Regular bot never did (it follows Finding 8). Rechecked with 2,000 imagined deals, 43 of 62 of those trump leads still came out best, so they weren't only chance.

**1. Whole games.** The League bot with the rule (a defender on the opening lead doesn't lead trump while holding another suit) against the League bot without it: **49.8% (±0.7%)** of 20,400 games. No measurable difference, but this test could only have seen about half a point per lead, because the leads differ in only about half a hand per game.

**2. Hand by hand, the bot's own trump leads.** Each time the League bot was about to lead a trump from defence, the position was played out both ways on the real cards (League bots playing, 4 times each way): its trump against its best lead from another suit. Points for the defenders, counting only points that can still win the game. 4,338 hands:

| The defender led… | Hands | Trump lead minus the other lead |
|---|---:|---:|
| **All** | 4,338 | **−0.07 (±0.03)** |
| the Benny or the Right Bower | 1,968 | **−0.15 (±0.05)** |
| a lower trump | 2,306 | 0.00 (±0.04) |

**3. Hand by hand, one low trump (Alex's follow-up).** Every defender's opening lead holding exactly one trump below the Left Bower and another suit, whatever the bot would have led: that trump against the best other lead. 8,111 hands:

| Where the maker sits | Hands | Lone low trump minus the other lead |
|---|---:|---:|
| **Plays next**: the dealer's partner, with the other defender still to play | 1,446 | **−0.09 (±0.04)** |
| Plays last: the dealer | 6,665 | **−0.11 (±0.02)** |
| All | 8,111 | **−0.10 (±0.02)** |

(With the maker on the leader's left, the maker is the dealer's partner; under the house rules they can only order up alone, so these are round-two calls.)

**Conclusions**
- **Finding 8 stands: as a defender, don't open with a trump.** Leading the top trump (the Benny or the Right Bower) throws away the card that would win a trick later, about 0.15 a hand.
- **No exception for one low trump when the maker plays next.** It costs about 0.1 either way. A maker who named trump usually holds several, and a trump lead does their drawing for them; your low trump is worth more for trumping in later.
- In test 2 a lower trump looked neutral only because the bot chose it where its own deals already rated it about even. Across all hands like it (test 3), it costs about 0.1.
- **Whole-game tests can miss small, real effects** in hands that come up about once a game; test hand by hand.

**Bots:** the League bot now has the rule (a defender on the opening lead doesn't lead trump while holding another suit; its imagined deals choose among the other cards). Not in loner hands, which have their own leads (Finding 13). The Regular bot already played this way.

Scripts: `engine/experiments/defender-leads.ts`, `defender-no-trump-lead.ts` and `defender-lead-hands.ts` (mode `oneLowTrump` for test 3).

---

## Finding 22: Playing it safe: calling cautiously for fear of being euchred

**The question (Alex, 21 Dec 2026).** New players call cautiously because they're worried about being euchred. Alex did the same when starting out. Does it cost them, by letting the other side call more?

**The test.** A "cautious" team of Regular bots, whose every calling threshold (ordering up, the dealer picking up, Up and Down, naming in round two) was raised, played the normal Regular bots over 20,000 games to 10, swapping sides every game. Thresholds are in strength points, where a trump is worth 1 (a 9) to 3.4 (the Benny); +2 is about a trump's worth more.

| Caution | Cautious team's games won | Hands each side made trump (cautious / normal) | Euchred when calling (cautious / normal) | Points per hand (cautious / normal) |
|---|---|---|---|---|
| +1 | **49.4%** (±0.7) | 43.1% / 56.7% | 16.2% / 20.0% | 0.779 / 0.789 |
| +2 | **46.4%** (±0.7) | 34.9% / 64.3% | 13.7% / 20.7% | 0.762 / 0.812 |
| +3 | **43.6%** (±0.7) | 26.7% / 71.4% | 12.2% / 21.8% | 0.740 / 0.834 |

**Conclusions**
- **Caution costs games, and more caution costs more.** The cautious team is euchred less often when it calls, but it calls far fewer hands, and the other side calls the hands it passes.
- **Being euchred about 1 call in 5 is normal** for a team calling by the guide's rules.

Script: `engine/experiments/cautious-calling.ts`.

---

## Finding 23: Defending alone with 3 trumps, rechecked

**The question (27 Dec 2026).** The guide said to defend alone with 3 trumps including a top trump (the Benny or a Bower). While testing the coached "Defending alone" hand, three of the four such hands without two outside Aces euchred League bots only about 6 times in 10, and the fourth looked worse than keeping the partner. Is a top trump enough?

**The test.** Random deals, bid by the bots. Whenever a defender with exactly 3 trumps had a turn after the call, the hand was played out both ways on the same cards: keep the partner, or defend alone. Regular bots: 158,129 hands (121,479 against two makers). League bots: 9,179 hands (7,268 and 1,911); to save time, those left out hands with no top trump and fewer than two outside Aces. A dealer made to pick up is judged after discarding. Figures are net points gained by defending alone, with 95% margins.

**Against two makers**

| Top trumps | Outside Aces | League | Euchres, partner → alone (League) | Regular |
|---|---|---:|---:|---:|
| One | none | **−0.30** (±0.07) | 50% → 24% | **−0.19** (±0.02) |
| One | one | +0.21 (±0.12) | 63% → 42% | +0.28 (±0.03) |
| One | two | +0.60 (±0.42) | 83% → 61% | +0.72 (±0.12) |
| Two or more | none | +0.65 (±0.11) | 81% → 62% | +0.32 (±0.03) |
| Two or more | one | +0.95 (±0.16) | 93% → 75% | +0.84 (±0.05) |
| Two or more | two | +1.72 (±0.37) | 100% → 94% | +1.26 (±0.16) |
| None | none or one | not tested | | −0.43 (±0.02) and −0.06 (±0.04) |

**Against a loner**

| Top trumps | League | Euchres, partner → alone (League) | Regular |
|---|---:|---:|---:|
| One | **−0.21** (±0.09) | 40% → 20% | **−0.90** (±0.03) |
| One, with one outside Ace | −0.14 (±0.17) | 47% → 26% | −0.86 (±0.05) |
| Two or more | +0.95 (±0.19) | 82% → 69% | +0.69 (±0.06) |

**Conclusions**
- **Against two makers: two top trumps, or one and an outside Ace.** One top trump with no outside Ace, the most common kind, loses points alone with both kinds of bot.
- **Against a loner: two top trumps.** An outside Ace doesn't clearly rescue a hand with only one.
- **It doesn't depend on who's calling.** With players who call the way the league does, League play gave −0.22 (±0.08), +0.13 (±0.13) and +0.75 (±0.12) for one top trump, one with an outside Ace, and two with no Ace, against two makers. Against a loner, one top trump lost 0.30 (±0.13) with no Ace and 0.21 (±0.21) with one; two gained 0.80 (±0.31). (7,100 hands; Regular play agreed, over about 74,000 against two makers.)
- **One top trump and one outside Ace is a small gain,** about 0.1 to 0.2 with League play, and it comes from hands with the Benny.
- **The Benny or a Bower?** The bots disagree. When it's the only top trump, League bots did better with the Benny (+0.02 with no Ace, +0.64 with one) than a Bower (−0.46 and −0.01); Regular bots did the opposite. League bots play their cards better, so the guide mentions the Benny's edge, but keeps one simple rule.
- **Not retested:** 4 trumps. That advice rests on Findings 3 and 12.
- **The bots are unchanged.** They decide by a points score for the whole hand, not by this rule.
- **The calling quiz was out of date.** Its 41 defending-alone questions were made with an earlier bot that didn't use the calls to work out who holds what. Re-run with today's League bots (300 redeals each), 7 were too close to call and were taken out, and 2 changed answer. The new rule agrees with 32 of the 34 left. The two exceptions are the Benny, Ace and Queen of trumps with no outside Ace, and the Benny and Right Bower with an outside Ace but only 2 trumps; defending alone was better with both.

Scripts: `engine/experiments/defend-alone-three.ts` (the test), `defend-alone-three-sum.ts` and `defend-alone-three-how.ts` (grouping); `quiz-defend-recheck.ts` and `quiz-defend-update.ts` (the quiz).

---

## Finding 24: Throwing off, keep your outside Aces

**The question (27 Dec 2026).** Alex saw a bot partner throw an outside Ace on the first trick, when it couldn't follow suit and held lower cards. Is that ever right?

**The test.** Random deals, bid and played by Regular bots. Whenever a player couldn't follow suit and held an outside Ace and a lower outside card, the hand was played out both ways on the same cards: throw the lowest outside card, or throw the Ace. Regular bots: 890,560 decisions. League bots: 7,365. Figures are net points gained by keeping the Ace, with 95% margins.

| | League | Regular |
|---|---:|---:|
| **Four players** | **+0.14** (±0.02) | **+0.11** (±0.00) |
| Trick 1 | +0.22 (±0.05) | +0.17 (±0.00) |
| Trick 2 | +0.12 (±0.04) | +0.11 (±0.00) |
| Trick 3 | +0.09 (±0.04) | +0.07 (±0.00) |
| Trick 4 | +0.03 (±0.02) | +0.03 (±0.00) |
| Four players, an opponent known to be out of the Ace's suit | −0.02 (±0.06) | +0.02 (±0.00) |
| **Defending against a loner,** trick 1 | +0.10 (±0.12) | +0.17 (±0.01) |
| Tricks 2 to 4 | +0.22 to +0.28 (±0.11) | +0.19 to +0.25 (±0.01) |
| Defending against a loner known to be out of the Ace's suit | +0.04 (±0.18) | **−0.13** (±0.01) |

**What the League bot was doing.** It picks its throw from 40 imagined deals, where the scores are often nearly level. In 121,130 more such turns it threw the Ace 6,712 times, about 1 in 12 of the times it threw off rather than trumped. On those hands, throwing the lowest card would have scored 0.07 (±0.03) more with four players and 0.11 (±0.06) more on trick 1; with somebody going alone, about the same (+0.02 ±0.04).

**Conclusions**
- **Throw your lowest outside card and keep the Ace,** with four players or against a loner. It matters most early in the hand.
- **An opponent known to be out of the Ace's suit** can trump it. With four players it then hardly matters; against a loner, throw the Ace. That last point rests on Regular play (9,109 decisions, in a separate run); League bots had only 74.
- **This narrows Finding 14,** which said it hardly matters which card you throw off against a loner. It compared low cards, lone cards and cards from the partner's suit, and never looked at Aces separately.
- **Not tested:** which of your lower cards to throw with four players, for example a lone King to make a void.
- **The League bot now follows this** (`keepOutsideAce`): it never throws an outside Ace while it holds a lower outside card, except with somebody alone and an opponent known to be out of the Ace's suit. Regular bots already threw their lowest.

Script: `engine/experiments/throw-ace.ts`.

---

## Finding 25: Round two with 2 trumps, for the dealing team

**The question (27 Dec 2026).** Finding 12 says the dealing team should pass in round two with 2 trumps. When the calling quiz was measured again, the simulator preferred to name on 5 of its 7 such hands for the dealer's partner, and on 3 for the dealer. Finding 12 averaged all 2-trump hands together. Are some worth calling?

**The test.** Random deals, called as the league calls. Whenever the dealer's partner or the dealer had a turn in round two with no nameable suit of 3 trumps, each suit holding exactly 2 was played out against passing, on the same cards. Regular bots: 456,000 suits from 4.9 million deals, and as many again with the app's own calls, which agreed. League bots: 10,838, shared evenly over the 19 closest or most promising kinds. Figures are the gain from naming, keeping your partner, with 95% margins.

**The Right Bower and a low trump**

| Seat | Colour | Outside Aces | League | Regular |
|---|---|---|---:|---:|
| Dealer's partner | Opposite | none | +0.11 (±0.17) | +0.08 (±0.02) |
| | | one | **+0.30** (±0.16) | **+0.39** (±0.02) |
| | | two or more | **+0.38** (±0.16) | **+0.48** (±0.05) |
| | Next | none | −0.20 (±0.18) | −0.16 (±0.03) |
| | | one | −0.12 (±0.21) | +0.13 (±0.03) |
| Dealer | Next | none | **+0.30** (±0.11) | **+0.31** (±0.10) |
| | | one | **+0.66** (±0.10) | **+0.74** (±0.14) |
| | Opposite | one | +0.10 (±0.12) | +0.09 (±0.06) |
| | | two or more | **+0.59** (±0.10) | **+0.57** (±0.10) |

**Other holdings, with one outside Ace unless stated**

| Holding | Dealer's partner, opposite: League | Regular | Dealer, opposite: League | Regular |
|---|---:|---:|---:|---:|
| Two top trumps | +0.15 (±0.15) | +0.39 (±0.06) | +0.51 (±0.12) | +0.63 (±0.15) |
| Left Bower and a low trump | +0.01 (±0.20) | +0.11 (±0.03) | −0.39 (±0.14) | −0.30 (±0.06) |
| Benny and a low trump | −0.19 (±0.15) | −0.16 (±0.03) | not tested | too few |
| Two low trumps (no Ace of trumps) | not tested | −0.07 (±0.03) | not tested | −0.99 (±0.07) |

**Conclusions**
- **Dealer's partner: name the opposite colour with the Right Bower, one more trump and an outside Ace.** Next still needs 3.
- **Dealer: with the Right Bower and one more, name next,** Ace or not. In the opposite colour it needs an outside Ace. With only one Ace and outside cards in three suits, pass (League −0.11 ±0.22, Regular −0.18 ±0.11).
- **The Benny and a low trump should pass.** Passing scores well with it, because it wins a trick in defence too.
- **Finding 12 still holds for the rest:** 2 trumps lose on average, and by a lot with low ones.
- **Rare hands:** about 1 deal in 170 for the dealer's partner and 1 in 1,300 for the dealer.
- **The quiz:** the rule fits 2 of the 3 dealer hands that raised the question (the third has one Ace and outside cards in three suits), but only 1 of the 5 for the dealer's partner. The other 4 have no Right Bower, so the guide still says pass there.
- **The Regular and League bots follow it** (27 Dec 2026, `finding25`). Over 4.3 million deals they now agree with the guide on all 27,000 hands where it names on 2 trumps, and no other call changed. They already agreed on 93%: 1,792 calls changed, nearly all from naming a different suit. Those gained +0.20 (±0.10) each with Regular play and +0.59 (±0.25) with League play. Too rare to measure in games won.
- **At first still different from the guide:** on 2 trumps the bots also named on about half the dealing-team hands where the guide passes, because they go by a strength score. For the dealer that loses 0.63 (±0.03) a time with Regular play and 0.82 (±0.47) with League play (8,257 and 38 hands). For the dealer's partner it's mixed: with the Benny it loses 0.16 (±0.02) with Regular play; without it, it gains 0.16 (±0.01) with Regular play, and League play is unclear (−0.12 ±0.24, 301 hands). The dealer's partner is not changed.
- **The bot dealer now passes on those hands** (27 Dec 2026, `dealerRound2Rule`), and no other seat or round changed. The changed calls gained +0.59 (±0.06) with Regular play and +0.60 (±0.17) with League play, about 1 deal in 470. Near the end of a game, passing won 3.8 (±1.4) more games in 100 when the dealer's side needs 1, and 3.4 (±1.3) more when it needs 2. When the opponents need 1, the dealer still calls, as Finding 6 says. In about 4% of the changed hands the dealer now names a suit of 3 low trumps where the guide passes; that still beat the 2-trump call by 0.37 (±0.21).

Scripts: `engine/experiments/round2-two-trumps.ts` (the test), `round2-two-trumps-sum.ts` (grouping), `bots-two-trumps.ts` (the bots with and without the rule), `bots-dealer-round2.ts` (the bot dealer passing on the rest).

---

## Finding 26: Lead your last trumps before going outside

**The question (Alex, 27 Dec 2026).** A maker is on lead and nobody else can have a trump. If they still hold trumps, should they lead them all before going outside, to make the others throw cards away? Regular bots always went outside; League bots led the trump about 4 times in 10.

**The test.** The app's bots called on random deals, and Regular bots played until a maker on lead held trumps and outside cards with every other trump seen. The hand was then finished both ways on the same cards: trumps first, or outside first (a sure winner if there was one, else the best card). League bots 8,600 hands with two makers and 4,410 loners; Regular 7,729 and 3,844. Figures are the gain from trumps first, with 95% margins.

| On lead | League | Regular |
|---|---:|---:|
| Loner, no outside card sure to win | **+0.25** (±0.03) | **+0.31** (±0.03) |
| Loner, every outside card sure to win | 0 | 0 |
| Two makers | +0.02 (±0.01) | +0.01 (±0.01) |

- **For a loner it matters.** Without a sure outside card, League loners took all five tricks 33% of the time, against 25%.
- **For two makers it's level overall.** It helps a little with one trump and one outside card at three tricks won (+0.07), and makes no difference with one trump and two outside cards at two tricks won (League +0.01, Regular −0.02).
- **The condition: only when those trumps bring the makers to three tricks.** One of the card-play puzzles (play-12-3) has the makers on one trick with one trump and two low outside cards. There the trump first is worse by 0.53 (±0.18): it uses up the way back in. Such hands are about 1 deal in 39,000, and the 118 found showed no difference either way, so this rests on that one hand and on the reasoning.
- **How often:** the position comes up in about 1 deal in 210.
- **The bots:** Regular and League now follow it (`lastTrumpsFirst`), and so does the coach. Over 93,000 games Regular bots with the rule won 50.1% (±0.3) against those without: too rare to show, and no cost.

Script: `engine/experiments/last-trumps-first.ts`.

---

## Finding 27: Don't win with an unbeatable trump when a smaller one is winning

**The question (Alex, 28 Dec 2026).** The League bot sometimes wins a trick with its best trump when another trump would have won it, and then tends to lose the next trick. Is that a mistake?

**What the bots did.** At each turn where a player had two or more trumps that would win the trick as it stood:
- **League** used a bigger one than the lowest in 1,464 of 15,072 such turns (8,035 hands). In 73, nobody still to play could beat the lowest one, so it was pure waste. In 559, the bigger one couldn't be beaten but the lowest could. In 832, an opponent could beat either.
- **Regular** had a rule to win with a card that can't be beaten if it had one, so it did so in 449 of 2,790 turns (1,510 hands). The coach shares that rule.

**The test.** Each hand was finished both ways on the same cards by League bots. Figures are the gain from the lowest winning trump, with 95% margins.

| The bigger trump | Whose choice | Hands | Gain from the lowest |
|---|---|---:|---:|
| Unbeatable, one such trump held | Regular's | 5,092 | **+0.64** (±0.04) |
| Unbeatable, two held | Regular's | 745 | **+0.29** (±0.10) |
| Unbeatable, three held (all loners) | Regular's | 71 | **−0.34** (±0.28) |
| Unbeatable, any number | League's | 559 | +0.03 (±0.07) |
| Could be beaten too | League's, with the rule on | 6,119 | **−0.08** (±0.02) |

- **Alex's observation holds.** When League used the unbeatable trump, it won the next trick 52% of the time, against 92% with the lowest. But the lowest won the current trick only 60% of the time, and League picked its moments, so it came out level.
- **Why keep it:** a trump nobody can beat wins whichever trick it's played on, so using the smaller one gives a chance at both.
- **When either could be beaten, League's choice of the bigger one was usually right,** above all to protect a trick partner is winning (+0.22 for the bigger one). *Corrected 30 Dec 2026: an earlier version said the bigger one is right more often than not. That holds only for the turns League picked; over all turns when trumping in, the smaller one is better (Finding 28).*

**The rule (`cheapTrump: 'best'`).** Win with the lowest trump that's winning if nobody still to play can beat it, or if the trump you'd otherwise use can't be beaten and you hold fewer than three such trumps.

**Whole games.** Tested before the three-trump exception was added, unless it says otherwise:
- **Regular:** 56.0% (±0.5) of 36,894 games against the Regular bots without it.
- **Regular, with the exception:** 56.3% (±0.4) of 53,770 games.
- **The coach's card play:** 55.7% of 15,769 games.
- **League,** with the players it imagines following the rule too: +0.017 (±0.012) points a hand over 10,589 deals. As its own rule only, +0.002 (±0.004).
- **League against Regular, both with the rule:** League won 59.2% (±2.1) of 2,240 games. It was 62% before (3 Dec).

Scripts: `engine/experiments/over-trump.ts`, `cheap-trump-games.ts` and `cheap-trump-hands.ts`.

---

## Finding 28: Trump in low, even if it could be beaten

**The question (Alex, 30 Dec 2026).** A league rule, "don't piss on it": when you're out of the suit led, hold two or more trumps and there are players still to go, trump in with a higher one if the lowest could be beaten. Does it pay?

**The test.** Every turn that fits: out of the suit led (not trumps), at least two trumps that would win the trick as it stands, an opponent still to play who might hold a trump that beats the lowest, and a highest trump that's stronger, not just equal. That came up 14,588 times in 19,417 hands, over all players. Hands were dealt, called and played to that point by Regular bots, and each was then finished both ways on the same cards by League bots. No turn was picked because of what a bot would have chosen. Figures are points for the highest trump over the lowest, with 95% margins.

| The highest trump | Turns | Highest over lowest |
|---|---:|---:|
| Can't be beaten, one such trump held | 5,246 | **−0.58** (±0.04) |
| Can't be beaten, two held | 793 | **−0.42** (±0.10) |
| Can't be beaten, three held | 75 | +0.16 (±0.15) |
| Could be beaten too | 8,474 | **−0.12** (±0.02) |
| **All** | 14,588 | **−0.30** (±0.02) |

**Why the rule feels right.** The high trump does win more of the tricks it's played on, but costs more on the next.

| The highest trump | This trick won, lowest | This trick won, highest | Next trick won, lowest | Next trick won, highest |
|---|---:|---:|---:|---:|
| Can't be beaten (one held) | 71% | 100% | 83% | 39% |
| Could be beaten too | 67% | 78% | 48% | 41% |

**Where it's about level.** All with a highest trump that could be beaten too:
- **Partner winning with a card below the Ace:** +0.04 (±0.07) over 770 turns. Finished by Regular bots, +0.08 (±0.04) over 1,768.
- **An opponent winning, the maker still to play:** +0.03 (±0.05) over 1,036.
- **An opponent winning, one still to play known to be out of the suit:** −0.04 (±0.10) over 401.
- **On partner's Ace** the highest was worse than the lowest (−0.10 ±0.05), but the usual advice there is not to trump at all.

- **A trump in between** was no better than the lowest: +0.02 (±0.06) when the highest could be beaten, −0.15 (±0.06) when it couldn't.
- **Finished by Regular bots instead,** the answer was the same: −0.14 (±0.02) and −0.03 (±0.03) when the highest could be beaten (opponent winning, partner winning), −0.64 and −0.46 when it couldn't (one held).

**What the bots do.** Regular used its lowest winning trump whenever it trumped in on an opponent. With both trumps beatable and an opponent winning, League went highest in 1,062 of 6,170 turns, and in those it was level (+0.04 ±0.06), so it picks them well. Neither was changed.

**This corrects Finding 27,** which said the bigger trump is "right more often than not" when either could be beaten. That came only from turns where League had chosen the bigger one.

Script: `engine/experiments/trump-in-high.ts`.

---

## Finding 29: Don't throw a trump that's too low to win

**The question (Alex, 31 Dec 2026).** Alex led an outside card, West trumped it, and Alex's partner (a bot) threw a lower trump while holding other cards. Is that ever right?

**The test.** Every turn where an opponent is winning an outside lead with a trump, and the player holds an outside card they may throw and a trump too low to win: 20,768 turns in 96,884 hands. One turn in four, chosen at random (5,181), was finished both ways on the same cards by League bots. Figures are points for throwing the lowest outside card over throwing the lowest trump, with 95% margins.

| Turns | Number | Outside card over low trump |
|---|---:|---:|
| **All** | 5,181 | **+0.33** (±0.03) |
| Couldn't beat the opponent's trump | 3,177 | +0.27 (±0.03) |
| Also held a trump that would win | 2,004 | +0.44 (±0.05) |
| 1 trump held | 2,059 | +0.19 (±0.03) |
| 2 trumps held | 2,109 | +0.42 (±0.05) |
| 3 trumps held | 905 | +0.48 (±0.08) |
| Only Aces outside | 562 | +0.15 (±0.06) |
| A lower outside card held | 4,619 | +0.36 (±0.03) |
| Makers / defenders | 2,511 / 2,670 | +0.39 (±0.04) / +0.28 (±0.03) |
| Somebody alone | 561 | +0.42 (±0.09) |

**What the bots did.** Beginner threw the low trump in 1,692 of the 20,768 turns (its random slips), Regular never, League 218. On League's 218 the difference was too small to measure (+0.05 ±0.08): its imagined deals had the two cards nearly level.

**What changed.** League bots now never do it while they hold an outside card. They can still go over the opponent. Beginner keeps its slips.

Script: `engine/experiments/under-trump.ts`.

---

## Testing a new strategy idea

New ideas from league play can be tested at any time, the same way as Findings 4–7:
1. **Hand by hand:** play the same hands both ways (the idea against the alternative) with Monte Carlo card play, and measure the **gain over the alternative**, not just the points scored.
2. **What happens next:** where useful, break down how hands end, or what follows a pass, to see *why* the idea works or doesn't.
3. **Teach the bots** if it holds up, and check the effect over whole games. Rare situations won't show up in game results, so step 1 is the real test.

---

## Still to test

Nothing outstanding. New ideas from the league can be tested at any time using the recipe in "Testing a new strategy idea" above.
