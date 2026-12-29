/** @jsxRuntime automatic */
// (The note above: the build config also compiles this file, for propereuchre.com/going-alone/, and needs telling.)
// "Going alone": dropping your partner, for newcomers. When you can drop, and why you'd want to.
// Every rule here follows EUCHRE_RULES.md ("Going alone", "Making trump", "Scoring"); the advice
// follows the strategy guide's one-page card.

import type { ReactNode } from 'react';
import { TRACKS } from './Learn.tsx';
import { KindIcon, KindLine } from './LearnKind.tsx';
import { isDone } from './progress.ts';

/** The coached hands on going alone, and where each is written out on propereuchre.com/going-alone/. */
export const ALONE_HANDS: Record<string, string> = {
  'first-loner': 'a-loner-hand',
  'second-loner': 'a-loner-hand-not-the-dealer',
  'defending-alone': 'defending-alone-hand',
};

/** Those hands to play with the coach, titled and described as they are on Learn & improve. */
function CoachedHands({ page, onGo }: { page: boolean; onGo: (route: string) => void }) {
  return (
    <section>
      <h2>Try it with the coach</h2>
      <p>
        Three real deals to play, with the coach explaining each step.
        {page && ' You can also read each one, trick by trick, further down this page.'}
      </p>
      <ol className="learn-items">
        {TRACKS.new.items
          .filter((it) => it.route! in ALONE_HANDS)
          .map((it, i) => {
            const card = (
              <>
                <KindIcon kind={it.kind} />
                <span className="learn-item-text">
                  <KindLine kind={it.kind} step={i + 1} />
                  <span className="mode-title">{it.title}</span>
                  <span className="mode-blurb">{it.blurb}</span>
                  {!page && isDone(it.lesson!) && <span className="learn-best">Done</span>}
                </span>
                <span className="learn-go" aria-hidden="true">›</span>
              </>
            );
            return (
              <li key={it.route}>
                {page ? (
                  <>
                    <a className="learn-item" href={`/#${it.route}`}>{card}</a>
                    <a className="ga-read" href={`#${ALONE_HANDS[it.route!]}`}>Or read it step by step</a>
                  </>
                ) : (
                  <button type="button" className="learn-item" onClick={() => onGo(it.route!)}>{card}</button>
                )}
              </li>
            );
          })}
      </ol>
    </section>
  );
}

type Seat = 'You' | 'Partner' | 'Left' | 'Right';

