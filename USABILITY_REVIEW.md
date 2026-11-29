# Usability review: Proper Euchre (29 Nov 2026)

## How it was checked

- **Every page at phone size** (390 × 844): the front page, Play against bots, a full hand of a game (calling, play, the hand result, the game menu), Learn & improve, Why Euchre?, the rules, About, the strategy guide, Your first hand, both quizzes, the card-play puzzles and Your weak spots.
- **The game on a desktop screen.**
- **Dark mode** on the game, the guide and the newer pages.
- **An automated check of every page** for:
  - sideways scrolling,
  - small tap targets,
  - buttons with no name,
  - missing image descriptions,
  - text too small or too faint.
- **A screen-reader check of the game**, by reading what each control is called.
- **A test of the phone's Back button in the middle of a game.**

## What already works well

- **The basics pass everywhere.** No page scrolls sideways on a phone, and every button has a name a screen reader can read out. The cards are named properly too, for example "Jack of Spades".
- **Clear front page:** two main choices, each leading somewhere.
- **Choosing a card in play is clear.** The cards you can play lift up and the others grey out.
- **Destructive actions ask first.** Restart and End game both confirm.
- **Hand results are plain:** "Euchred!", the tricks taken, and the points scored.
- **Consistent look:** the green banners and the logo, in both light and dark mode.
- **The quiz explanations are strong:** what each choice was worth, the guide's view, and a link to read more.

## Findings, most important first

### High: fix these first

1. **The phone's Back button leaves the app in the middle of a game.** ✅ *Fixed 29 Nov.*
   - The game has no address of its own, so on Android, pressing Back (or swiping back on an iPhone) jumps straight out of the app, to whatever site the player was on before. I tested this and confirmed it.
   - The same thing happens with the hand result, the game menu and the hand review: Back leaves the app instead of closing them.
   - Fix:
     - give the game its own address;
     - make Back close any open panel first;
     - in a game, Back goes to the front page and keeps the game to resume.

2. **The dealer's partner isn't told why "Order it up" is missing.** ✅ *Fixed 29 Nov.*
   - In round one, the dealer's partner sees only "Pass" and "Up and Down (alone)". Under our house rules that's right, but a newcomer will think something's broken.
   - Fix: one line above the buttons: "As the dealer's partner, you can only order it up by going alone (Up and Down)."

3. **The starter card puzzles can open with an expert situation.** ✅ *Fixed 29 Nov: the 28 loner puzzles moved to the seasoned level.*
   - The first starter puzzle I was given was a dealer's blind loner after the Benny was turned up.
   - Fix: keep loner puzzles out of the starter level, or put the simplest situations first.

### Medium

4. **A screen reader hears nothing as the game goes on.** ✅ *Fixed 29 Nov.*
   - The bots' plays, "Your turn", and who won each trick change silently, so a blind or partially sighted player can't follow the hand.
   - Fix: make the game's status line announce itself. This is a small change.
   Moved from high to medium at Alex's call: it makes the game unusable for screen-reader users, but very few league players are likely to use one.

5. **Some buttons are smaller than a fingertip.** ✅ *Fixed 29 Nov.* The usual minimum is 44 × 44 points. These fall short:

   | Button | Size |
   |---|---|
   | ← Back, on every page | 40 × 36 |
   | Game menu ☰ | 36 × 40 |
   | Calls | 37 × 40 |
   | The rules page's section buttons | 36 tall |
   | The About & feedback link on the front page | 26 tall |

   Fix: enlarge the area you can tap. They can look the same.

6. **The game-length slider is fiddly on a phone.** ✅ *Fixed 29 Nov.*
   - It moves one point at a time from 5 to 21, but league games are usually to 10, 15 or 20.
   - Fix: quick choices (5 · 10 · 15 · 20), keeping the + and − buttons for anything else.

7. **The "this replaces your saved game" warning sits under the Deal button** ✅ *Fixed 29 Nov.*, where people read it only after tapping.
   - Fix: put it above the button, or in the button's label.

8. **There's no way to check a rule in the middle of a game.** ✅ *Fixed 29 Nov.*
   - Fix: add "How to play" to the game menu, keeping the game to come back to.

9. **The quiz feedback could be friendlier, especially at starter level:** ✅ *Fixed 29 Nov.*
   - The button says "Next hand"; "Next question" is clearer.
   - On a phone, the long explanation pushes that button below the screen.
   - The paragraph about how the answers were measured is jargon for a beginner. It could fold away behind "How we worked this out".

10. **Hand result wording.** ✅ *Fixed 29 Nov.*
    - "The makers took 2 of 5 tricks. Their team scores 2 points." makes the player work out who's who.
    - Better: "You and Partner took 2 of 5 tricks: euchred, so West and East score 2."

11. **The strategy guide mentions a file name ("STRATEGY_FINDINGS.md") and finding numbers (F7).** ✅ *Fixed 29 Nov.* Neither means anything to a player.
    - Fix: link to the evidence online, or drop the file name and keep the numbers as small references.

12. **On a phone, the cards in your hand are small (60 × 85) while the table has plenty of empty space.** ✅ *Fixed 29 Nov.*
    - Fix: make them about 20% larger on phones, so they're easier to read and tap.

### Low

13. **On Learn & improve, the two track cards stay full size after you've picked a track** ✅ *Fixed 29 Nov.*, pushing your list down the screen.
    - Fix: show them as compact tabs once a track is chosen.

14. **The "CALLED" badge beside the status line is unclear.** ✅ *Fixed 29 Nov.* "You called" would be clearer.

15. **Your first hand has no page heading for screen readers.** ✅ *Fixed 29 Nov.* The other pages do.

16. **The quiz and puzzle page titles wrap onto two lines on a phone** ✅ *Fixed 29 Nov.*, for example "What would you play? (starter)".
    - Fix: a shorter title with a small "Starter" label.

## Status

All 16 findings were fixed on 29 Nov 2026.

## Suggested order (as planned)

- **First batch:** findings 1 to 3.
- **Second batch:** findings 4 to 12, including the screen-reader announcements. They're mostly small changes, and can go in one or two batches.
- **Third batch:** findings 13 to 16, as and when.
