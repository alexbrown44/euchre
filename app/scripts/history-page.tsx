/** @jsxRuntime automatic */
// "The history of Euchre" as a page of its own, propereuchre.com/history/. Made at build time (see
// vite.config.ts). Every claim carries a label (fact, likely, speculation or unlikely) and links to its
// source; the sources are listed again at the end, saying which ones we read in the original.
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PAGE_FOOTER, pageShell } from './page-shell.ts';

export const HISTORY_URL = 'https://propereuchre.com/history/';
export const HISTORY_TITLE = 'The History of Euchre: Fact, Theory and Folklore';
export const HISTORY_DESCRIPTION =
  'Where Euchre came from, how it gave us the Joker, and how it may have reached Cornwall. Facts and folklore kept apart, with every source linked.';

/** Every outside source, by key. `read`: we read the original text itself, not only an account of it. */
export const SOURCES = {
  savage: { url: 'https://archive.org/details/savage03piomgoog', name: 'The Savage, by "Piomingo" (Philadelphia, 1810), page 153', read: true },
  green: { url: 'https://archive.org/details/exposureofartsmi00gree', name: 'J. H. Green, An Exposure of the Arts and Miseries of Gambling (written 1843; 1847 edition)', read: true },
  cowell: { url: 'https://archive.org/details/thirtyyearspasse00cowe', name: 'Joe Cowell, Thirty Years Passed Among the Players in England and America (1844)', read: true },
  law: { url: 'https://archive.org/details/lawandpracticeg00meehgoog', name: 'The Law and Practice of the Game of Euchre (Philadelphia, 1862)', read: true },
  hoyle64: { url: 'https://archive.org/details/americanhoyleorg00dick', name: 'The American Hoyle (New York, 1864), page 57', read: true },
  hoyle68: { url: 'https://archive.org/details/modernpockethoy00dickgoog', name: 'The Modern Pocket Hoyle (New York, 1868), pages 94 and 198', read: true },
  foster: { url: 'https://archive.org/details/callaceeuchre00fost', name: 'R. F. Foster, Call-Ace Euchre (1905)', read: true },
  britannica: { url: 'https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Euchre', name: 'Encyclopaedia Britannica, "Euchre" (1911)', read: true },
  tyson: { url: 'https://archive.org/details/arcticexperience00blakrich', name: 'Arctic Experiences, with Captain George Tyson\'s account of the Polaris expedition (New York, 1874)', read: true },
  twain: { url: 'https://www.gutenberg.org/ebooks/3177', name: 'Mark Twain, Roughing It (1872)', read: true },
  harte: { url: 'https://www.gutenberg.org/ebooks/2507', name: 'Bret Harte, Complete Poetical Works, "Plain Language from Truthful James" (1870)', read: true },
  galop: { url: 'https://www.loc.gov/item/2023857308/', name: 'Library of Congress, "Progressive euchre galop", sheet music (1885)' },
  sleeper: { url: 'https://newspapers.library.wales/view/4462892/4462897/20', name: 'North Wales Chronicle, 7 October 1854, "A Novel Expedient"', read: true },
  stake: { url: 'https://newspapers.library.wales/view/4350821/4350827/40', name: 'The Welshman, 11 May 1860, "A Large Stake"', read: true },
  picket: { url: 'https://newspapers.library.wales/view/4352297/4352300/13', name: 'The Welshman, 2 October 1863, "Campaigning in Tennessee"', read: true },
  sharper: { url: 'https://newspapers.library.wales/view/3081408/3081410/7', name: 'Illustrated Usk Observer, 28 January 1865, "Card Sharping in Railway Carriages"', read: true },
  parlett: { url: 'https://www.parlettgames.uk/histocs/euchre.html', name: 'David Parlett, "Euchre", Historic Card Games (first published in The Playing-Card, 2007)' },
  pagat: { url: 'https://www.pagat.com/euchre/euchre.html', name: 'John McLeod, "Euchre", Pagat.com' },
  jucker: { url: 'https://en.wikipedia.org/wiki/Jucker_(card_game)', name: 'Wikipedia, "Jucker (card game)"' },
  wiki: { url: 'https://en.wikipedia.org/wiki/Euchre', name: 'Wikipedia, "Euchre"' },
  whist: { url: 'https://en.wikipedia.org/wiki/Whist', name: 'Wikipedia, "Whist"' },
  heathen: { url: 'https://en.wikipedia.org/wiki/The_Heathen_Chinee', name: 'Wikipedia, "The Heathen Chinee"' },
  jokers: { url: 'https://www.amusedbyjokersami.com/2024/09/investigating-great-invention-of-1800s.html', name: 'Amused by Jokers Am I, "Investigating a Great Invention of the 1800s: The Joker" (2024)' },
  wintle: { url: 'https://www.collectorsweekly.com/articles/guest-column-the-evolution-history-and-imagery-of-playing-cards/', name: 'Simon Wintle, "The Evolution, History, and Imagery of Playing Cards", Collectors Weekly (2008)' },
  fivehundred: { url: 'https://en.wikipedia.org/wiki/500_(card_game)', name: 'Wikipedia, "500 (card game)"' },
  awl: { url: 'https://www.theawl.com/2015/06/the-peoples-card-game/', name: '"The People\'s Card Game", The Awl (2015)' },
  prison: { url: 'https://www.dartmoor-prison.co.uk/dartmoor-prison-museum-news-detail.php?relID=79&pageNum_rsSummaries=0', name: 'Dartmoor Prison Museum, "Napoleonic Prisoners of War at Dartmoor Prison"' },
  heritage: { url: 'https://4score.org/node/9147', name: '"The Paradox of Dartmoor Prison" (1975)' },
  exeter: { url: 'https://www.exeter.ac.uk/research/centres/ics/research/cornish-diaspora/wisconsin/', name: 'University of Exeter, "The Cornish in South West Wisconsin"' },
  mining: { url: 'https://www.cornishmining.org.uk/about/mining-in-cornwall-and-west-devon/mining-around-the-globe/cornish-mining-in-north-america', name: 'Cornish Mining World Heritage Site, "Cornish Mining in North America"' },
  deacon: { url: 'https://bernarddeacon.com/demography/the-great-emigration/', name: 'Bernard Deacon, "The Great Emigration"' },
  culture: { url: 'https://en.wikipedia.org/wiki/Culture_of_Cornwall', name: 'Wikipedia, "Culture of Cornwall"' },
  navy: { url: 'https://en.wikipedia.org/wiki/Customs_and_traditions_of_the_Royal_Navy', name: 'Wikipedia, "Customs and traditions of the Royal Navy"' },
  cassell: { url: 'https://archive.org/details/cassellsbookofin00cassrich', name: 'Cassell\'s Book of In-Door Amusements, Card Games, and Fireside Fun (London, about 1881), page 120', read: true },
  frere: { url: 'https://archive.org/details/hoylesgamesconta00frer', name: 'Thomas Frere, Hoyle\'s Games (Boston, 1875 edition), pages 167 and 168', read: true },
  shellgame: { url: 'https://listserv.linguistlist.org/pipermail/ads-l/2003-September/033896.html', name: 'George Thompson, notes on “joker”, American Dialect Society mailing list (2003), quoting the New York Herald, 8 February 1846' },
  doesticks: { url: 'https://archive.org/details/doestickswhathes00doesrich', name: 'Doesticks: What He Says (New York, 1855), page 271', read: true },
  neill: { url: 'https://web.archive.org/web/20250814110254/https://hobbylark.com/The-History-of-the-Joker-Card', name: 'Phil R. Neill, "The History of the Joker Card", HobbyLark (updated 2022; archived copy)' },
  gambiter: { url: 'https://gambiter.com/cards/Euchre_game_variations.html', name: 'Gambiter, "Euchre game variations"' },
  grose: { url: 'https://www.gutenberg.org/ebooks/5402', name: '1811 Dictionary of the Vulgar Tongue, based on Francis Grose', read: true },
  greens: { url: 'https://greensdictofslang.com/search/basic?q=benny', name: 'Green\'s Dictionary of Slang, "benny"' },
  penn: { url: 'https://en.wiktionary.org/wiki/penn', name: 'Wiktionary, "penn" (Cornish)' },
  kernewek: { url: 'https://en.wikipedia.org/wiki/Cornish_language', name: 'Wikipedia, "Cornish language"' },
  guernsey: { url: 'https://guernseydonkey.com/euchre-guernseys-card-game', name: 'Guernsey Donkey, "Euchre: Guernsey\'s Card Game" (2019)' },
  beachboys: { url: 'https://guernseypress.com/news/2021/10/22/euchre-team-plays-final-hand-after-50-years', name: 'Guernsey Press, "Euchre team plays final hand after 50 years" (2021)' },
  yarmouth: { url: 'https://www.itv.com/news/anglia/2016-02-29/the-traditional-great-yarmouth-card-game-that-could-die-out', name: 'ITV News Anglia, on Euchre in Great Yarmouth (2016)' },
} satisfies Record<string, { url: string; name: string; read?: boolean }>;