/** A small picture of the table: who plays alone, who sits out. */
function TableDiagram({ alone, out, dealer, caller, caption }: { alone: Seat[]; out: Seat[]; dealer?: Seat; caller: Seat; caption: string }) {
  const seat = (s: Seat, pos: string) => (
    <div className={`ga-seat ga-${pos} ${out.includes(s) ? 'ga-out' : ''} ${alone.includes(s) ? 'ga-alone' : ''}`}>
      <span className="ga-name">{s === 'Left' ? 'Opponent' : s === 'Right' ? 'Opponent' : s}</span>
      {dealer === s && <span className="ga-tag">dealer</span>}
      {caller === s && <span className="ga-tag ga-tag-called">called</span>}
      {alone.includes(s) && <span className="ga-tag ga-tag-alone">alone</span>}
      {out.includes(s) && <span className="ga-tag">sits out</span>}
    </div>
  );
  return (
    <figure className="ga-table">
      <div className="ga-felt" aria-hidden="true">
        {seat('Partner', 'top')}
        {seat('Left', 'left')}
        {seat('Right', 'right')}
        {seat('You', 'bottom')}
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/**
 * `page`: rendered as propereuchre.com/going-alone/, a page of its own for search engines
 * (scripts/going-alone-page.tsx), with links in place of the app's buttons and the three
 * coached hands written out (`walkthrough`).
 */
export function GoingAlone({ onBack, onGo, page = false, walkthrough }: { onBack: () => void; onGo: (route: string) => void; page?: boolean; walkthrough?: ReactNode }) {
  return (
    <main className="rules why going-alone">
      {!page && (
        <header className="rules-bar">
          <button type="button" className="btn btn-small rules-back" onClick={onBack} aria-label="Back">
            ←
          </button>
          <h1>Going alone</h1>
        </header>
      )}

      <section className="learn-hero">
        <div>
          <h1>Going alone in Euchre</h1>
          <p>When you can play a hand on your own, and why it&apos;s worth the risk.</p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>

      <section>
        <h2>What dropping means</h2>
        <p>
          You tell your partner to lay their cards face down and sit out the hand. You then play your five cards alone against both
          opponents. At the table you just say <strong>&ldquo;Drop.&rdquo;</strong>
        </p>
        <p>Your partner&apos;s cards don&apos;t come back into play, so drop only with a hand that can do the job on its own.</p>
      </section>

      <CoachedHands page={page} onGo={onGo} />

      <section>
        <h2>Why do it? The points</h2>
        <p>Going alone doubles the prize for the best result. If it goes wrong, the penalty is the usual one, but without your partner it&apos;s more likely.</p>
        <div className="rules-table-wrap">
          <table className="rules-table why-table">
            <thead>
              <tr>
                <th scope="col">If your side made trumps…</th>
                <th scope="col">With partner</th>
                <th scope="col">Alone</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Take all 5 tricks</th>
                <td>2 points</td>
                <td>
                  <strong>4 points</strong>
                </td>
              </tr>
              <tr>
                <th scope="row">Take 3 or 4</th>
                <td>1 point</td>
                <td>1 point</td>
              </tr>
              <tr>
                <th scope="row">Take fewer than 3 (euchred)</th>
                <td>They score 2</td>
                <td>They score 2</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="rules-table-wrap">
          <table className="rules-table why-table">
            <thead>
              <tr>
                <th scope="col">If you&apos;re defending…</th>
                <th scope="col">With partner</th>
                <th scope="col">Alone</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Euchre the makers</th>
                <td>2 points</td>
                <td>
                  <strong>4 points</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          So going alone only pays when you <strong>take all five tricks</strong>, or <strong>euchre the makers</strong> on your own. Take
          three or four alone and you score just the usual 1.
        </p>
      </section>

      <section>
        <h2>The four times you can drop</h2>
        <p className="hint">
          The golden rule for the last two: once trumps are made, the call carries on round the table. Anyone who hasn&apos;t spoken yet
          this round still gets a turn, but only to go alone or pass.
        </p>

        <ol className="ga-cases">
          <li>
            <h3>You call trumps and go alone</h3>
            <p>
              Say it as one call, at the moment you make trumps: &ldquo;Pick it up, I&apos;m going alone&rdquo; or &ldquo;Spades,
              alone&rdquo;. You can&apos;t decide later, once the dealer has picked up or the first card is led.
            </p>
            <TableDiagram alone={['You']} out={['Partner']} caller="You" caption="You call and play alone; your partner sits out." />
          </li>
          <li>
            <h3>Up and Down</h3>
            <p>
              If you&apos;re the <strong>dealer&apos;s partner</strong>, ordering up in round one is <strong>always</strong> a loner: the
              suit goes up, and the dealer goes down (is dropped). The dealer can take over instead: they pick up the card, play alone,
              and you sit out.
            </p>
            <TableDiagram alone={['You']} out={['Partner']} dealer="Partner" caller="You" caption="You call Up and Down; the dealer, your partner, sits out." />
          </li>
          <li>
            <h3>Taking over from your partner</h3>
            <p>
              Your partner calls trumps (alone or not), and you haven&apos;t spoken yet this round. You may drop them and play alone
              yourself, in the trumps they chose.
            </p>
            <TableDiagram alone={['You']} out={['Partner']} caller="Partner" caption="Your partner called, but you take over; they sit out." />
          </li>
          <li>
            <h3>Defending alone</h3>
            <p>
              The other side calls trumps, and you haven&apos;t spoken yet this round. You may drop your partner and defend alone, whether
              the makers are playing as two or one. Euchre them and you score 4.
            </p>
            <TableDiagram alone={['You']} out={['Partner']} caller="Left" caption="An opponent called; you defend alone against them." />
          </li>
        </ol>

        <div className="rules-key">
          <h2>Two things to remember</h2>
          <ul>
            <li>
              <strong>A dropped dealer doesn&apos;t pick up</strong> the turned-up card. It stays in the kitty.
            </li>
            <li>
              <strong>If the Benny is turned up</strong>, only the dealer may go alone.
            </li>
          </ul>
        </div>
      </section>

      <section>
        <h2>When should you?</h2>
        <p>Simple rules of thumb from the strategy guide, tested over thousands of simulated hands:</p>
        <ul className="why-list">
          <li>
            <strong>Calling alone:</strong> with 5 trumps, or 4 including two of the top three (the Benny and the two Jacks of the trump
            colour). As dealer, the league rule is 3 big trumps (the top three and the Ace of trumps) plus an Ace in another suit.
          </li>
          <li>
            <strong>Up and Down:</strong> with 4 or more trumps, or 3 and an Ace in another suit.
          </li>
          <li>
            <strong>Defending alone:</strong> with 3 trumps, if two are top trumps, or one is and you have an outside Ace. Against a loner, you need two
            top trumps.
          </li>
          <li>
            <strong>Taking over from your partner:</strong> almost never. They called on a strong hand. (The one exception: the dealer can
            take over Up and Down with 4 trumps after picking up.)
          </li>
        </ul>
      </section>

      {walkthrough}

      {page ? (
        <section className="rules-key guide-intro">
          <h2>Try it out</h2>
          <p>
            For the evidence behind these rules of thumb, and how to play a loner hand, see the{' '}
            <a href="/guide/#6-loner-hands">strategy guide&apos;s loner section</a>. For the full rules, see{' '}
            <a href="/rules/#r-alone">our house rules</a>.
          </p>
          <div className="guide-page-actions">
            <a className="btn btn-primary" href="/#new-game">Play against bots</a>
            <a className="btn" href="/#quiz/bidding">Would you call? Quiz</a>
          </div>
        </section>
      ) : (
        <div className="ga-next">
          <button type="button" className="btn btn-primary" onClick={() => onGo('guide/6-loner-hands')}>
            Read more in the strategy guide ›
          </button>
          <button type="button" className="btn" onClick={() => onGo('learn')}>
            Back to Learn &amp; improve
          </button>
        </div>
      )}
    </main>
  );
}
