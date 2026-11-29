# Card play and content review: Proper Euchre (29 Nov 2026)

## What was checked

- **The bots' card play against the strategy guide.** A new script ([engine/experiments/audit-card-play.ts](engine/experiments/audit-card-play.ts)) plays thousands of hands and checks every card against each card-play rule in the guide (sections 5 and 6):
  - 20,000 hands with the Medium bot. The coach and the hand review take "the guide's move" from this bot.
  - 600 hands with the Hard bot.
- **The coach's hints** in the practice game, for calls and for cards.
- **The hand review:**
  - how it measures each decision;
  - what it shows beside the measurement;
  - how often it marks the coach's own card as "costly", measured over 300 hands.
- **The card-play puzzles:** which topics each level covers, and what "the guide's rule of thumb" shows.
- **The rules quiz** (all 39 questions) against EUCHRE_RULES.md.
- **"Your first hand"**, line by line.
- **One open question, settled by a new test:**
  - The guide says the makers shouldn't open with an off-suit Ace, but the Medium bot does.
  - Which is right? It was tested two ways: 200,000 bot games, and 150 real positions each played out hundreds of times.

## What already works well

- **The Medium bot follows the guide almost everywhere.** In 20,000 hands it never broke these rules:
  - trumping in;
  - letting it go when partner's card is safe;
  - taking the trick when partner's card could be beaten;
  - both defenders' leads;
  - loner play;
  - defending against a loner.
- **Calls in the coach** come from the guide's written rules, the same rules the calling quiz shows.
- **The rules quiz is accurate.** All 39 answers match EUCHRE_RULES.md, including the league rulings on going alone after the call.
- **"Your first hand" teaches sound play:** naming next with 3 trumps, drawing first, keeping a trump to trump in later.
- **The puzzles and quizzes say how they were measured,** and say when a choice is too close to call.

## Findings, most important first

### High

1. **The hand review can mark the guide's own move as "Costly" without saying why.** ✅ *Fixed 29 Nov: shown as "The guide's move", explained, and not counted as a cost.*
   - The review measures each card by playing the hand out with quick rule-based players. The coach's card is a rule of thumb.
   - The two often differ. Over 300 hands, the coach's own card was marked costly on:
     - 9% of cards played to a trick;
     - 19% of later leads;
     - 20% of opening leads.
   - That's roughly one card in seven, costing 0.2 to 0.3 points each time.
   - On screen, the player sees "✗ Costly −0.32" right next to "The guide: Play the same card". A player who did exactly what the guide says is told off, with no explanation.
   - Fix: when your move is the guide's move, say so ("You played the guide's card. In this exact position the K♦ did better: rules of thumb are averages"). Don't count it among "cost you points" in the summary, or count it separately.

2. **The coach's advice on going alone after the call doesn't match the guide.** ✅ *Fixed 29 Nov: the coach now uses the guide's written rule and quotes it.*
   - For "defend alone?", "take over Up and Down?" and similar, the coach uses the bot's internal strength score, not the guide's written rule (for example, "3 trumps including a top trump").
   - Over 200,000 deals they disagreed on:
     - 5% of "defend alone?" turns. That's most of the hands where either one says to defend alone: they pick quite different hands.
     - 3% of "defend alone against a loner?" turns.
     - 3% of Up and Down take-overs.
   - The new quiz questions on dropping use the written rule, so the coach and the quiz can now give different answers for the same hand.
   - The coach's reasons are also generic ("Keep your partner").
   - Fix: use the guide's written rule (already in the app for the quiz) and its one-line explanation.

### Medium

3. **On the makers' opening lead, the coach and the puzzles contradict the guide.** ✅ *Fixed 29 Nov: the coach and the puzzles show the guide's lead, and the guide's wording is softened.*
   - The guide says: draw with your top trump; without it, draw or go fishing; don't open with an off-suit Ace.
   - The Medium bot opens with an off-suit card in 46% of the hands where the makers don't hold the top trump.
   - When it's the maker's partner who leads, it doesn't lead trump 89% of the time.
   - The coach then explains its choice as "Cash your Ace while it can still win", which is the opposite of the guide's "Draw first and cash the Ace later".
   - The puzzles' "guide's rule of thumb" comes from the same bot.
   - **How much does it matter? Very little.**
     - Across 150 real positions, drawing beat leading the Ace by just 0.04 points a hand with strong play. With the review's quick players it made no difference at all (−0.005).
     - Switching the Medium bot to the guide's lead made it slightly weaker: 49.3% of 200,000 games (±0.2%). Its simple play afterwards suits the Ace lead.
     - So this is about teaching one consistent message, not a costly mistake.
   - Fix:
     - the coach and the puzzles show the guide's lead;
     - the Medium opponents keep their current lead;
     - the guide's wording softens from "never the best lead" to "slightly behind drawing".

4. **The starter puzzles leave out the commonest leads.** ✅ *Fixed 29 Nov: 29 new starter puzzles (80 in all): 5 makers' opening leads, 7 defenders' opening leads, 12 defenders' later leads, 12 following with partner winning. Opening leads are often too close to call, so fewer qualified.*
   - Of the 51 starter puzzles:
     - none is a makers' opening lead, the first card of half of all hands;
     - 3 are defenders' opening leads;
     - 3 are defenders' later leads;
     - just 1 is "following suit, your partner winning".
   - Fix: a targeted run of the puzzle generator for those situations. The build log's next steps already mention more opening-lead puzzles.

5. **The hand review's card checks ignore what the calls revealed.** ✅ *Fixed 29 Nov: card checks use deals where everyone would have called as they did (98% of checks; the rest fall back to random deals). About 0.16 s a card, no slower than before.*
   - For calls, the review only uses deals where the other players would have called as they did.
   - For cards, it deals the hidden cards at random, apart from suits players have shown out of. So the player who ordered up is no more likely than anyone else to hold trumps.
   - The quizzes and puzzles do use the calls.
   - It hasn't been measured how often this changes a verdict.
   - Fix: deal hidden cards for card checks the same way as for calls, then check the review is still quick enough on a phone.

### Low

6. **Makers holding 3+ trumps sometimes lead a trump that can be beaten** (3% of later leads). ✅ *Fixed 29 Nov, in the Medium bot too (no change in strength: 50.1% ±0.2 over 200,000 games).* The guide says cash an off-suit winner instead. The coach copies this.

7. ✅ *Fixed 29 Nov, with finding 6.* **Against a lone defender, with one trump left and it's the top trump,** the guide says cash it. The bot leads off-suit instead. This is rare: 39 times in 20,000 hands.

8. **"Your first hand" ends with "you'll meet that in the rules"** about going alone. ✅ *Fixed 29 Nov.* It could now point to the Going alone page.

9. **The Hard bot often departs from the guide's rules,** by design. Examples:
   - 66% of makers' opening leads;
   - a third of the chances to trump in against a loner.

   It picks whatever card scored best in its own short simulations, so its play is a poor model for learners. No change needed: the practice game and the hand review use the Medium bot. Just don't use the Hard bot to demonstrate the guide.

## Suggested order

- **First batch:** findings 1 and 2. They're small code changes, and they stop the app contradicting itself.
- **Second batch:** findings 3, 6, 7 and 8, so the coach and puzzles say what the guide says. It includes a small wording change to the guide.
- **Third batch:** finding 4 (new starter puzzles; a generator run of an hour or two), then finding 5 (a change to the review's measuring, with a speed check).