type SourceKey = keyof typeof SOURCES;

/** A link to a source. */
function S({ k, children }: { k: SourceKey; children: ReactNode }) {
  return <a href={SOURCES[k].url}>{children}</a>;
}

const LABELS = {
  fact: ['Fact', 'A document from the time, or a solid record, shows it.'],
  likely: ['Likely', 'There’s good evidence, but no proof.'],
  speculation: ['Speculation', 'It could be true, but we found no evidence that settles it.'],
  unlikely: ['Unlikely', 'The evidence we found points the other way.'],
} as const;
type Label = keyof typeof LABELS;

const Tag = ({ is }: { is: Label }) => <span className={`h-tag h-${is}`}>{LABELS[is][0]}</span>;

/** One claim with its label. */
function Claim({ is, title, children }: { is: Label; title: string; children: ReactNode }) {
  return (
    <div className={`h-claim h-edge-${is}`}>
      <h3>
        <Tag is={is} /> {title}
      </h3>
      {children}
    </div>
  );
}

const TOC: [string, string][] = [
  ['h-short', 'The short version'],
  ['h-before', 'Before Euchre'],
  ['h-america', 'America'],
  ['h-name', 'The name'],
  ['h-stories', 'The golden age'],
  ['h-joker', 'The Joker and the Benny'],
  ['h-miners', 'Did the Cornish take it to America?'],
  ['h-cornwall', 'How it reached Cornwall'],
  ['h-elsewhere', 'Guernsey and beyond'],
  ['h-unknown', 'What we don’t know'],
  ['h-sources', 'Sources'],
];

