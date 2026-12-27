# Building a Euchre app with Claude: the full log

From a pub-league card game to a live web app, in 12 working days (12 to 28 November 2026).

**Live app:** https://propereuchre.com/ (first at euchre-00mw.onrender.com, which still works)
**Code:** https://github.com/alexbrown44/euchre (public)

---

## At a glance

| | |
|---|---|
| **Who** | Alex (the league player and product owner) working with Claude (in the Claude Code desktop app), which wrote the code, ran the experiments and drafted the documents |
| **When** | Planning from 12 Nov; first code commit 16 Nov; app live 26 Nov; its own address 30 Nov; indexed by Google by 13 Dec 2026 |
| **Commits** | 182, on 22 different days (to 16 Dec) |
| **Code** | About 16,300 lines: game engine 2,170, experiments and scripts 5,140, app 7,280, tests 1,710 |
| **Writing** | House rules (200 lines), strategy findings (1,100 lines), strategy guide (540 lines, plus a PDF) |
| **Tests** | 98 engine tests and 44 app tests, all passing |
| **Experiments** | 21 strategy findings from 25 experiment scripts; over 25 million simulated hands |
| **The app** | Play against bots (3 strengths), learn the game (guided hand, practice game with a coach, calling quizzes, card-play puzzles), strategy guide, rules, About & feedback |

## The tools

| Tool | What it did |
|---|---|
| **Claude Code** (desktop app) | Wrote and ran all the code, experiments and documents; checked the app in a built-in browser |
| **TypeScript** on **Node 24** | The game engine and simulator, with no outside libraries |
| **React** and **Vite** | The web app, reusing the same engine in the browser |
| **Git** and **GitHub** | Version history; a commit at the end of each piece of work |
| **Render** | Hosting: every push to GitHub redeploys the app automatically |
| **Microsoft Edge** (headless) | Turned the strategy guide into a PDF, and the logo into app icons |

---

## Phase 0: The idea and the plan (12 Nov)

1. **The goal:** teach and promote Euchre in Alex's pub league on the Lizard Peninsula, Cornwall.
2. **The approach agreed:** first build a simulator that plays the league's exact rules, use it to test strategy, write a strategy guide from the results, and only then build the app.
3. **Why this order:** an app that teaches strategy needs strategy that has been tested under these house rules, not borrowed from American Euchre.

## Phase 1: Writing down the house rules (12 to 13 Nov)

