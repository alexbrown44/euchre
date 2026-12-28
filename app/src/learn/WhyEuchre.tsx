/** @jsxRuntime automatic */
// (The note above: the build config also compiles this file, for propereuchre.com/learn/, and needs telling.)
// "Why Euchre?": the first stop for newcomers. Why it's worth learning, how it compares with Whist
// (the trick-taking game most British players already know), and a few lines of history, with a link to propereuchre.com/history/.

const COMPARE: { what: string; whist: string; euchre: string }[] = [
  { what: 'The pack', whist: '52 cards', euchre: '25: the Nine to the Ace of each suit, plus the Benny (the Joker)' },
  { what: 'Your hand', whist: '13 cards', euchre: '5 cards' },
  { what: 'Trumps', whist: 'Decided for you: the last card dealt, or each suit in turn at a whist drive', euchre: 'Chosen by the players. The team that calls trumps must then make 3 tricks' },
  { what: 'Top trumps', whist: 'The Ace', euchre: 'The Benny, then the Jack of trumps, then the other Jack of the same colour' },
  { what: 'Scoring', whist: 'Every trick over six', euchre: 'Take 3 of the 5 tricks. Fail, and you\'re "euchred": the other team scores 2' },
  { what: 'Playing alone', whist: 'Never', euchre: 'A strong hand can go alone for extra points, and in our league a defender can too' },
];

export function WhyEuchre({ onBack, onGo }: { onBack: () => void; onGo: (route: string) => void }) {
  return (
    <main className="rules why">
      <header className="rules-bar">
        <button type="button" className="btn btn-small rules-back" onClick={onBack} aria-label="Back">
          ←
        </button>
        <h1>Why Euchre?</h1>
      </header>

      <section className="learn-hero">
        <div>
          <h2>A quick game with a lot in it</h2>
          <p>Five cards each, a partner across the table, and a hand over in a few minutes.</p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>

      <WhyEuchreContent />


      <button type="button" className="btn btn-primary why-next" onClick={() => onGo('rules')}>
        Learn the rules ›
      </button>
    </main>
  );
}

/** The body of "Why Euchre?", shared with the page of its own, propereuchre.com/learn/. */
export function WhyEuchreContent() {
  return (
    <>
      <section>
        <h2>Why learn it?</h2>
        <ul className="why-list">
          <li>
            <strong>It's quick.</strong> With five cards each, a hand takes a few minutes and a whole game fits round a pint.
          </li>
          <li>
            <strong>You play with a partner.</strong> You sit opposite each other, and working out what your partner holds is half the fun.
          </li>
          <li>
            <strong>Easy to learn, hard to master.</strong> The rules take ten minutes. Knowing when to call trumps, and when to go alone, takes
            a lot longer.
          </li>
          <li>
            <strong>It's alive and local.</strong> Cornwall and Devon have pub leagues, and this app plays by our Cornish league's rules.
          </li>
        </ul>
      </section>

      <section>
        <h2>If you know Whist…</h2>
        <p>
          …you already know the heart of it: four players in two partnerships, follow suit if you can, the highest card wins the trick, and
          trumps beat the other suits. Here&apos;s what&apos;s different.
        </p>
        <div className="rules-table-wrap">
          <table className="rules-table why-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">What</span>
                </th>
                <th scope="col">Whist</th>
                <th scope="col">Euchre</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((r) => (
                <tr key={r.what}>
                  <th scope="row">{r.what}</th>
                  <td>{r.whist}</td>
                  <td>{r.euchre}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="why-history">
        <p>
          <strong>A little history.</strong> Euchre most likely comes from Jucker, an old card game from Alsace. It was being played in America
          by 1810, and the Joker was invented for it. How it reached Cornwall is still a mystery.{' '}
          <a href="/history/">Read the full history</a>, with fact and folklore kept apart.
        </p>
      </section>
    </>
  );
}