const TIMELINE: [string, Label, ReactNode][] = [
  ['1792', 'fact', <>A German dictionary lists <em>Juckern</em>, a card game (<S k="jucker">Wikipedia</S>).</>],
  ['1810', 'fact', <>“Eucre” is named in <S k="savage">a book printed in Philadelphia</S>.</>],
  ['1829', 'fact', <>An actor learns “uker” on <S k="cowell">an American steamboat</S>.</>],
  ['1844', 'fact', <>The earliest rules known to survive are printed (<S k="wiki">Wikipedia</S>).</>],
  ['1850s', 'likely', <>American players add an extra top trump (<S k="parlett">Parlett</S>).</>],
  ['1865', 'fact', <>A traveller in England hears Euchre called <S k="sharper">a new game</S>.</>],
  ['1868', 'fact', <>A New York rule book prints <S k="hoyle68">“Euchre with the Joker”</S>.</>],
  ['1881', 'fact', <>A London book explains <S k="cassell">Euchre with a home-made Joker</S>.</>],
  ['1904', 'fact', <>Five Hundred, a game based on Euchre, <S k="fivehundred">goes on sale in America</S>.</>],
  ['1943', 'fact', <>Hundreds play in the open air in <S k="guernsey">occupied Guernsey</S>.</>],
];