4. **EUCHRE_RULES.md** written with Alex: the 25-card pack with the Joker (the **Benny**), the blind call when the Benny is turned up, **Up and Down** (the dealer's partner ordering up is always a loner), defending alone for 4 points, no "stick the dealer", and the scoring.
5. **Alex is the authority on the rules.** Each ruling was confirmed with Alex (for example who may take over a loner, and that a dropped dealer never picks up), then written into the rules document.
6. **Lesson:** settle the rules on paper before writing code. Every later rule question went back to this document.

## Phase 2: The game engine (16 Nov)

7. **Session 1:** the cards, their ranking (Benny, Right Bower, Left Bower, then Ace down), the deck and the deal.
8. **Session 2:** the bidding: both rounds, the blind call, Up and Down, going alone, taking over, defending alone, the dealer's pick-up and discard. Built as a state machine, with 41 tests.
9. **Session 3:** tricks, scoring and whole games. Each player only "sees" their own cards, so bots can't cheat. 66 tests: **the engine is complete.**

## Phase 3: Bots, and making them play like the league (16 to 17 Nov)

10. **Rule-based bots** that bid and play by simple rules. They play about a million hands a minute.
11. **Calibrated to real play:** Alex supplied how the league actually plays (ordering up in round one is rare; round two happens in about a third of hands; loners about 1 hand in 10; defending alone about 1 in 20). The bots were tuned until they matched.
12. **A stronger card player:** a **Monte Carlo bot** imagines many possible deals of the unseen cards and picks the best card. It beat the rule bots about 60% of games, and became the card player for the experiments.
13. **Lesson:** check that bots behave like real players before trusting what they "discover".

## Phase 4: Testing strategy, Findings 1 to 17 (16 to 25 Nov)

14. **The method:** play the **same hand** out each way (call or pass, alone or with partner, this card or that) and measure which scores more. Alex asked for the **gain of one choice over the other on the same hand**, never just raw averages, and for every loner result to show how hands end (all 5 tricks / 3 or 4 / euchred).
15. **The findings**, each written up in STRATEGY_FINDINGS.md and, where it helped, taught to the bots:
    - **F1** Round one: ordering up and picking up
    - **F2** Round two: naming trump, and "against colour"
    - **F3** After the call: defending alone, taking over, answering
    - **F4** When the dealer should go alone (the league's own rule of thumb held up)
    - **F5** The loner question settled with 12,000 Monte Carlo games
    - **F6** Calling by the score ("in the hole")
    - **F7** Where you sit changes what to do with a strong hand (Alex's seat theory confirmed)
    - **F8** Card play: opening leads, trumping in, "let it go"
    - **F9** The opening lead, and the player on the dealer's left
    - **F10** Making "next" needs 3 trumps (or 2 and an off-suit Ace)
    - **F11** The dealer's discard (the biggest single gain for the bots)
    - **F12** Findings 1 to 3 rechecked with the stronger card play
    - **F13** Card play in loner hands
    - **F14** Leads after the first trick, and throwing off against a loner
    - **F15 to F17** Worked examples of hands Alex brought: Q-10-9 as dealer; the Right Bower plus one; two Aces against one suit Ace high
16. **A bug caught and fixed:** two experiments averaged options that weren't available in every hand, which biased the results. Fixed, and Findings 8 and 13 corrected (the advice held; the gaps shrank).
17. **Ideas dropped on Alex's advice:** "pub-style" weak opponents (league players are strong), and separate tables for games to 15 or 20 (the endgame depends only on points needed).
18. **Lesson:** rare hands can't be judged by whole-game win rates; test them hand by hand.

## Phase 5: The strategy guide (22 to 25 Nov)

19. **STRATEGY_GUIDE.md** written from the findings: a one-page card, then calling by seat and round, loners, the discard, card play, playing to the score, worked examples, and "surprises".
20. **A PDF version**, styled for printing.
21. **Every rule given a plain reason**, marked as tested or "likely why (untested)".
22. **About 20 rounds of Alex's review:** seat errors fixed, "never" softened to "lost in every hand tested", "let it go" covering both cases, game-win chances shown as percentages, and a new opening section, "Your hand comes first".
23. **Lesson:** the expert's review turned correct numbers into advice a player can use at the table.

## Phase 6: Planning the app (22 to 25 Nov)

24. **Three modes agreed:** learn the game; play solo against bots with a choice of strength; play friends online.
25. **Decisions:** React with TypeScript, reusing the engine in the browser; phones and desktops equally; hosted on Render; Supabase only if needed; nicknames, no accounts; a neutral name for now.
26. **Build order:** table and solo play → learning layer → question bank → multiplayer → polish.

## Phase 7: Solo play, and going live (26 Nov)

27. **Solo play** against Easy, Medium and Hard bots, with a saved game you can resume.
28. **Deployed to Render:** live at euchre-00mw.onrender.com; every push redeploys. (A build failure fixed by pinning the Node version.)
29. **A day of fixes from Alex playing it:** slower bots; standard red and black suits; a "How to play: our rules" page; clear wording for a blind call; cards that slide when re-sorted; a large "Dealer" label and seat tint; trumps shown by the score; clearer "go alone" controls; dark-mode text fixes; game length from 5 to 21.

## Phase 8: Playing the app found rule gaps (26 to 27 Nov)

30. **The maker's partner may go alone** even when nobody else is: the engine hadn't allowed it. Rule fixed, then tested: **Finding 18** (go alone only with a hand that can march).
31. **After a turned-up Benny, the dealer decides on going alone after seeing their cards**, not blind. Alex spotted that the app asked too early. Engine, rules page, quiz and bots fixed.
32. **Finding 19** (240,000 hands): after a blind call, go alone with 4 or 5 trumps, or 3 with an off-suit Ace; the suit named makes no difference. Alex's tip added to the guide: players usually name the same suit for every blind call.
33. **Lesson:** using the real product surfaces questions the specification missed.

## Phase 9: Learn & improve (27 Nov)

34. **Two tracks**, for beginners and for seasoned players ("Learn" renamed "Learn & improve" so it reads as for both).
35. **The strategy guide inside the app**, and a **rules quiz** (39 questions).
36. **"Would you call?"**: real calling decisions, each measured by playing the hand out 300 ways. Starter and seasoned levels, 139 questions from 226 spots (169 after step 106).
37. **Two views:** where the guide's rule of thumb and the simulator disagree, the quiz shows both and explains why they can differ (Alex's request).
38. **A fix:** "the guide's view" first came from the Medium bot, which sometimes contradicted the written guide. Replaced with the written guide's own rules.

## Phase 10: The logo (27 Nov)

39. **Ideas tried:** Cornish mining heritage (engine houses, beer mats), rejected by Alex.
40. **Chosen:** a **Cornish chough** (red beak and feet) perched on a **Joker card** with a jester's cap. Refined over several rounds: a real Joker card, not a card labelled "joker"; a slimmer, more chough-like beak; a true red, not brownish.
41. **Used for** the front page, browser tab and phone home-screen icon, and later the Benny card itself.
42. **Still open:** the app's name (a placeholder, "Euchre", for now).

## Phase 11: Teaching features (27 Nov)

43. **Your first hand:** one scripted deal in 19 steps, with a coach explaining each rule as it comes up; every move checked by the engine.
44. **Guided practice game:** a real game to 5 against Easy bots, with the coach's hint on every turn (calls from the written guide, card play from the Medium bot), the suggested card lifted and glowing, and "the guide would have said…" when you differ.
45. **The end of the practice game:** how often you made the guide's move, the moves where you went another way, and where to go next.
46. **"Where next?" endings** in place of dead ends (Alex: "these options are limiting").
47. **The Benny card redrawn** from the logo.
48. **New to Euchre reordered** as a progression: learn the game (rules, first hand, quiz) → play with a coach → make better calls.
49. **27 Benny questions** added to "Would you call?" (go alone, or keep your partner), each measured over 300 deals.

## Phase 12: About & feedback (28 Nov)

50. **An About & feedback page**, linked from the front page: built by Alex (linked to LinkedIn) using Claude, with a tap-to-email feedback button.

## Phase 13: Card-play puzzles (28 Nov)

51. **"What would you play?"**: puzzles from real hands. League bots deal and call; Monte Carlo bots play up to one of your turns with a real choice.
52. **Every card measured:** the hidden cards are dealt 300 ways, keeping only deals that fit the calls, who has run out of which suit, and the cards already played; the hand is then played out after each card. Spots where every card scores about the same are dropped.
53. **The bank:** 360 spots in 12 parallel batches (about 40 minutes), 186 puzzles kept: 79 starter (the guide's card is best and the wrong cards cost at least 0.4 points) and 107 seasoned. At most 12 of each kind (opening lead, later lead, trumping in, letting it go, loners...) per level, so no one situation dominates.
54. **The screen:** the contract, the tricks so far, the trick on the table; tap a card (cards you can't play are greyed). The answer shows each card's points, the guide's card with the coach's plain reason, a "Two views" box when they disagree, and a link to the guide section.
55. **Where it sits:** the starter level is a new stage in New to Euchre, "Play your cards well"; the seasoned level replaces "coming soon" in Sharpen your game.
56. **Fixes found while checking:** black suit symbols vanished in dark mode on the trick list; switching from one quiz level straight to the other kept the old question on screen (also fixed for "Would you call?").
57. **The logo on every page**, at Alex's request. First placed next to the back button; Alex preferred it on the right, so it now sits on the right of the green banner on Learn & improve and at the right-hand end of the header elsewhere (About already shows it in its card).
58. **A transparent version of the logo** (logo-mark.svg: the whole Joker card and chough, no green tile) for the green banner, after Alex noticed the tile's edges showing against a slightly different green.
59. **The transparent logo in the page headers too** (Alex's request). In dark mode the black chough vanished against the dark page, so the header logo gets a faint light outline there.
60. **The transparent logo on the front page** as well, in place of the tiled one (the tile stays for the browser-tab and phone icons).
61. **The front-page title anchored to the logo:** Alex felt "Euchre" looked like it was floating beside the taller logo. The title and tagline now sit together as one block beside the logo, with a short gold rule between them.

## Phase 14: Hand review (28 Nov)

62. **"Review this hand"** on every hand result, in any game. It lists each of your calls and cards where you had a real choice, marks each one best, close, or costly (with the points it gave away), and shows what every option was worth and the guide's move with its reason.
63. **How it measures, in the browser:** for each decision, the cards you couldn't see are dealt about 400 ways (for calls, keeping only deals where the other players would have made their calls), and the hand is played out after each choice by the quick rule-based players. A whole hand is checked in about a second, filling in one decision at a time. The quizzes still use the slower, stronger players, and the review says so.
64. **"Play and review"** in Sharpen your game (replacing "coming soon"): a game against the Hard bots, made for reviewing hands as you go.
65. **The logo on every pop-up** (hand result, game over, practice result, calls, last trick, hand review), top right, as on the About page (Alex's request).

## Phase 15: Your weak spots (28 Nov)

66. **Answers counted by topic:** every answer in the rules quiz, "Would you call?" and "What would you play?" now counts towards a topic: 8 calling topics (by round and seat, plus the Benny), 6 card-play topics (opening lead, later leads, trumping in, letting it go, following suit, loners) and the 7 sections of the rules.
67. **"Your weak spots"** in Sharpen your game (replacing "coming soon"): the weakest topic first under "Practise next", then every topic you've tried with a bar and a score, rated once you've answered 3. Each links to the guide section or rule.
68. **Practise one topic:** a round of just that topic's questions, from both levels. Topics with no questions yet (round two, dealer) don't offer it.

## Phase 16: Polishing what's there (28 Nov)

69. **Alex called a halt on new features** to make what exists "best in class" first.
70. **"Play with friends" taken off the front page** for now, rather than showing a "coming soon" placeholder.
71. **A clearer front page:** Alex noticed that tapping "Play against bots" did nothing (it was already selected, with the game settings always shown below). The front page now offers two clear choices, each leading somewhere; "Play against bots" opens its own page with bot strength, game length, speed and Deal. "Change settings" at the end of a game returns there.
72. **A game menu** (Alex asked how players stop part-way): ☰ used to jump straight to the front page. It now opens a menu: Continue playing, Restart (a fresh game with the same settings), End game (not kept to resume), and Back to the front page (kept to resume). Restart and End game ask first. The practice and Play and review games offer Continue, Restart and Back to Learn & improve.
73. **The Play against bots page gets a green banner** ("Take a seat at the table", with the logo), matching Learn & improve (Alex's request).
74. **Front page layout reviewed** (Alex asked whether it was optimised): the rules button no longer sits in the banner competing with the two main choices; it's a slimmer third row below them. The two main cards get a suit-card icon each and one-line descriptions. About & feedback becomes a proper footer, with "Built for our Cornish pub league" underneath.
75. **The rules page gets the green banner** ("Euchre, the way we play it", with the logo), matching Learn & improve and Play against bots.
76. **The strategy guide and Your weak spots get the banner too** ("Every rule of thumb, with the evidence"; "Know what to practise"). On Your weak spots, "Practise next" became a gold-edged panel so two green blocks don't stack. Quiz and puzzle pages keep the slim header, so the question and cards stay near the top on a phone.
77. **A name: Proper Euchre.** Claude brainstormed five names from the features; Alex chose "Proper Euchre". A check with the domain registries found propereuchre.com, .co.uk, .uk and .app all unregistered, and a search found no app by that name. The rename touched the front-page title, browser tab, home-screen icon name, logo title and feedback email subject.
78. **Link previews** (Alex noticed a shared link showed only the bare address): the page had no description or "Open Graph" tags, the information social sites read to build a preview card. Added a search-engine description, Open Graph and X tags, and a 1200×630 share image (the chough on the Benny, the name and the tagline on green felt), made from an HTML page by a headless browser screenshot.
79. **"Why Euchre?" for newcomers** (Alex's idea: start by saying why the game is worth learning, and link it to Whist). A new first step in New to Euchre: four reasons to learn it, a Whist-and-Euchre comparison table for the many British players who know Whist, and a folded-away history (both games descend from the Trump family; Euchre from Alsatian Jucker via America; the Joker invented for Euchre as the "best bower"). Claude checked the history against David Parlett's histories and Wikipedia, kept disputed dates loose, and says plainly that nobody knows how Euchre reached Cornwall. Alex approved the wording before it went live.
80. **A feedback form, then the right feedback form.** Alex asked for "a feedback form", and Claude built a private message form that emailed Alex. Alex had meant something else: a public place for players to say they liked the app (bugs and ideas already go to the email address on the page). Claude asked three quick questions (approve posts first or show them at once; what to do with the private form; which fields) and rebuilt it: **"What players say"** on the About page, with a 1-to-5 star rating, an optional name, the average rating at the top, and the newest reviews first. Alex chose to have posts appear straight away. Reviews are stored in a free Supabase table whose rules let anyone read and add reviews but not change or delete them; Alex deletes any bad post from the Supabase dashboard. A hidden field catches spam bots, and each browser can post once a day. The section stays hidden until Alex creates the Supabase project. Posting, the average and the error message were tested with a fake server, so nothing real was sent. Alex then decided to pause reviews for a later version; the code stays in, hidden, ready to switch on. *Lesson: a one-line request can mean two different things; when the first version lands wrong, ask the few questions that settle it.*
81. **A thorough usability review** (USABILITY_REVIEW.md). Claude went through every page at phone size, played a hand, and checked desktop, dark mode, the screen-reader names, and an automated scan for small buttons, faint text and sideways scrolling. The in-app browser pane cropped phone screenshots, so Claude drove a separate headless Chrome from a small script instead. 16 findings, ranked. The most serious: on a phone, pressing Back in the middle of a game leaves the app entirely (confirmed by testing). Others include the dealer's partner not being told why "Order it up" is missing, starter puzzles that can open with an expert loner situation, and a game that says nothing to screen readers.
82. **The first three usability fixes** (Alex moved the screen-reader finding down to medium):
   - **Back works on a phone.** The game now has its own address (#play). Back from a game goes to the front page with the game kept to resume, instead of leaving the app. Back closes an open panel (the game menu, the calls, the last trick, a hand review) rather than leaving the game. Refreshing mid-game carries on with it. All tested in a headless browser, including the practice game.
   - **Up and Down explained.** When you're the dealer's partner in round one, a line above the buttons explains why the only way to order it up is to go alone.
   - **Starter puzzles are ordinary hands.** The 28 loner puzzles moved to the seasoned level, leaving 51 starter puzzles, and the puzzle generator now does the same for future runs.
83. **Usability fixes 4 to 12:**
   - **Screen readers follow the game.** A hidden announcer reads out each call, each card played (for example "West played the Jack of Hearts"), who won the trick, and when it's your turn.
   - **Bigger buttons.** Back, the game menu, Calls, Last trick, the rules page's section buttons and the front page's About link are all at least 44 × 44.
   - **Bigger cards on phones:** your hand is about 20% larger. Six cards still fit on a small phone.
   - **Game length:** quick choices of 5, 10, 15 and 20, with + and − for anything else, instead of a slider.
   - **Saved-game warning** moved above the Start button.
   - **"How to play" in the game menu.** The rules open over the game; Back or the button at the bottom returns to it.
   - **Quiz feedback:** "Next hand" became "Next question", the button stays on screen however long the explanation is, and the note on how answers were measured folds away.
   - **Hand results name the players:** "You and Partner took 2 of 5 tricks: euchred." and "West and East score 2 points."
   - **The strategy guide** now links to the findings online instead of naming a file.
   - **Testing.** While testing, Claude found one more Back case: someone arriving by a link straight to the "Play against bots" page could leave the app with Back from the game. The game now always sits on top of the front page.
84. **The last four usability items, so all 16 are done:**
   - On Learn & improve, the two tracks shrink to compact tabs once one is chosen, so the list starts halfway up a phone screen.
   - The badge beside your seat says "You called" instead of "Called".
   - "Your first hand" has a proper page heading for screen readers.
   - The quiz titles are shorter ("What would you play?"), with a small gold "Starter" label.
85. **"Going alone" for newcomers** (Alex's idea). Alex pointed out that beginners met dropping in the quizzes and the practice game before anything explained it. The pieces were scattered across the rules page. Claude built one page, now step 4 of New to Euchre:
   - **What dropping is.**
   - **Why it's worth it:** the scoring, with a lone march or a lone defender's euchre worth 4 instead of 2.
   - **The four times you can drop,** each with a small picture of the table: calling alone, Up and Down, taking over from your partner, and defending alone.
   - **Two reminders:** a dropped dealer doesn't pick up, and only the dealer may go alone when the Benny is turned up.
   - **The guide's rules of thumb** for when to do it.

   Every rule was checked against EUCHRE_RULES.md, and Alex approved the wording before it went live.
86. **Starter quiz questions on dropping** (Alex asked for them after the Going alone page). "Would you call?" only asked about calling trumps; nothing asked about the decisions after the call. A new generator measures those spots the same way as the other calling questions: bots bid a random deal until someone has an after-call turn, the hidden cards are redealt 300 ways (keeping only deals that fit the calls so far), and both choices are played out. It covers seven situations: defending alone (against two makers, or a loner), taking over a partner's loner or lone defence, the dealer taking over Up and Down, answering a lone defender, and dropping a partner who called.
   - **108 questions**, 92 of them at starter level, where the measured answer is clear-cut and matches the guide's rule of thumb.
   - Hands where going alone wouldn't tempt anyone (one low trump, say) were left out, because the answer would be obvious.
   - **Every starter round now includes two of them:** one "defend alone?" (the after-call choice that is often a yes) and one of the others (almost always "let your partner play").
   - They also form a new weak-spots topic, so a player can practise them on their own.
   - The results agreed with the guide almost everywhere. The few exceptions, such as 3 trumps including the Benny that still did better defending with a partner, went to the seasoned level.
87. **A thorough review of the card play and the learning content** (CARD_PLAY_REVIEW.md), the second of Alex's three priorities. Instead of reading the bots' rules by eye, Claude wrote an audit script that plays thousands of hands and checks every card against each card-play rule in the guide. It found:
   - **The Medium bot keeps 12 of the 17 card-play rules checked without a single slip over 20,000 hands, and a 13th 99% of the time.** That bot gives the coach's hints and the hand review's "guide's move".
   - **The exception is the makers' opening lead:** the bot often cashes an off-suit Ace, which the guide says not to do. A new test settled which is right. Across 150 real positions the difference was tiny: 0.04 points a hand in the guide's favour with strong play, none at all with simple play. Switching the bot to the guide's lead made it very slightly weaker (49.3% of 200,000 games). So it's about the app teaching one consistent message, not a costly mistake.
   - **The app sometimes contradicts itself.** The hand review marks the guide's own card "Costly" on about one card in seven, with "The guide: play that card" shown right beside it and no explanation. The coach's advice on defending alone uses a different rule from the guide and the new dropping questions.
   - **The starter puzzles have no makers' opening leads**, the first card of half of all hands.
   - **The rules quiz is accurate** (all 39 answers checked against the house rules), and "Your first hand" teaches sound play.

   9 findings, ranked, with a suggested order of fixes.
88. **The first two card-play fixes:**
   - **The hand review no longer tells you off for following the guide.** When your move was the guide's move but this exact position favoured another choice, it's marked "The guide's move" in gold, not "Costly" in red. A note explains that rules of thumb are averages, so now and then one position goes the other way. These aren't counted in "cost you points"; the summary mentions them separately. Before, this happened on about one card in seven.
   - **The coach's advice after the call now follows the guide's written rule**: defending alone, taking over, Up and Down, and dropping a partner who called. It's the same rule as the new dropping questions, and the coach quotes it. Before, the coach used the bot's internal strength score, which picked quite different hands for defending alone.
89. **The second batch of card-play fixes: the coach, the puzzles and the guide now say the same thing.**
   - **The makers' opening lead.** The coach now leads as the guide says: draw with the top trump, otherwise a low trump ("going fishing"), and keep the off-suit Ace for later. Its explanation says so, instead of "Cash your Ace while it can still win". The Medium opponents keep cashing the Ace, which suits their simpler play. The puzzles' "guide's rule of thumb" now uses the coach's card; 4 puzzles changed, all at the seasoned level.
   - **Later leads.** The guide says makers without the top trump shouldn't lead a trump that can be beaten, and makers against a lone defender should cash their last trump if it's the top one. The Medium bot now does both. 200,000 test games showed no change in its strength (50.1%, ±0.2%), so it now matches the guide at no cost.
   - **The guide's wording** on opening with an off-suit Ace is softened: it was never best on average, but the gap is small (0.05 to 0.3 points). The PDF was rebuilt.
   - **"Your first hand"** now points to the Going alone page.
   - **Checked by re-running the audit.** The coach's card play now keeps every card-play rule in the guide, apart from one rare loner case the guide doesn't cover. Fixing this turned up a slip: the coach's opening-lead rule had also been applied in loner hands, where the guide has different rules. It's now limited to four-handed hands, as Finding 8 tested.
90. **The third batch: more starter puzzles, and a fairer hand review.**
   - **29 new starter puzzles** for the leads the starter level was missing. A targeted run of the puzzle generator measured 360 positions; only the clear ones, where the guide's card is right, became starter puzzles. The starter level now has 80 puzzles:
     - makers' opening lead: 5 (there were none);
     - defenders' opening lead: 7 (was 3);
     - defenders' later leads: 12 (was 3);
     - following suit with your partner winning: 12 (was 1).
   - Opening leads are often too close to call (the cards score within a few hundredths of a point), which is why there are fewer of those.
   - **The hand review's card checks now use deals that fit the calls.** Before, it dealt the hidden cards at random, so the player who ordered up was no more likely than anyone else to hold trumps. Now it only uses deals where everyone would have called as they did, as the quizzes and puzzles already do. 98% of checks find enough such deals; the rest fall back to the old way.
   - **Still quick:** about 0.16 seconds a card on a laptop, the slowest 0.6 seconds, a little faster than before thanks to a small speed-up in how hidden cards are dealt.
91. **Its own address: propereuchre.com (30 Nov).** Registering a domain is Alex's job, so Claude talked through each screen from Alex's screenshots.
   - **Buying:** propereuchre.com and propereuchre.co.uk at Porkbun, with WHOIS privacy and auto-renew on and the extras left unticked.
   - **Pointing the .com at the site:** Render's Custom Domains page asked for two DNS records: an A record for the bare domain (216.24.57.1) and a CNAME for www (euchre-00mw.onrender.com). At Porkbun, Alex deleted the "parking" records a new domain comes with and added Render's two. Claude checked the records list before Alex clicked Verify; Porkbun's own email-forwarding and certificate records were left alone. Render verified it within minutes and issued the https certificate itself.
   - **Checked from outside:** https://propereuchre.com serves the site; www and plain http redirect to it.
   - **Link previews:** the page's canonical and link-preview (og:url, og:image) addresses changed to propereuchre.com, so links shared in WhatsApp or Facebook show the new name. The old euchre-00mw.onrender.com address still works.
   - **Forwarding the .co.uk took four goes**, each one caught by Claude checking the redirect from outside Alex's network:
     1. The first forward worked, but was "temporary" (302) and dropped the path, so propereuchre.co.uk/learn landed on the home page.
     2. Editing it to fix that removed the DNS records Porkbun's forwarding relies on, and the .co.uk stopped working altogether.
     3. Re-adding the forward brought it back, now permanent (301) and keeping the path, but the destination was mistyped (propereu**r**chre.com), a domain that doesn't exist.
     4. With the spelling fixed, every version of the .co.uk (with or without www, http or https) ends up on https://propereuchre.com.
   - **The lesson:** a domain change can look fine in the registrar's settings and still be broken, so test the real addresses after each change, from outside your own network (your own computer can remember a broken answer for a while).
92. **The card-play puzzles show the deal.** Alex pointed out that the puzzles only said who dealt in a line of text, which made it hard to get your bearings. Each puzzle now opens with the same green panel as the calling quiz: the turned-up card (and whether it was picked up or turned down), where you sit ("You are on the dealer's right"), and every call in order, round by round, including anyone who went alone or defended alone after the call.
93. **The game shows the deal.** Alex's point was really about the game against the bots: each hand began with the cards already in everyone's hands, so it was easy to miss who had dealt. Now each hand opens with the deal: starting on the dealer's left, packets of cards fly from the dealer to each player in turn, 3 then 2 the first time round and 2 then 3 the second, as dealt at the table. The table says "East deals", and only then is the upcard turned over and the calling begins. It takes about two seconds at normal speed (quicker on Fast, slower on Slow); a tap on the table skips it, and it's left out for anyone whose phone is set to reduce motion. The page's canonical and link-preview addresses changed to the new domain, so links shared in WhatsApp or Facebook show propereuchre.com.
94. **A softer deal, after Alex's feedback.** Alex found the first version too fast and abrupt, and suggested showing the dealer first, then dealing at a gentler pace. Claude made three playable mock-ups in the chat (spotlight then deal; a dealer button that passes; card by card) and Alex picked the dealer button. Alex then spotted that the cards seemed to come out of the dealer's own hand, and suggested the fix: the dealer's own cards wait on the table and are picked up at the end, and the upcard is turned in the middle. The deal now goes the way it's done at a real table:
   - a white "D" button slides from last hand's dealer to this hand's (the deal passes left), and the table says who deals;
   - the deck is set down on the table in front of the dealer, and every card comes off it, in packets of 3 then 2, starting on the dealer's left;
   - the dealer's own cards land on the table beside the deck, then the dealer picks them up;
   - the rest of the deck moves to the middle and the top card turns over as the upcard.
   The first deal you see takes about 6 seconds; later hands about 4, since by then the moving button is enough. Fast and Slow adjust it, a tap on the table skips it, and it's left out for anyone whose phone is set to reduce motion.
95. **"Picked it up", not "Pick it up".** Alex noticed that when the dealer took the upcard, their speech bubble said "Pick it up", as if they were telling themselves to. The others' calls read naturally ("Order it up" is said to the dealer), so only the dealer's changed: the bubble and the list of calls now say "Picked it up" (or "Picked it up, alone!"). The dealer's button still says "Pick it up", since that's an action you choose. Alex then asked for the hand review to match: when you were the dealer and took the upcard, the review now lists your move as "Picked it up" (the table of choices beneath it keeps "Pick it up", as one of the options you had).
96. **A slide deck of the whole build** (30 Nov). Alex asked to lock in the process so far before starting on the book. Claude turned this log into a 17-slide deck, made with the Slides artifact type on claude.ai and styled in the app's own colours (felt green, gold and cream):
   - **The story in four parts:** why and how (the problem, the rules-first plan); the foundations (rules, engine and bots, the 20 findings, the strategy guide); the app (going live, the rule gaps play turned up, Learn & improve, the two reviews, the logo, name and address, the small touches); and reflections (how we worked, the numbers, the lessons, what's next, including the book).
   - **Real screenshots:** the front page, a game during the calling, the deal on its way round, Learn & improve and a card-play puzzle, taken from the live site at phone size with a headless browser.
   - **Speaker notes** on every slide.
   - **Up-to-date numbers:** a commit count of 134 when it was made, about 13,100 lines of code, 114 tests, 274 calling questions, 215 card-play puzzles, and roughly 25 million simulated hands (about 9 million deals in the strategy experiments plus some 2 million whole games testing bot rules, not counting the Monte Carlo bot's look-ahead). The "At a glance" table above was refreshed to match.
97. **The next project: a book.** Alex decided to write *Proper Euchre*, a book sold on Amazon only, as a print-on-demand paperback and a Kindle ebook, by Alex Brown. Claude advised thanking Claude in a "How this book was made" note rather than listing it as co-author, and declaring the AI-generated content to Amazon when publishing. Claude then drafted a detailed outline (BOOK_OUTLINE.md):
   - **Four parts:** Welcome to the table (why Euchre, a sourced history); How to play (your first hand, the league rules, etiquette, other ways to play); Playing well (ten strategy chapters built on Findings 1 to 19, each with essentials for beginners and more for seasoned players); and Practise (about 60 puzzles, answers at the back).
   - **Back matter:** a jargon buster, a quick-reference page to photocopy, a score sheet, sources, and an index.
   - **About 60,000 words**, with 80 to 100 card diagrams drawn from the game engine and designed to work in black and white and on a Kindle.
   - **Questions for Alex,** starting with the league's rulings on misplays (reneges, misdeals, playing out of turn), which the rules document doesn't cover yet.
98. **Alex's answers on the outline** (draft 2 of BOOK_OUTLINE.md):
   - **No formal penalties for mistakes:** players spot them and put them right, and a misdeal is redealt. The etiquette chapter says so, and mentions the stricter penalties other groups play.
   - **Other ways to play becomes a wider survey:** two- and three-handed games, bid Euchre and other named variants, Euchre's cousins and a comparison table, each checked against reliable sources. The book grows to about 65,000 words.
   - **Subtitle:** *Proper Euchre: The Cornish pub game, played well*.
   - **The cover** will be built around the chough-and-Benny logo. Alex will research the league's own history and write the dedication. Photos of a league night are dropped.
99. **The sample chapter: Chapter 4, The rules** (30 Nov). Before writing the whole book, Claude made one chapter as finished paperback pages, to settle the look:
   - **14 pages at 6 x 9 inches**, black and white: a book typeface for the text (EB Garamond), a clean one for headings, tables and diagram labels (Nunito Sans), running heads and page numbers on alternating sides, and a wider inside margin, as Amazon asks.
   - **Eight diagrams**, drawn by code that uses the game engine itself, so the card rankings and who wins the trick can't be wrong: the pack, the trump ladder, the plain suits, the two Bowers, the deal, a flowchart of how trumps are made, the four ways to drop your partner, and a worked trick. Red suits are drawn in outline and black ones solid, so they read without colour.
   - **How it's built:** chapters are written as plain text files with a few markers (headings, boxes, `{{diagram ...}}`); a short script turns them into a web page, then Microsoft Edge prints that to a PDF. No outside code libraries, the same as the app.
   - **Checked page by page:** Claude viewed every page and fixed what it found (a crowded flowchart, a clipped note, four drop diagrams that took a page each and became one 2 x 2 grid, a quotation mark curled the wrong way). Every rule in the chapter was checked against the house rules.
   - **A private home.** Amazon's KDP Select (Kindle Unlimited) wants the ebook to be available only on Amazon, so the book's text doesn't go in this public repository. It lives in its own private repository, in the book/ folder, which this one ignores. The outline stays public here.

## Phase 17: A stronger Hard bot (2 Dec)

100. **The Hard bot reads the calls.** With the book on hold, Alex made the bots the first priority: "The quality of this app is highly dependent on the quality of the bot play." Alex had noticed the Hard bot sometimes going outside with a low card where it should have drawn trumps, and asked what the bots do before they play a card.
   - **How the Hard bot chooses a card:** it imagines 40 deals of the cards it can't see, consistent with everything it has seen (every card played, who couldn't follow suit, the upcard the dealer picked up). In each, it tries every card it could play and plays the hand out, then plays the card that scored best on average. It never sees anyone's cards.
   - **The gap Alex spotted:** the imagined deals ignored the calls. A real player knows the maker holds trumps and that players who passed are short of them; the bot shared the cards out at random. That makes drawing trumps look less useful than it is.
   - **The fix:** the bot now keeps only imagined deals in which everyone would have made the calls they actually made, as the hand review already did. Over 20,400 games against the old Hard bot, on the same deals with seats swapped, it **won 52.6% (±0.7%)**, and its makers led a trump on the first trick in **67%** of hands instead of 59%. It found enough deals that fit in 98% of its decisions; for the rest (unusual calls) it falls back to the old way. It thinks for about 14 thousandths of a second a card in the browser (at most 65), so it still feels instant.
   - **Two bugs found on the way:**
     - All the bots could make a different call with the same five cards held in a different order. A hand's strength is a sum of values like 0.3, and computers add decimals very slightly differently in a different order, which could tip a hand sitting exactly on a threshold. Bots now see their cards in a fixed order when calling, and the strength is rounded.
     - The hand review marked every discard as "your choice" and couldn't say which was best: it labelled all discards the same. Each discard now has its own label, so the review (and the practice game's coach) can tell them apart.
   - **Still to test:** more imagined deals per card, and playing out the imagined hands with the guide's own leads.

101. **New names for the bot levels:** Easy, Medium and Hard became **Beginner, Regular and League**. Alex suggested names that say who the bots play like; Claude suggested dropping "Fun" for the middle level (it doesn't say how strong the bots are, and undersells a bot that plays by the guide) and "play" from each label. The names changed everywhere they appear (the settings, the practice game, Play and review, the end of the guided hand), and League's description now says it reads the calls. Saved settings and games still load, as the app's internal names are unchanged.

102. **Alex reviews the calling quiz: two rules change (Finding 20).** The "Would you call?" quiz had 20 hands where the guide's rule of thumb and the simulator disagreed. Claude built Alex a private review page showing each hand (the seat, the cards, the upcard, the calls so far) with both answers, and Alex marked which he'd play at the table and why: the simulator's answer on 11, the guide's on 8, unsure on 1.
   - **What his verdicts pointed to:** three of the guide's rules, which Claude then re-tested on 240,000 deals, playing each matching hand both ways with the League bot's card play.
   - **Up and Down:** the guide said 4+ trumps only. Alex would call it with 3 strong trumps and an off-suit Ace. He was right: with 3 trumps and an off-suit Ace, Up and Down gains +0.11 to +0.42 a hand; without the Ace it loses. **New rule: 4+ trumps, or 3 and an off-suit Ace.**
   - **Going alone in round two:** the guide said 4+ trumps. Alex was right on most hands, and the numbers sharpened the rule: **4+ trumps including the Benny or a Bower, or 3 including two of them plus an off-suit Ace.**
   - **Two trumps in next:** Alex would pass where the guide names. The numbers backed the guide (from the dealer's left the two are level), so that rule stays.
   - **Into the app:** the guide, the coach and the quiz's "guide's view" follow the new rules, and so do the Regular and League bots' calls. Regular bots with the new rules beat the old ones in **50.4% of 200,000 games (±0.2%)**.
   - **Why it matters:** the expert's table sense caught two rules the simulator could improve, and the simulator showed which part of his instinct to keep. Each side checked the other.

103. **The League bot always draws with the best trump.** Alex asked whether the League bot, as a maker on lead holding the best trump still out, always leads it. It didn't: that lead was its starting choice, but it played another card whenever its 40 imagined deals scored that card higher. Claude tested making it a fixed rule.
   - **The result:** over 20,400 games on the same deals, the League bot with the fixed rule won **50.2% (±0.7%)**, no measurable difference. The bot already led the best trump 92% of the time the rule applied (93% on the opening lead), and the other leads weren't costing it games.
   - **The decision:** Alex chose the fixed rule anyway. It costs nothing, matches what a good league player expects, and makes the League bot a predictable partner: not drawing with the best trump looks like a mistake at the table, even when it isn't.
   - **Against a lone defender:** the makers don't draw trumps there (Finding 13), so the rule leaves that out, which Alex liked. At his request it does cover the guide's one exception: cash your last trump when it's the best one still out. Too rare a spot to measure; it's there so the League bot always plays as the guide says.
   - **A lesson on long runs:** the test ran overnight on a laptop on battery, which Windows slowed to a crawl. It finished quickly once plugged in. Long experiments now need the power cable, and should report progress as they go.

104. **The quiz accepts the league's answer.** On 8 of the quiz hands in Alex's review, he backed the guide's rule of thumb over the simulator's answer. Those hands now count the guide's answer as right too.
   - **What you see:** choose the guide's answer on one of these hands and the quiz says "Right: league players back this one", names the simulator's choice, and still shows both views with the numbers. The table marks the answer "✔ league".
   - **One hand left out:** on one dealer hand (the Benny, K♥, A♣, K♠ and J♠, with the 10♥ turned up), accepting the guide's answer made every choice right, so there was nothing left to learn from it. The calling quiz now has 139 hands.
   - **Why:** the simulator is a strong guide but not the last word. Where an experienced league player disagrees and the gap is modest, marking the player wrong would teach the wrong lesson.

105. **How far apart the three bot levels are.** Alex asked how much better each level is. Claude played the app's bots, exactly as the app builds them, team against team on the same deals with seats swapped, in games to 10:

   | Match | Games | Stronger team wins | Points a hand ahead |
   |---|---:|---:|---:|
   | Regular v Beginner | 200,000 | **72%** (±0.2%) | +0.26 |
   | League v Regular | 12,000 | **62%** (±0.9%) | +0.15 |
   | League v Beginner | 12,000 | **80%** (±0.7%) | +0.38 |

   - **Each step up is a real step:** Regular beats Beginner in nearly 3 games of 4; League beats Regular in about 5 games of 8, and Beginner in 4 of 5.
   - **The gaps add up:** a quarter of a point a hand from Beginner to Regular, and another sixth from Regular to League. Most of a game's points come from the cards dealt, which is why even League bots lose 1 game in 5 to Beginners.
   - **In the app:** at Alex's request, the "Play against bots" screen has a short "How do the levels differ?" note under the level buttons: what each level does, and these results in plain words.

106. **Questions for the dealer in round two.** The calling quiz had **none** where you are the dealer, last to speak in round two: of 226 random spots only one reached that turn, because it needs seven passes in a row, and it was too close to call. So the "Round two, the dealer last to speak" practice round was empty.
   - **A targeted run:** the generator gained a mode that always deals to the dealer's round-two turn. 150 spots, measured the same way as the rest (the hidden cards redealt up to 200 ways, each choice played out), in about 10 minutes on 10 cores.
   - **30 added:** 131 of the 150 were clear enough to use, so the bank takes 10 starter and 20 seasoned, with no more than 40% passes, so they don't crowd out the other seats. The 139 existing questions are unchanged. The calling quiz now has **169** hands.
   - **Something to test later:** on 4 of the 20 seasoned hands the simulator calls with only 2 trumps, one of them a Bower, plus outside Aces, where the guide says "pass with 2 and let it be thrown in". The guide's rule comes from the average of all 2-trump hands (Finding 2: −0.23); these are the strongest of them. The quiz shows both views, as it does for other disagreements.

107. **One for out: the review stops asking for loners.** Playing "Play and review", Alex needed one point, held a very strong hand, and rightly didn't go alone. The review marked it as a mistake. The guide's rule is clear (Finding 6): when you need 1 or 2, never go alone, because a plain call made with your partner already wins the game and going alone only adds the risk of a euchre. Two things had missed it:
   - **The review's arithmetic** counted a loner's 4 points in full. It now counts only the points that can still win the game: needing 1, a made hand, a march and a loner march are all worth 1; the same for the opponents. Away from the end of a game nothing changes. Near the end, the table says "counting only points that can still win the game".
   - **The coach's calling hint** (also shown in the review as "The guide") came from the written calling rules, which ignored the score. When your team needs 1 or 2 it now drops the loner, or advises against going or defending alone after the call, and says why. Up and Down is always alone, so it's left as it is. The bots already played this way.

108. **A word on bot speed.** At Alex's suggestion, the "Play against bots" screen has a line under the speed buttons: "Euchre is a fast game, but Normal speed gives the best experience on screen." At the pub you can watch every card land; on a screen, a moment to see each card helps.
109. **A button for games to 21.** At Alex's request, the game-length buttons on "Play against bots" now run 5, 10, 15, 20 and 21. A game to 21 was already possible with the + button, but now it's one tap away. The five buttons still fit on a phone.
110. **A slider for the game's length.** Alex thought five highlighted buttons gave some lengths too much weight, so they and the − and + buttons became one slider, from 5 ("a short practice game") to 21, with the chosen length shown above it ("Game to 15 points"). A line underneath says league games are usually to 10, 15 or 20. The slider is green, or gold in dark mode where green is hard to see, and arrow keys move it a point at a time.
111. **Games to 21 are a league length too.** Alex asked where "League games are usually to 10, 15 or 20" came from. It came from the house rules written at the start, not from any league's rules, and Alex knew one league plays to 21. A web search found the St Austell and District Euchre League's rules: each pair plays three games of 21 points. The hint now says "10, 15, 20 or 21", and so do the house rules (EUCHRE_RULES.md) and the strategy guide's note on end-of-game play.
112. **Three new slides on the technical side** (4 Dec). The deck from step 96 now has 20 slides. After "The experiments" come:
   - **How the simulations worked:** deal, branch, play out, repeat, and what the results fed.
   - **The kit, and four kinds of simulation:** one laptop and Node.js, with no outside libraries; Monte Carlo sampling, rejection sampling, perfect-information Monte Carlo (the League bot) and tournaments.
   - **Did we use machine learning?** Not inside the app: no model was trained. The findings are measured by simulation, the Beginner and Regular bots are hand-written rules tuned to match league play, and the League bot is a search. Machine learning came in through the building: Claude, a large language model, wrote the code and ran the experiments with Alex.

   Alex also has a 12-page technical write-up of the whole build as a PDF, kept outside the repository; its section 7 covers the same machine-learning question in more detail.
113. **From rules to algorithm** (4 Dec). Alex asked whether writing the rules and then the engine counted as developing an algorithm. Partly: the house rules were the *specification* (a card game's rules are nearly an algorithm already, and writing them down settled the edge cases), the engine was the *implementation*, and the genuinely new algorithms came after, in the strategy: the bots' rules, paired comparisons, reading the calls and the League bot's search. A new slide after the engine slide (the deck now has 21) and a new part at the start of the PDF's section 4 explain this.
114. **The cards come from the deck.** At Alex's suggestion, the deck set down in front of the dealer is now a real stack of all 25 cards, drawn a fraction of a pixel apart so it looks as thick as a deck. Before the deal it's given a riffle shuffle: it splits into two halves along the dealer's own left and right, so it never covers their seat, and the halves spring back together a card at a time. Each card is then taken off the top, shrinking as it flies to its player, so the deck gets thinner until the 5 left over go to the middle. The shuffle adds about a second to the first deal and half a second to later ones; tapping the table still skips it all, and it's still left out when the phone is set to reduce motion.
115. **League defenders stop leading trump** (9 Dec, Finding 21). Alex noticed the League bot's defenders sometimes open with a trump, and asked whether its 40 imagined deals look only at the trick. They don't: each is played to the end of the hand and the hand's points counted. But as a defender on the opening lead it did lead a trump about 1 time in 5 (22.8% of 44,419 leads), which the guide says not to do. Three tests:
   - **Whole games:** with a rule against it, the League bot won 49.8% (±0.7%) of 20,400 games, no measurable difference. Alex asked whether the defenders usually losing the hand anyway affects the test: it doesn't bias it, but such leads come up only about half a hand per game, so the test could only have seen about half a point per lead.
   - **Hand by hand:** each time the bot was about to lead a trump from defence, both leads were played out on the real cards. The trump lead cost **0.07 points (±0.03)**, and **0.15 with the Benny or the Right Bower**.
   - **Alex's exception:** a lone low trump when the maker plays straight after you, with the other defender still to come. It cost **0.09 (±0.04)**, the same as elsewhere (0.11), so no exception.

   The League bot now never opens with a trump from defence while holding another suit, and the guide's defenders' lead section gains the two new lines. A test checks the rule.
116. **Why a maker leads low with trumps left.** Alex noticed makers who had already led a couple of trumps then leading a low off-suit card while still holding trumps. That's the guide's later leads (Finding 14): the bots keep drawing only while their highest trump is the best one still out; otherwise they cash an off-suit winner, or else lead low off-suit, so a defender who wants the trick has to spend their higher trump on it. With one trump that can be beaten this is 0.09 better than leading the trump; with two or more it's a toss-up. The guide only said "don't lead a trump that can be beaten", so it now says what to lead instead and why, in the later-leads section and on the one-page summary.
117. **Counting visitors** (10 Dec). Alex wanted to see how many people use the site and which pages they open. After comparing options, we chose GoatCounter: free for a non-commercial site, no cookies (so no cookie banner), and nothing personal kept. Alex created the account; the app counts each page (play, the guide, each quiz) as its own page view, only on the live site, and the About page now says what is and isn't recorded.
118. **Benchmarks for the statistics page** (11 Dec). Alex asked whether players could be compared with a benchmark, such as how often they call. Two ways went into the plan: your overall rates next to the League bots' (which need about 100 hands before they mean much), and, as the centrepiece, each of your calls and passes checked against what the League bot would have done with the same cards, which is fair from the first game.
119. **A mock-up before any code** (11 Dec). Before building the statistics page, Claude sketched it as two phone screens: the main "Your record" page (games, your calls checked against the League bot, your rates beside the bots') and the list of hands behind one kind of difference. Alex approved it as drawn; it's saved as STATS_MOCKUP.html and the plan now describes the page section by section. Sketching first costs minutes and settles the layout before hours of building.
120. **"Your record": the statistics page** (11 Dec). Built from the approved mock-up and reached from the front page. Every finished game against the bots is kept in the browser (about 1.5 KB a game; guided practice isn't counted), with a line for each hand. Each time you call or pass, the app also works out what the League bot would have done with the same cards, seat and score; the League bot calls by fixed rules, so this is instant. Where you differ, the hand is kept: the page groups them ("Passed a calling hand: 10, mostly as dealer in round one"), and each group opens the hands themselves, with your cards, both calls and the guide's reason. Below that, your rates sit beside League bots': 4,000 games of League bots playing each other gave the benchmarks (they call on 25% of hands, are euchred on 19% of their calls, euchre 19% of the other side's calls and march 29% of their loners, Up and Down included). Rates are flagged until there are enough hands to compare.
121. **From the end of a game to your record** (11 Dec). The end-of-game screen now says how your calls went that game ("Your calls this game: 11 of 12 matched the League bot's") and has a "See your record" button. Back from the record goes to the front page, as it does from "Change settings".
122. **Explaining the record on the About page** (11 Dec). Alex asked for the statistics to be explained where players look for how the app works. The About page now has a "Your record" section: what's kept, the two ways your play is compared (each call checked against the League bot, and your rates beside League bots'), that the League bot is a guide rather than the last word, and that the record is private: kept only on the device, never sent anywhere, seen by nobody else.
123. **The About page gets the same header as the rest** (11 Dec). Like the rules, the guide and Learn & improve, About now opens with the green banner and the chough ("Built for our pub league"), instead of the app icon inside the feedback card.
124. **And Your record too** (11 Dec). The record page gets the same green banner ("How your game is going"). Checking it with a one-game record also caught "Only 1 hands so far", now "1 hand".
125. **Play again from your record** (11 Dec). Alex noticed that after "See your record" at the end of a game, the only way back to a game was through the front page. The record page now has a "Play a game" button under the tiles, opening the game settings.
126. **Smarter links on the front page** (11 Dec). Alex found the two plain links under the main cards ("How to play: our rules", "Your record") dull. They're now a pair of smaller white tiles side by side, each with a green icon (a book, a bar chart), a short title ("Our rules", "Your record") and a line under it: still clearly secondary to the two big cards, but in the same style.
127. **Getting into Google** (13 Dec). Alex set up Google Search Console for propereuchre.com and chose the HTML-tag check: Google gives a code, the site carries it in a hidden tag, and Google reads it to confirm the site is Alex's. The tag is now on every page. Next: submit the front page for indexing. Only the front page can be indexed for now, because the inner pages use # addresses.
128. **Helping Google find and describe the site** (13 Dec). A sitemap (sitemap.xml, listing the front page) to submit in Search Console, a robots.txt saying every page may be indexed and where the sitemap is, and a browser-tab title people might actually search for: "Proper Euchre: play and learn Cornish pub Euchre" rather than just the name.
129. **The chough beside our Google result** (13 Dec). propereuchre.com is now in Google (a `site:` search shows it, with our description). But it showed a plain globe where the site's icon goes: the site only offered its icon as an SVG, which Google doesn't always use, and had no favicon.ico. It now also offers the 192px PNG app icon and a favicon.ico (48, 32 and 16px) made from the same picture, so Google, and older browsers, can show the chough.
130. **Found by search engines, and a lost record** (13 Dec). Search Console confirmed Google had already indexed the front page on its own ("URL is on Google"), and GoatCounter had already shown a visitor arriving from DuckDuckGo, which mostly uses Bing's results. Alex verified the site and submitted the sitemap; a `site:propereuchre.com` search shows it with our description. Two small lessons on the way: Search Console's "URL not in property" means the address inspected must match the property exactly (with https://, without www), and Google keeps showing the old title and icon until it next reads the page. Alex also found their record empty. Nothing in the app deletes it except "Clear my record", which asks first; the record is kept in the browser played in, so a different browser, device or window, or the browser clearing site data, starts afresh. That's the price of keeping it private. A backup-and-restore button was offered and parked for now.
131. **A description Google shows in full** (14 Dec). Google picked up the new title within a day, but cut the 177-character description off after "quizzes,". Alex chose a 137-character version from three options: "Euchre by Cornish pub-league rules: the Benny, Up and Down, defending alone. Play the bots, then learn with quizzes and a strategy guide." It keeps all three house rules and "Cornish pub-league" near the start, the phrase Google matched in bold.
132. **The strategy guide gets its own address for search** (14 Dec). Alex wanted the guide, the site's most distinctive content (unique and data-driven), to draw players in from search. But Google couldn't see it: to a search engine, propereuchre.com/#guide is just the front page, and the guide's text only appears once the app has run. Now every build also makes **propereuchre.com/guide/**, a plain page made from the same STRATEGY_GUIDE.md (still one text to keep up to date), styled like the app. It has its own search title ("Euchre Strategy Guide: When to Call, Go Alone and Lead") and description, a contents list linking to every section, a "Who this guide is for" opening for searchers (tested by simulation, written for Cornish rules, which advice should carry over to standard Euchre), buttons into the app at the top and bottom ("Play against bots", "Quizzes and puzzles"), and a hidden note telling search engines it's an article about Euchre. The front page's footer links to it, and it's in the sitemap. The guide inside the app is unchanged.
133. **And the rules too** (14 Dec). The same for the house rules: **propereuchre.com/rules/**, for searches like "Cornish Euchre rules" or "Euchre with a Joker". Unlike the guide, the rules are written in the app's own code, so the build renders that same rules page to plain HTML, with links in place of the app's buttons and a "Try it out" box at the end (play the bots, learn the rules, read the strategy guide). One source, so the page and the app can't drift apart. Search title: "How to Play Cornish Euchre: Rules with the Benny (Joker)"; description: "Euchre rules the Cornish pub-league way: 25 cards with the Joker (the Benny) as top trump, Up and Down, defending alone, scoring and terms." The guide page's rules links now point here, and it's in the sitemap.
134. **The slide deck brought up to date, for executives** (16 Dec). Alex will present the deck to executives who want to learn how to build a project with Claude Code, so it was updated to 14 December and reshaped for them. It now has 26 slides:
   - **New:** "The short version" up front (one owner and Claude Code; live in 15 days, its own address by day 19, found on Google by day 32; 21 findings; 131 tests; the owner's time went on decisions, not code); "Expert and simulator checked each other" (Finding 20, the League bot reading the calls, Finding 21); "Measuring the site, and each player's game" (GoatCounter, the mock-up first, Your record); "Getting found on Google" (Search Console, the icon and description, /guide/ and /rules/).
   - **Moved:** the four technical slides (from rules to algorithm, how the simulations work, the kit, machine learning) go to an appendix after "What's next", behind an "Under the bonnet" divider, so the main story stays on how the build was led.
   - **Refreshed:** the cover's dates; the bot level names; 21 findings; the real, shuffled deck; who held the accounts; the numbers (181 commits, 16,300 lines, 131 tests, 304 calling questions, 22 working days out of 33); two new lessons (let the expert and the evidence challenge each other; ask for a mock-up first); and "What's next".
   - **Approved and exported** (16 Dec). Alex reviewed the deck and exported it from the deck's own Share › Export, as `appbuildingprocess.pptx` in the project folder: all 26 slides with their speaker notes, the logo and the five phone screenshots. (Claude can see claude.ai pages in its browser pane but can't click on them, so the export was Alex's click.) PowerPoint files are now in `.gitignore`, so the deck stays on Alex's computer and off the public repository.
135. **What people search for: "go under"** (18 Dec). Search Console's first Queries list showed going alone as the main theme, plus "euchre go under" and "what does go under mean in euchre", which nothing on the site answered. Alex guessed it meant letting a trick go to your partner (our term for that is "let it go"), and asked Claude to check elsewhere. Elsewhere, "going under" is a farmer's-hand swap: a player with a very weak hand trades low cards for the undealt kitty cards. So it went into the rules file's "Other variants (not used in these rules)" list, next to the farmer's-hand redeal, rather than as a league term. That list was only in the rules file, though, not on /rules/, so the rules page (and the app's rules screen, which is the same code) gained a short last section, **"Played differently elsewhere"**: stick the dealer, the farmer's hand and going under, bigger decks, other ways to handle a turned-up Benny, and two- or three-player versions. Each is marked as not ours, so the page answers those searches without blurring our house rules.
136. **"Your first hand": a first lead that teaches the right thing** (20 Dec). The coach tells you to lead the J♦ (the Left Bower) as the makers. Alex questioned it: the Benny and the Right Bower are unseen, so why not fish with the 9♥, or cash the A♠? A new experiment (`engine/experiments/first-hand-lead.ts`) dealt the 20 unseen cards at random 20,000 times, kept only deals where the others would have passed as in the script, and played the hand out from each opening lead. The J♦ was the best lead, as the strategy guide says (Finding 8): the A♥ about level, the 9♥ 0.05 behind, the A♠ 0.08 and the 10♣ 0.10, with Regular bots; and the same order with 3,000 deals played by League bots (J♦ 0.99 points a hand, A♥ level, 9♥ 0.04 behind, A♠ and 10♣ 0.13 behind, and the A♠ lead euchred 10.5% of the time against 7.1%). So the advice stayed. But in the scripted hand the J♦ lost to the Benny and dragged the partner's Right Bower down with it, so a beginner's first lead looked like a mistake. Two changes, Alex's call: West and the partner swap the Q♠ and the Q♥, so the first lead still loses to the Benny but pulls East's only trump too while the partner keeps the Right Bower; and the coach now says up front that the lead might lose this trick, and why that's fine. At Alex's request it also names the other ways good players lead here, fishing with the 9♥ or cashing the A♠, with what each is for and how they did in the simulation. The rest of the hand was re-scripted: the partner's Right Bower wins trick 3, the 10♣ is thrown on the partner's A♦, and the 9♥ trumps the A♣ with nobody left to over-trump. The team now takes 4 tricks, not 3. The app's test plays the whole script through the rules engine.
137. **Two more pages for search: /learn/ and /going-alone/** (20 Dec). Alex wanted the learning material found from search too, like the guide and the rules. The quizzes, puzzles and practice games are interactive, so search engines can't read them, but three parts are plain writing. **propereuchre.com/learn/** ("Learn Euchre: A Beginner's Guide, Step by Step") puts together "Why Euchre?" (the Whist comparison and the history), "Your first hand" written out move by move from its script, with each trick and the coach's notes (a worked example few Euchre sites have), and the "New to Euchre" track as links into the app. Its title says "learn" rather than "how to play", so it doesn't compete with /rules/. **propereuchre.com/going-alone/** ("Going Alone in Euchre: When to Drop Your Partner") is the app's Going alone page, because going alone was six of the first ten searches in Search Console. Both are made from the app's own code on every build, like /rules/, so the pages and the app can't drift apart. The front page's footer now links all four pages (Learn Euchre, Rules, Going alone, Strategy guide), which makes them easy to share and tells search engines they matter. The rules page's "Try it out" box now links to /learn/, and all five pages are in the sitemap. Alex then requested indexing for both new pages in Search Console and resubmitted the sitemap; Google read it the same day: Success, 5 pages discovered. Within days, a site: search showed all five pages in Google with their own titles and the logo; for /learn/ and /going-alone/, as for the guide, Google chose each page's opening lines as the snippet.
138. **Ordering up helps the dealer** (20 Dec). At Alex's request, the calling step of "Your first hand" now explains what ordering up does: the dealer adds the turned-up card to their hand and throws away the card they want least, so they gain a trump and can shape their hand (for example, dropping a lone card in a suit so they can trump it later). Here the dealer is an opponent, so ordering up would hand them that help, one more reason to pass with a lone J♦. The same words appear on propereuchre.com/learn/, which is built from the same script.
139. **Why "next" is a good call** (20 Dec). Alex pointed out that the round-two step said naming next (hearts, after the 10♦ was turned down) was "a good call for your team" without saying why. It now explains: the dealer could have picked up the diamond and didn't, which hints their team is short of red cards, so they're less likely to hold good hearts either; and in the simulations, next was worth about 0.4 points more than the same cards in a suit of the other colour (strategy guide, Findings 2 and 10). Also on /learn/.
140. **Two paragraphs for the opening lead** (20 Dec). The coach's opening-lead advice had grown long, so at Alex's request the alternatives (fishing, cashing the A♠, and how they did in the simulations) now start a second paragraph, "Some players would do it differently…". The coach's words can now hold paragraphs wherever a blank line is written, in the app and on /learn/.
141. **Saying only what you can know** (20 Dec). After trick 1, the coach said East "had to give up their trump", which implies you know East held only one. Alex asked for "a trump"; for the same reason, "the opponents' trumps are spent" became "two of the opponents' trumps are spent".
142. **Saying up front what the first hand leaves out** (20 Dec). Alex noted that "Your first hand" keeps things simple and never shows a loner. The welcome step now says so: "This hand keeps things simple: everyone plays with their partner, and our house specials, like going alone and Up and Down, come later." The last step already points to the Going alone page. A second example hand showing a loner was suggested as a later option, not built.
143. **"The Benny (the Joker)"** (20 Dec). In the step that explains the trump order, the coach now says "The Benny (the Joker) is always the highest card", so newcomers who skipped the welcome step still know which card it is.
144. **Reading the cards: why the partner's Ace is safe** (20 Dec). On trick 4, the coach told you to throw the 10♣ because your partner's A♦ "is winning". At Alex's request it now explains how you know it will win: only West plays after you, and West has no trumps left, because they couldn't follow suit when you led the A♥.
145. **East deals this hand, not every hand** (20 Dec). "East is the dealer" could read as a fixed seat, Alex noted. It now says "East is the dealer for this hand; the deal passes to the left after every hand", as in the house rules.
146. **Are the deals fair?** (21 Dec). Alex felt that East and West were dealt better hands, and that they passed on their own deal far more than the bots did. A new check (`engine/experiments/deal-fairness.ts`) dealt 2.4 million hands exactly as the app does. Every seat dealt 25.00% of hands and held the Benny, Jacks and Aces at the expected rates, and 57.0% of hands had 3+ trumps in their best suit for every seat, to within 0.06%. The deals are fair. A first explanation, that the bots pick up as dealer far more readily than the guide's rule, turned out to be overstated (it compared all deals with only the 3-trump part of the rule; see step 147): when everyone passes round to the dealer, the bots pick up 63% of the time and the guide's rule 59%. So most of what Alex noticed is likely ordinary luck, and the fact that you see your own weak hands every time but the opponents' hands only when they call.
147. **When the bots and the guide disagree as dealer** (21 Dec). A new experiment (`engine/experiments/dealer-pickup-gap.ts`) took every dealer decision, after three passes, where the bot would pick up but the guide says pass (about 9% of them), and played each out both ways. Overall, the bots' extra pick-ups cost them about 0.3 points (Regular bots, 31,000 cases) to 0.4 (League bots, 7,600 cases) each time. Almost all of that is one hand: **the Benny plus one other trump**, where picking up cost 0.5 to 1.2 points with either bot. The guide's "with the Benny and only 2 trumps, pass" is right, and the bots get it wrong. The other way round: **the Right Bower + 1 with three outside suits**, which the guide says to pass (a case it hadn't tested), picking up scored +0.3 to +0.6 with Regular bots; too few cases came up with League bots to say. Two possible follow-ups, not yet done: stop the bots picking up with the Benny + 1, and test the Right Bower + 1 case properly before changing the guide.
148. **Your last card plays itself** (21 Dec). On the fifth trick there's no choice to make, so, at Alex's request, your last card now plays itself after the usual short pause instead of waiting for a tap. It isn't counted as a decision in the practice game's coach tally. This applies to every game against the bots (including the guided practice game and "Play and review"); "Your first hand" is unchanged, because its last trick is the lesson on trumping in.
149. **Finding 22: don't be afraid of being euchred** (21 Dec). Alex's observation from the table: new players call cautiously for fear of being euchred (Alex did too), which lets the other side call more. A new experiment (`engine/experiments/cautious-calling.ts`) set a cautious team of bots, needing about a trump's worth more strength before calling, against the normal bots over 20,000 games. The cautious team was euchred less when it called (14% of calls against 21%), but the other side made trump in 64% of hands to its 35%, and it won only 46% of games (44% if more cautious still). The strategy guide gained a section before round one, "Don't be afraid of being euchred", and a line in its Surprises; it appears in the app's guide and on propereuchre.com/guide/, which are built from the same text.
150. **The rules page says "Cornish Euchre" first** (22 Dec). Search Console's positions showed most searches finding the site on Google's page 5 or lower, but "cornish card game" at 9 and "benny euchre" at 31, where fewer sites compete (very few searches so far, so only a hint). The page at /rules/ is now headed "How to play Cornish Euchre" and opens "Euchre as it's played in Cornwall's pubs: 25 cards, with the Joker, called the Benny, as the top trump." The rules inside the app keep their own heading.
151. **Could it go in Apple's App Store?** (24 Dec, looked into; nothing built or decided). The view: good enough, but not yet. For it: the Cornish rules, tested strategy and the teaching. Against: many Euchre apps already there (at least one lists the Benny), and too few outside players have tried this one. Apple wants more than a repackaged website, so approval isn't certain. The route would be: league players test it from an iPhone's Home Screen, then the Apple Developer Program ($99 a year), a Capacitor wrapper working offline, a cloud Mac build, the store listing and privacy answers, a TestFlight beta, and review. Suggested first step: 5 to 10 league players for a few weeks.
152. **Should the makers lead their best outside card?** (26 Dec). Alex noticed the bots calling trump, drawing once or twice, then leading a weak outside card such as a 9. A new experiment (`engine/experiments/outside-lead.ts`) played those leads out both ways: 600,000 hands with Regular bots, 32,000 with League bots. With an Ace, Alex is right: leading it beats leading the lowest card by 0.17 to 0.19 points. Regular bots always do; League bots led lower 12% of the time, and in four-handed hands that cost about 0.09 (±0.06) each time. With no card that's sure to be the highest left in its suit, best or lowest made almost no difference. A loner is the exception: with no sure card, leading the best scored about 0.28 more with Regular bots; League bots showed a similar gain (0.19 ±0.14) when they led below their best. No bots changed yet.
153. **Two outside-lead rules for the bots, tested** (26 Dec). (1) League bots: when the makers go outside after the first trick holding an Ace, with nobody playing alone, they lead the Ace. (2) Both levels: a loner going outside leads a card that's sure to be the highest left in its suit, else their best. Hand by hand, on fresh deals: the loner rule gained 0.30 points (±0.03) for Regular bots without a sure card, about once in 550 hands; over 64,000 League hands, the Ace gained 0.07 (±0.04) over the lower card the bot chose, about once in 27 hands. Over whole games neither shows: Regular 49.98% (±0.13) of 600,000 games, League 49.9% (±0.7) of 20,000. So they cost nothing and the bots play more as good players do. Both are built with a test (`outside-lead-games.ts`, `test/callFit.test.ts`), and, with Alex's go-ahead, switched on in the app. The practice game's coach follows the Regular bots' rules, so its advice to a loner changes to match.
154. **Never trump your partner's outside Ace?** (26 Dec). Alex's rule: leave it, unless you hold only trumps; and Alex had seen the bots break it. Finding 8 backed the general rule; a new experiment (`engine/experiments/trump-partners-ace.ts`) tested the Ace alone. Over 277,000 decisions with Regular bots, letting it go was better by 0.25 points, on both sides and wherever you sit. League bots trumped it in 17% of cases (1,883 of 11,304), losing 0.12 (±0.05) each time; Regular bots never do. The one possible exception: an opponent still to play is known to be out of the suit. Even there letting it go is better on average (makers +0.08, defenders +0.23), but in the 67 cases where the League bot chose to trump, it looked right to (about 0.25 better, a small sample). No bots changed yet.
155. **The League bot gets Alex's Ace rule, tested** (26 Dec). It never trumps its partner's winning outside Ace unless it holds only trumps; if an opponent still to play is known to be out of the suit, it judges for itself. Checked first in hands with somebody alone: leaving the Ace is better there too (+0.32 against a loner, +0.26 against a lone defender). Over 20,000 whole games (`engine/experiments/partners-ace-games.ts`) the bots with the rule won 50.2% (±0.7) against those without: no cost, and any gain is too small to see. Built with an automatic test and, with Alex's go-ahead, switched on in the app.
156. **A lost record, and a warning** (27 Dec). Alex's record disappeared on an iPhone. The app hadn't cleared it: Alex had deleted the Home Screen icon and added it again to get the latest version, and deleting the icon deletes everything the app saved with it. The Home Screen app opens the live site, so updates arrive by themselves. Your record now says so at the bottom of the page. (Reworded the same day at Alex's request, as "Updates arrive by themselves" meant nothing to anyone else.) Saving and loading a copy of the record stays parked.
157. **"Your first loner", a second coached hand** (27 Dec). The first of the new coached hands agreed on 24 December. You deal and pick up the A♠, for the league rule's own loner: three big trumps (Benny, Right Bower, Ace) and one outside suit with its Ace. The hand was tested before it was written (`engine/experiments/loner-hand.ts`): your cards kept, everyone else's re-dealt 100,000 times with Regular bots and 1,600 with League bots. Alone scored +3.3 points a hand against +1.7 with a partner, took all five tricks 78 to 79% of the time, and was euchred less than 2% of the time. Leading the A♥ before drawing trumps cut all five tricks to 30 to 37%; keeping the stray 9♦ cut them to 5 to 7%. Alex approved the coach's wording before it was built. It sits straight after "Going alone" in Learn, and is written out trick by trick on propereuchre.com/going-alone/, from the same script. "Your first hand" and the new one now share one screen and one replay engine (`app/src/learn/coachedHand.ts`), so the next coached hands need only a script. Playing it through at phone size found one fault, now fixed: the six cards held at the discard ran off the edges of the screen.
158. **"Your second loner", for a player who isn't the dealer** (27 Dec). Alex pointed out that the first loner is really a dealer's hand and should say so, with another example for the other seats. The first is now "Your first loner: as the dealer", and says why dealing helps (you add the turned-up card and throw one away). The second has you on the dealer's left: everyone passes round one, then you name hearts alone with the Benny, Right Bower, Q♥, 9♥ and the A♠. Four candidates were tested (`engine/experiments/loner-hand-nondealer.ts`); this one was re-dealt 30,000 times with Regular bots and 1,620 with League bots. Alone scored +3.7 points against +1.9 with a partner, and took all five tricks 91% of the time either way; cashing the A♠ first cut that to 67 to 70%. Its lesson is counting trumps: after two leads all 8 are accounted for. Alex approved the wording first. Both hands are in Learn and written out on /going-alone/.
159. **"Defending alone", the third going-alone hand** (27 Dec). Alex asked for it on the going alone page too. You deal, everyone passes round one, and West names hearts; with the J♥, A♥, 9♥ and two outside Aces, you drop your partner and euchre West and East for 4 points. Ten candidates were tried (`engine/experiments/defend-alone-hand.ts`). This one was re-dealt 20,000 times with Regular bots and 1,120 with League bots: alone scored +3.1 to +3.3 points against +1.7 with a partner, euchring the makers 82 to 86% of the time against 91%. Something to follow up: against League bots, three of the four hands with 3 trumps and fewer outside Aces euchred them only about 6 times in 10, for +0.3 to +0.5, and the fourth looked worse than keeping the partner (a small sample, 260 deals), so the guide's "3 trumps including a top trump" may be a little generous against strong players. Four trumps euchred them more than 9 times in 10. Alex approved the wording first. It's in Learn and written out on /going-alone/, which now shows all three.
160. **The going alone page's search description mentions the hands** (27 Dec). Alex asked whether the titles and descriptions should reflect the new examples. The description for /going-alone/ now says "with three example hands played trick by trick: as the dealer, as a non-dealer and defending alone". The titles stay, because the page already ranks around position 14 and a new title could move it either way. The /learn/ description already mentions its hand; it's due an update when the hand for defending with your partner is added.
161. **A mistake in Defending alone, found and fixed** (27 Dec). While testing the next hand, a bug turned up in the test helper that plays scripted cards: it skipped cards, so the trick 3 test behind Defending alone hadn't tested what it claimed (every lead seemed to work every time). The coach had been advising the A♠ and saying any lead would do. With the helper fixed, and a check added that the script is really followed, leading the J♥ first euchred the makers in all 6,600 re-deals, against 92% (Regular bots) and 88% (League) for the A♠ then the J♥, and about 80% for the A♥ first. The coach now leads the J♥ and explains why. The hand's other figures didn't use that helper and stand.

---

## How we worked: the pattern behind every step

- **Alex set the goal, the rules and the taste; Claude built, tested and explained.** Every rule question and every design choice went to Alex.
- **Small steps, each finished:** build → test → check it in the browser (phone size, dark mode) → commit → push → live in minutes.
- **Show, then refine:** most features took one or two rounds of Alex's screenshots and comments.
- **Evidence over opinion:** every strategy claim traces to a numbered finding, with how it was tested.
- **Plain language:** the guide, quizzes and coach explain *why*, not just *what*.

## Lessons for anyone building an app this way

1. Write the domain rules down first, with the expert, and treat them as the authority.
2. Get the core logic right and tested before any screens.
3. Calibrate simulations against real-world behaviour.
4. Measure the difference a choice makes on the same situation, not raw averages.
5. Put it in real users' hands early: playing it found two rule gaps the documents missed.
6. Use the expert's feedback on wording as much as on correctness.
7. Ship continuously: every change went live within minutes of being approved.

---

## Where we are now (27 Dec 2026)

**Done and live at https://propereuchre.com** (propereuchre.co.uk forwards to it)
- Solo play against Beginner, Regular and League bots, games of 5 to 21 points, resumable.
- Learn & improve: Why Euchre?, rules, Your first hand, Going alone, three coached going-alone hands (as the dealer, not the dealer, and defending alone), rules quiz, guided practice game, "Would you call?" (starter and seasoned, with Benny questions and questions on going alone after the call), "What would you play?" card-play puzzles (starter and seasoned), hand review after every hand ("Play and review" against the Hard bots), your weak spots by topic, the strategy guide and its one-page card.
- The strategy guide with 22 findings, as a document and a PDF. The newest, Finding 22, came from Alex's own experience: calling cautiously for fear of being euchred loses games, because the other side calls the hands you pass.

- Your record: every game against the bots kept in the browser, each call checked against the League bot, and your rates beside League bots' benchmarks.
- Logo, icons, the Benny card, About & feedback.
- Visitor counts with GoatCounter (no cookies), and the site verified and indexed in Google Search Console.
- Pages of their own for search: the strategy guide (/guide/), the rules (/rules/), a beginner's walkthrough (/learn/) and going alone (/going-alone/), made from the same text as the app on every build, each with its own search title and description, linked from the front page's footer, and all in the sitemap.
- First results from Search Console: all pages indexed with their own titles and the logo; the guide gets the most impressions. Searches so far are mostly about going alone, the Benny, scoring and "go under". "Go under" is now answered on /rules/ in a new last section, "Played differently elsewhere".
- Your first hand re-dealt so its opening trump lead shows why drawing works, with the coach naming the other leads (fishing, cashing the side Ace), tested on that exact hand; the coach now also explains what ordering up gives the dealer and why next is a good call, says only what the cards have shown (and how you know, as when the partner's Ace is safe), says up front that the hand keeps things simple, and that East deals only this hand.
- Checked at Alex's request: the deals are fair (2.4 million hands, every seat gets equally good cards). Where the bots and the guide disagree as dealer, the bots lose points, mostly by picking up with the Benny and one other trump.
- Your last card plays itself on the fifth trick.
- The bots' outside leads, from Alex's question: League bots lead an Ace when the makers go outside holding one, and a loner (Regular and League) leads their best outside card. Each lead scores slightly better; whole games are unchanged.
- League bots follow Alex's rule: never trump your partner's winning outside Ace, unless you hold only trumps (or an opponent still to play is known to be out of the suit, when the bot judges for itself). They used to trump it 17% of the time, losing about 0.12 points each time.
- Your record warns that deleting the Home Screen icon deletes the record, and that the app always opens the latest version (Alex lost an iPhone record this way).
- Search positions (22 Dec): 132 impressions and the first click, on the guide. Most general searches find the site on page 5 or lower; "cornish card game" (9) and "benny euchre" (31) do best, so /rules/ is now headed "How to play Cornish Euchre".

**Waiting on Alex**
- A review of BIDDING_QUIZ_REVIEW.md, the quiz questions where the guide and the simulator disagree. Possible re-tests flagged there: Up and Down with 3 trumps; round-two loners with 3 strong trumps.

## Next steps

1. **More coached hands in Learn (agreed 24 Dec, next up):** short walkthroughs like Your first hand. Three going-alone hands are built: as the dealer, not the dealer, and defending alone (steps 157 to 159); next is defending with your partner (leaving their outside Ace alone), then perhaps the Benny turned up and Up and Down. Each hand is found and tested first, and Alex sees the coach's wording before it's built. Other ideas for later: practise your own mistakes, and a hand of the day.
2. **Play with others online (after that):** private rooms with a code or link, nicknames, no accounts, and bots in empty seats; then covering for players who drop out; then extras such as rematches and league nights. Needs a small server that shows each player only their own cards; hosting prices to check first.
3. **The bots as dealer (from step 147, left for now):** stop them picking up with the Benny and one other trump, tested over whole games first; and test the Right Bower + 1 with three outside suits properly before changing the guide's "pass".
4. **Defending alone, retested with League bots (from step 159):** does 3 trumps with a top trump still pay without two outside Aces?
5. **The Hard bot, further tests:** more imagined deals per card, and the guide's leads in the imagined play; each goes live only if it wins more games.
6. **Search:** (all 5 pages indexed with titles and logo) check the Queries list with positions in early to mid January, watching the Cornish and Benny searches; ask Cornish sites (the league, pubs) for links; import the site into Bing Webmaster Tools (covers Bing, DuckDuckGo and Yahoo); share the guide's address in the league's group or on a Euchre forum, since links from other sites help ranking most.
7. **Your record, backup and restore (parked):** a button to save the record as a file and load it back, on the same or another device.
8. **Player reviews (paused, for a later version):** built and hidden; switching on needs a free Supabase project (app/supabase/reviews.sql) and two settings.
9. **Spread the word in the league:** gather feedback through the About page, and keep testing new strategy ideas players bring.
10. **The book (on hold, 2 Dec):** the outline and a finished sample chapter (Chapter 4, The rules) are done, in a private repository. When it restarts: Alex reviews the chapter's wording, then the page breaks are tightened, then the next chapters are written.
11. **Apple's App Store (an idea, not decided):** first, 5 to 10 league players try it for a few weeks; go further only if they keep playing or ask for an app (step 151).

---

## A suggested slide outline

1. **Title:** Building Proper Euchre with AI: from pub rules to a live app in 12 days
2. **The problem:** a Cornish pub game with its own rules, and no app that plays them or teaches them
3. **The approach:** rules → engine → simulate → strategy guide → app
4. **Rules first:** writing the house rules with the expert
5. **The engine and bots:** a complete, tested game; bots tuned to play like the league
6. **Asking the computer:** same-hand experiments, 20 findings (one example: the Benny loner table)
7. **The guide:** numbers turned into table-ready advice, with reasons
8. **The app goes live:** solo play, deployed in a day; a day of fixes from real play
9. **Real use finds real gaps:** two rule fixes, two new findings
10. **Teaching:** first hand, coached practice game, calling quizzes and card-play puzzles with "two views", hand review
11. **Brand:** the chough on the Joker, the name Proper Euchre, and its own address, propereuchre.com
12. **How we worked:** the build → test → check → ship loop; who did what
13. **By the numbers:** 142 commits, 13,100 lines, 117 tests, 20 findings, 19 days
14. **Lessons**
15. **What's next:** multiplayer, a name