function HistoryPage() {
  return (
    <main className="rules why guide-page learn-page history-page">
      <section className="learn-hero">
        <div>
          <h1>The history of Euchre</h1>
          <p>
            Steamboat gamblers, shipwrecked explorers, a game that gave the world the Joker, and a Cornish mystery nobody has solved.
          </p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>

      <p className="guide-intro">
        A lot of what&apos;s written about Euchre has been copied from one place to another without a source. So we went back to old books
        and newspapers where we could, and we&apos;ve labelled each main claim:
      </p>
      <dl className="h-key">
        {(Object.keys(LABELS) as Label[]).map((l) => (
          <div key={l}>
            <dt>
              <Tag is={l} />
            </dt>
            <dd>{LABELS[l][1]}</dd>
          </div>
        ))}
      </dl>

      <nav className="rules-toc" aria-label="Contents">
        {TOC.map(([id, name]) => (
          <a key={id} href={`#${id}`}>
            {name}
          </a>
        ))}
      </nav>

      <section id="h-short" className="rules-section">
        <h2>The short version</h2>
        <p>
          Euchre most likely grew out of Jucker, a card game from Alsace, on the border of France and Germany. It was being played in
          America by 1810, and by the 1860s it was one of the country&apos;s favourite games. American players added an extra card as the
          highest trump. That card became the Joker, and in Cornwall we call it the Benny.
        </p>
        <p>
          Nobody has shown how Euchre reached Cornwall. The popular stories involve prisoners of war and miners. We test them below.
        </p>
        <ol className="h-timeline">
          {TIMELINE.map(([year, is, text]) => (
            <li key={year}>
              <strong>{year}</strong>
              <span>
                {text} <Tag is={is} />
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section id="h-before" className="rules-section">
        <h2>Before Euchre: trumps, farmers and Jacks</h2>
        <Claim is="fact" title="Trumps are about 600 years old">
          <p>
            In Italy, perhaps as early as the 1420s, card makers added a fifth suit of picture cards called <em>trionfi</em>, or triumphs.
            That&apos;s where the word “trumps” comes from. Later, players found a cheaper way to do it: turn up a card, and make its suit the
            powerful one. We still do that at the start of every hand. The French game was called Triomphe. The English one was called Trump,
            and Archbishop Latimer mentioned it in a sermon in 1529. (<S k="parlett">David Parlett</S>)
          </p>
        </Claim>
        <Claim is="fact" title="Whist and Euchre are cousins">
          <p>
            English Trump, also called Ruff, led to Whist. Triomphe was a partnership game with five cards each, where you needed three tricks
            to win and got more for all five. That should sound familiar. (<S k="parlett">Parlett</S>, <S k="whist">Wikipedia on Whist</S>)
          </p>
        </Claim>
        <Claim is="likely" title="Euchre comes from Jucker">
          <p>
            Jucker, said “yooker”, was played in Alsace and the nearby Palatinate. A German dictionary listed it, as <em>Juckern</em>, in
            1792. The Jack was called the <em>Bauer</em>, which means farmer, and it beat the Ace. Winning every trick was a{' '}
            <em>Marsch</em>. Euchre has Bowers, and winning all five tricks is traditionally called a march. (<S k="jucker">Wikipedia on
            Jucker</S>)
          </p>
          <p>
            Parlett, a leading historian of card games, says the language alone leaves <S k="parlett">no doubt</S>. We say “likely” because no
            complete rules for Jucker have been found, so nobody can lay the two games side by side.
          </p>
        </Claim>
      </section>

      <section id="h-america" className="rules-section">
        <h2>America: gaming houses and steamboats</h2>
        <Claim is="fact" title="1810: the earliest mention we found">
          <p>
            <S k="savage">The Savage</S>, printed in Philadelphia, describes a busy gaming house. One table is playing loo and another whist.
            Others are at cribbage and “eucre”, while some noisy lads play all fours. The writer doesn&apos;t explain what eucre is, so readers
            may already have known.
          </p>
        </Claim>
        <Claim is="fact" title="1829: “the mysteries of uker”">
          <p>
            Joe Cowell, an English comic actor, travelled by river steamboat in 1829. In <S k="cowell">his memoirs</S>, published in 1844, he
            remembers being taught “uker” one night while others played poker at the next table. Later in the book, he jokes about holding a
            guarded Left Bower.
          </p>
        </Claim>
        <Claim is="fact" title="1843: a reformed gambler&apos;s warning">
          <p>
            Jonathan Green had been a professional gambler, and then wrote a book to expose the cheats. <S k="green">He says</S> eucre was much
            played, particularly in the south and west, though it wasn&apos;t in Hoyle, the standard book of card rules. He thought it all the
            more dangerous for being a parlour game. Young men learned it innocently at home, then met “gentlemen” on a steamboat who suggested
            playing for a quarter.
          </p>
        </Claim>
        <Claim is="fact" title="The first rule books">
          <p>
            The earliest rules known to survive are in Thomas Mathews&apos;s <em>The Whist Player&apos;s Hand-book</em>, printed in Philadelphia
            in 1844, according to <S k="wiki">Wikipedia</S>. (We haven&apos;t seen that book ourselves.) A small book only about Euchre followed
            in 1850. Some people say there was an earlier one in 1839, now lost. The <S k="law">1862 rule book</S> knew only of the one from
            1850.
          </p>
        </Claim>
        <Claim is="likely" title="German settlers brought it to Pennsylvania">
          <p>
            That was the <S k="law">usual belief in 1862</S>, and it fits: Pennsylvania had many German settlers, and the 1810 book was printed
            there. But it wasn&apos;t settled even then. Two years later, <S k="hoyle64">The American Hoyle</S> pointed out that Euchre was
            unknown in Germany, except where wandering Americans had taken it. It preferred a story of its own, about a farmer&apos;s daughter
            who came home from Philadelphia with a muddled memory of the French game Écarté. The book admitted that this was guesswork.
          </p>
        </Claim>
      </section>

      <section id="h-name" className="rules-section">
        <h2>Where does the name come from?</h2>
        <p>The spelling took decades to settle. Here are the main theories, and how they stand up.</p>
        <div className="rules-table-wrap">
          <table className="rules-table why-table">
            <thead>
              <tr>
                <th scope="col">Theory</th>
                <th scope="col">What we make of it</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Jucker</th>
                <td>
                  <Tag is="likely" /> An English speaker who heard “yooker” might well write “uker”. (<S k="parlett">Parlett</S>)
                </td>
              </tr>
              <tr>
                <th scope="row">Écarté</th>
                <td>
                  <Tag is="unlikely" /> A popular idea in the 1800s. Écarté is mainly a game for two, and Parlett dismisses the link in{' '}
                  <S k="parlett">strong terms</S>.
                </td>
              </tr>
              <tr>
                <th scope="row">Eureka!</th>
                <td>
                  <Tag is="unlikely" /> Supposedly shouted by defenders when they won their third trick. It began as a joke: the{' '}
                  <S k="law">1862 book</S> offers it “facetiously”. By 1905 it was being <S k="foster">repeated as a suggestion</S>.
                </td>
              </tr>
              <tr>
                <th scope="row">A joke</th>
                <td>
                  <Tag is="unlikely" /> The <S k="britannica">1911 Britannica</S> reports a link with the German <em>Jux</em>, a joke, because
                  the pack has a Joker. But the name is decades older than the card.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <Claim is="unlikely" title="Were the Bowers named after anchors?">
          <p>
            A ship&apos;s two main anchors, at the bow, are called bowers. So some people said sailors invented the game and put Jack, their own
            nickname, in command. It&apos;s a lovely idea, and it was already going round in <S k="law">1862</S>. The German <em>Bauer</em>{' '}
            explains the word better, because that&apos;s what the Jack was called in Jucker.
          </p>
        </Claim>
      </section>

      <section id="h-stories" className="rules-section">
        <h2>The golden age: Euchre was everywhere</h2>
        <p>
          In 1862, one author called it <S k="law">the queen of all card games</S>. These stories come from the years when half of America
          seemed to be playing. We can&apos;t vouch for every detail, but each was printed at the time unless we say otherwise.
        </p>
        <h3>The sleeping scoreboard (1854)</h3>
        <p>
          On a crowded Mississippi steamboat, two men couldn&apos;t find a table. So they pulled up stools beside a stout, sleeping
          passenger, who looked like a clergyman. They dealt the cards on his stomach and chalked the score on his coat. He slept until one of them lost his
          temper and thumped the “table”. He looked them over, studied his coat, and politely mentioned that he had another one on underneath.
          (<S k="sleeper">North Wales Chronicle</S>, from an American magazine)
        </p>
        <h3>A $10,000 game (1860)</h3>
        <p>
          In Horicon, Wisconsin, a local man played a visitor from Milwaukee for $10,000 worth of property. The visitor won. (
          <S k="stake">The Welshman</S>, from a Wisconsin paper)
        </p>
        <h3>Euchre between the lines (1863)</h3>
        <p>
          During the American Civil War, a reporter in Tennessee described soldiers shouting to each other between shots. A Confederate
          suggested they stop firing, meet by some trees halfway up the hill, and play Euchre, his side&apos;s whiskey against the
          Northerners&apos; coffee. The Union soldier said he&apos;d love to, but it was against orders. So they went back to shooting. (
          <S k="picket">The Welshman</S>)
        </p>
        <h3>Mark Twain&apos;s greasy cards (1872)</h3>
        <p>
          In <S k="twain">Roughing It</S>, Twain camps beside Lake Tahoe and plays Euchre by the fire each night, with cards so filthy that
          only someone who&apos;d known them all summer could tell the Ace of clubs from the Jack of diamonds.
        </p>
        <h3>The poem that made Euchre famous (1870)</h3>
        <p>
          Bret Harte&apos;s <S k="harte">“Plain Language from Truthful James”</S> is about a crooked game of Euchre in California. A white
          player with cards up his sleeve is outcheated by Ah Sin, the Chinese player he thought he was fleecing, and then attacks him for
          it. Harte meant to mock prejudice against Chinese workers. Many readers took it the opposite way, and it was <S k="heathen">used against them</S>.
        </p>
        <h3>Playing for survival (1872 to 1873)</h3>
        <p>
          Nineteen people from the <em>Polaris</em> expedition were stranded on drifting Arctic ice for months. Their
          captain, George Tyson, <S k="tyson">grumbled in his account</S> that the men sat in their huts playing cards while others hunted for
          food. He doesn&apos;t name the game there, but <S k="awl">The Awl</S>, in 2015, reported that it was Euchre, taught by a German member of the party with
          homemade cards.
        </p>
        <h3>Euchre you could dance to (1885)</h3>
        <p>
          The fashion of the 1880s was “progressive” Euchre: a party with many tables, where players move from one table to the next and
          compete for prizes. Our Euchre drives work much the same way. The craze even had its own dance music, the{' '}
          <S k="galop">Progressive Euchre Galop</S>. In 1898, a tournament for a New York hospital sold <S k="awl">3,000 tickets</S>.
        </p>
        <Claim is="fact" title="Then Bridge took over">
          <p>
            In 1904, America&apos;s biggest card maker began selling <S k="fivehundred">Five Hundred</S>, a longer game built on Euchre, with the
            same Bowers and Joker. But fashionable players were moving to <S k="awl">Bridge</S>. Euchre lasted where it had always been
            strongest, among friends and families: in the American Midwest, in Ontario, and in a few corners of Britain.
          </p>
        </Claim>
      </section>

      <section id="h-joker" className="rules-section">
        <h2>The Joker, and why we call it the Benny</h2>
        <p>If there&apos;s a pack of cards in your house, it probably has a bit of Euchre in it.</p>
        <Claim is="likely" title="The Joker was invented for Euchre">
          <p>
            In the oldest rules, the Right Bower is the highest trump. Then American players began using a spare card to beat it. Surviving
            cards from the 1860s make their job plain. One, from 1862, shows a tiger and the words “Highest Trump”. Another, from 1865, says it takes
            either Bower. (<S k="parlett">Parlett</S>)
          </p>
          <p>
            Historians widely accept this. The date is less certain. The 1850s is an estimate, and <S k="wintle">another writer</S> says the
            1860s.
          </p>
        </Claim>
        <Claim is="fact" title="1868: “Euchre with the Joker”">
          <p>
            <S k="hoyle68">The Modern Pocket Hoyle</S> explains that Euchre packs usually came with a blank specimen card, and players had
            started using it as the highest trump. It calls the card the Joker. It also has a rule Cornish players will know. If the Joker
            is turned up, <strong>the dealer names any suit as trumps</strong>. We play that rule today, except that our dealer has to choose
            before looking at their cards.
          </p>
        </Claim>
        <Claim is="fact" title="About 1881: the Joker is in Britain">
          <p>
            <S k="cassell">Cassell&apos;s Book of In-Door Amusements</S>, published in London, tells its readers to take a blank card and write
            “Joker” on it. It&apos;s the highest trump, and if it&apos;s turned up, the dealer names the suit. So British families could learn
            something close to our game from a book, by the 1880s at the latest.
          </p>
        </Claim>
        <Claim is="speculation" title="Where the word “Joker” comes from">
          <p>
            It may come from Jucker. The two words sound alike, and <S k="parlett">Parlett suggests</S> that the name came first, then the picture of a jester. It&apos;s
            a neat theory, but nobody has found a document that shows it happening. Cards actually printed with the word Joker{' '}
            <S k="jokers">seem to date from about 1871</S>. <S k="neill">Phil Neill</S>, who has researched the history of the card, rejects
            the idea. He says no American or British writer of the time linked the word Jucker with Euchre or the Joker.
          </p>
          <p>
            There&apos;s another possibility. An American game called Black Joke, which <S k="neill">Neill dates to 1856</S>, was played with
            its own comic cards, and its picture cards were called jokers. We&apos;ve seen the rules in <S k="frere">an 1875 book</S>. Euchre
            players may have borrowed the word from there, but nothing we found proves it.
          </p>
          <p>
            Or it may be gamblers&apos; slang. In the shell game, you guess which cup hides the pea. Americans were calling the game{' '}
            <S k="shellgame">“the little joker” by 1846</S>, and <S k="doesticks">an 1855 book</S> uses the same name for the pea. A card
            that turns up and beats everything could easily have picked up the name. That&apos;s our own guess.
          </p>
        </Claim>
        <Claim is="speculation" title="Why “the Benny”?">
          <p>
            Nobody seems to know. The name is used in <S k="pagat">Cornish Euchre</S>, and in the <S k="navy">Royal Navy</S>, where
            it&apos;s the 2 of spades standing in for the Joker. One list of Euchre variations also has{' '}
            <S k="gambiter">“Bennys” in Ontario, Canada</S>. None of them says why.
          </p>
          <p>
            <strong>Who may have named it.</strong> <S k="neill">Phil Neill</S>, who has researched the history of the Joker, says it was
            Cornish miners. In his account, they learned Euchre in American mining districts, such as Michigan&apos;s copper country, in the
            late 1860s and early 1870s. The extra card didn&apos;t have a settled name yet, so they called it the Benny, and brought the game
            home. He also lists “Benny” among the names the card went by before the early 1890s. It fits the dates, and it would explain why
            we kept the card when most Americans dropped it. But he doesn&apos;t point to a letter, newspaper or rule book that shows it. We
            searched about 40 old card books, nearly all American, and none of them calls the card the Benny.
          </p>
          <p>
            <strong>Why that word?</strong> He doesn&apos;t say. These are the ideas we looked at. Each one is a guess.
          </p>
          <ul className="why-list">
            <li>
              <strong>It&apos;s short for “best”.</strong> Before it was the Joker, the card was called the Best Bower, and{' '}
              <S k="pagat">Pagat</S> still gives “Benny, or Best Bower” as its two names. “Best” could have turned into “Benny”, the way a
              nickname does. This is the simplest idea, but we found nothing that shows it happening.
            </li>
            <li>
              <strong>It&apos;s an old word for a fool.</strong> A slang dictionary from <S k="grose">1811</S> gives “ben” as thieves&apos;
              slang for a fool, and the Joker is usually drawn as a jester, or fool. It&apos;s a neat match. But the dictionary is about 50
              years older than the Joker, and we found nobody using “ben” for the card.
            </li>
            <li>
              <strong>It&apos;s an old word for good.</strong> The same dictionary has “bene”, meaning good. The gap in time is the same
              problem.
            </li>
            <li>
              <strong>It&apos;s Cornish.</strong> The Cornish word for head or top is <S k="penn">“penn”</S>, which becomes “benn” after
              certain words. That would suit the top card. But <S k="kernewek">Cornish had died out</S> as an everyday language before the
              Joker was invented, and the Navy uses the name too.
            </li>
            <li>
              <strong>It&apos;s somebody&apos;s name.</strong> There may have been a real Ben or Benny. We found no story about one.
            </li>
          </ul>
          <p>
            “Benny” has plenty of other meanings, from an overcoat to a pill, but{' '}
            <S k="greens">Green&apos;s Dictionary of Slang</S> doesn&apos;t list the card at all.
          </p>
          <p>
            <strong>Our view.</strong> “Best” is the likeliest, because it&apos;s the only one that starts from a name the card really had. It would work
            with Neill&apos;s account too: the miners would have known the card as the Best Bower. An
            old rule sheet or league card that uses the word would help settle it.
          </p>
        </Claim>
      </section>

      <section id="h-miners" className="rules-section">
        <h2>Did Cornish miners take Euchre to America?</h2>
        <p>
          Plenty of people in Cornwall will tell you that Euchre is a Cornish game, and that our miners took it to North America when they
          emigrated. The idea has made it into <S k="culture">Wikipedia</S> too, though without a source. It deserves a proper answer, and
          it&apos;s really three questions.
        </p>
        <Claim is="unlikely" title="Did they introduce it?">
          <p>The dates are the problem. Euchre was already there.</p>
          <ul>
            <li>
              It was named in print in Philadelphia in <S k="savage">1810</S>, and being taught on a steamboat in <S k="cowell">1829</S>.
            </li>
            <li>
              Cornish miners began arriving in the Wisconsin lead mines in the <S k="exeter">late 1820s</S>. Large numbers came in the{' '}
              <S k="deacon">1830s and 1840s</S>, and Michigan&apos;s copper mines drew them in the <S k="mining">1840s</S>.
            </li>
            <li>The game&apos;s own words, Bower and march, look German, not Cornish or English.</li>
            <li>We found no mention of Euchre in Cornwall, or anywhere in Britain, before it was in America.</li>
          </ul>
          <p>
            A few Cornish people had crossed the Atlantic long before the miners, so we can&apos;t rule it out completely. But nothing we found
            supports it.
          </p>
        </Claim>
        <Claim is="likely" title="Did they play it there?">
          <p>
            It would be surprising if they didn&apos;t. By the 1840s, Euchre was <S k="green">played all over the south and west</S>, in homes
            and hotels as well as gambling dens. By 1845, about half the people of Mineral Point, Wisconsin, had{' '}
            <S k="mining">Cornish ancestry</S>. Later, many Cornish miners joined the California gold rush, and Harte set his Euchre poem
            in the same state. But this is reasoning, not proof. We haven&apos;t yet found a letter or diary that puts the cards in a
            Cornish miner&apos;s hand.
          </p>
        </Claim>
        <Claim is="speculation" title="Did they help it spread?">
          <p>
            They may have. Cornish miners moved from one mining district to another, and some came home again. A game that needs only a small
            pack of cards travels well. So the old story may have the right people but the wrong direction: perhaps the miners didn&apos;t take
            Euchre to America, but brought it back.
          </p>
        </Claim>
      </section>

      <section id="h-cornwall" className="rules-section">
        <h2>So how did it reach Cornwall?</h2>
        <p>
          No document we&apos;ve found says when Euchre arrived, or who brought it. There are three main stories.
        </p>
        <Claim is="speculation" title="French prisoners of war on Dartmoor">
          <p>
            <strong>The story:</strong> prisoners from Napoleon&apos;s armies taught it to local people in Devon. <S k="wiki">Wikipedia</S> says so
            as if it were a fact, but gives no source.
          </p>
          <p>
            <strong>For it:</strong> thousands of French prisoners were held there from <S k="prison">May 1809</S>, and American prisoners
            joined them in 1813. The prison was <S k="heritage">full of gambling</S>. Alsace was part of France, so some prisoners could have
            known Jucker.
          </p>
          <p>
            <strong>Against it:</strong> the games named in the <S k="heritage">account we read</S> are keno, vingt-et-un and brag, not Euchre.
            In 1861, a French expert said <S k="law">no French writer on games mentioned Euchre</S>. And the prisoners had gone decades before
            the first known Joker, so they can&apos;t have brought the Benny.
          </p>
        </Claim>
        <Claim is="speculation" title="Cornish miners coming home">
          <p>
            <strong>For it:</strong> they lived where Euchre was popular, and by the 1900s miners were regularly{' '}
            <S k="deacon">moving between countries and returning to Cornwall</S>. They could have brought the Joker with them.
            <S k="neill">Phil Neill</S> says they did, and that they were the ones who named it <a href="#h-joker">the Benny</a>.
          </p>
          <p>
            <strong>Against it:</strong> we found no record from the time. It also doesn&apos;t explain why Euchre took hold in Guernsey, or in{' '}
            <S k="yarmouth">Great Yarmouth</S>.
          </p>
        </Claim>
        <Claim is="speculation" title="Sailors">
          <p>
            <strong>For it:</strong> in Britain, Euchre is found mostly near the sea, in Cornwall, Devon, Kent and the Channel Islands. John
            McLeod of <S k="pagat">Pagat</S> suggests it came from America with sailors in the later 1800s, since it&apos;s popular in the US
            Navy. It&apos;s a <S k="navy">Royal Navy tradition</S> as well. Captain Tyson,
            from the <em>Polaris</em> story above, put it simply: <S k="tyson">“Cards go wherever sailors go.”</S>
          </p>
          <p>
            <strong>Against it:</strong> this rests on where the game is played now. We found no record of a ship or a sailor bringing it.
          </p>
        </Claim>
        <div className="rules-note">
          <p>
            <strong>Our view.</strong> The version we play probably came from America after the Joker did, so from the 1860s onwards. The Benny
            is the biggest clue, and so is the rule for when it&apos;s turned up. A traveller&apos;s letter fits too. In January 1865, a Welsh paper
            reprinted it from <em>The Times</em>. It describes a card sharper on the London train, who boasted of having just learned{' '}
            <S k="sharper">“new games, such as Euchre”</S>. Sailors and returning miners could both have carried it, <S k="cassell">books</S>{' '}
            could have helped it along, and it may have arrived more than once. That&apos;s our reading of the evidence, not a proven fact.
          </p>
        </div>
      </section>

      <section id="h-elsewhere" className="rules-section">
        <h2>Guernsey and beyond</h2>
        <Claim is="fact" title="Guernsey never stopped playing">
          <p>
            Euchre is often called the <S k="pagat">island&apos;s national game</S>. During the German occupation, local newspapers still carried
            Euchre league news. In July 1943, a <S k="guernsey">week-long Euchre drive in the open air</S> at Candie drew hundreds of players.
            More recently, one team, the Beach Boys, played for <S k="beachboys">50 years and about 1,200 matches</S>. Three of its members had been there from the
            first season.
          </p>
          <p>
            Guernsey plays with 33 cards, from the 7 up, plus the Joker. That&apos;s the same size of pack as{' '}
            <S k="hoyle68">“Railroad Euchre”</S>, a version printed in New York in 1868.
          </p>
        </Claim>
        <Claim is="fact" title="Still played around the world">
          <p>
            Today you&apos;ll find Euchre in Cornwall, Devon, the Channel Islands, the American Midwest, Ontario, Australia and New Zealand.{' '}
            Most Americans and Canadians now <S k="pagat">play without the Joker</S>, the card that came from their own version of the game. We
            kept it. If you&apos;d like to see how the Cornish game works, read <a href="/rules/">our rules</a>.
          </p>
        </Claim>
      </section>

      <section id="h-unknown" className="rules-section">
        <h2>What we don&apos;t know</h2>
        <ul className="why-list">
          <li>When Euchre was first played in Cornwall. The earliest local newspaper report would tell us a lot.</li>
          <li>Where the name “Benny” comes from, and when it was first used.</li>
          <li>Whether anyone wrote down a full set of rules for Jucker.</li>
          <li>When Cornwall&apos;s pub leagues began, and who started them.</li>
        </ul>
        <p>
          <strong>Can you help?</strong> An old league card, a trophy with a date on it, a family letter, or something your grandparents told
          you could fill a gap. So could a correction. Please <a href="/#about">send us a message</a>.
        </p>
      </section>

      <section id="h-sources" className="rules-section">
        <h2>Sources</h2>
        <p>
          <strong>Old books and newspapers.</strong> We read the passages we mention for ourselves, in scans of the originals or, for Twain,
          Harte and Britannica, in online copies.
        </p>
        <ul className="h-sources">
          {Object.values(SOURCES)
            .filter((s) => 'read' in s)
            .map((s) => (
              <li key={s.url}>
                <a href={s.url}>{s.name}</a>
              </li>
            ))}
        </ul>
        <p>
          <strong>Later accounts.</strong> Here we&apos;re relying on someone else&apos;s research.
        </p>
        <ul className="h-sources">
          {Object.values(SOURCES)
            .filter((s) => !('read' in s))
            .map((s) => (
              <li key={s.url}>
                <a href={s.url}>{s.name}</a>
              </li>
            ))}
        </ul>
      </section>

      <div className="guide-page-actions">
        <a className="btn btn-primary" href="/learn/">
          Learn to play
        </a>
        <a className="btn" href="/#new-game">
          Play a game
        </a>
      </div>
    </main>
  );
}

/** The whole page. `css` is the app's built stylesheet; `today` is the build date (YYYY-MM-DD). */
export function historyPage(css: string, today: string): string {
  const main = renderToStaticMarkup(<HistoryPage />).replace(/<\/main>$/, `${PAGE_FOOTER}</main>`);
  return pageShell(
    { url: HISTORY_URL, title: HISTORY_TITLE, description: HISTORY_DESCRIPTION, shareTitle: 'The history of Euchre', published: '2026-12-28' },
    main,
    css,
    today,
  );
}
