// About this app, player reviews ("What players say"), and where to email bugs and ideas.
import { useEffect, useState, type FormEvent } from 'react';
import { APP_NAME, AUTHOR_URL, FEEDBACK_EMAIL } from '../config.ts';
import { loadReviews, markPosted, postedRecently, postReview, reviewsEnabled, type Review } from '../reviews.ts';

const SHOW = 10;

function Stars({ n }: { n: number }) {
  // Grey stars with gold ones laid over them, cut to the rating, so 4.5 shows four and a half.
  return (
    <span className="stars" role="img" aria-label={`${n % 1 ? n.toFixed(1) : n} out of 5 stars`}>
      <span className="stars-off" aria-hidden="true">★★★★★</span>
      <span className="stars-on" aria-hidden="true" style={{ width: `${(n / 5) * 100}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

const when = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Reviews() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [shown, setShown] = useState(SHOW);

  const [rating, setRating] = useState(0);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [trap, setTrap] = useState(''); // a hidden field only spam bots fill in
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>(postedRecently() ? 'sent' : 'idle');

  useEffect(() => {
    loadReviews()
      .then(setReviews)
      .catch(() => setLoadFailed(true));
  }, []);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating || message.trim().length < 3) return;
    if (trap) {
      setStatus('sent');
      return;
    }
    setStatus('sending');
    try {
      const posted = await postReview({ name, rating, message });
      markPosted();
      setReviews((r) => [posted, ...(r ?? [])]);
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  const avg = reviews && reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  return (
    <section className="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">What players say</h2>
      {reviews && reviews.length > 0 && (
        <p className="reviews-avg">
          <Stars n={Math.round(avg * 10) / 10} /> <strong>{avg.toFixed(1)}</strong> from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
        </p>
      )}

      {status === 'sent' ? (
        <div className="review-thanks" role="status">
          <strong>Thank you!</strong> Your review is up for everyone to see.
        </div>
      ) : (
        <form className="review-form" onSubmit={send}>
          <h3>Leave a review</h3>
          <fieldset className="review-rating">
            <legend>Your rating</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={`review-star ${n <= rating ? 'review-star-on' : ''}`}>
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} required />
                <span aria-hidden="true">★</span>
                <span className="sr-only">
                  {n} {n === 1 ? 'star' : 'stars'}
                </span>
              </label>
            ))}
          </fieldset>
          <label className="feedback-field">
            <span>Your review</span>
            <textarea required minLength={3} maxLength={1000} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={`What do you like about ${APP_NAME}?`} />
          </label>
          <label className="feedback-field">
            <span>
              Name or nickname <em>(optional)</em>
            </span>
            <input type="text" autoComplete="nickname" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="A player" />
          </label>
          <input className="feedback-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} />
          {status === 'error' && (
            <p className="feedback-error" role="alert">
              Sorry, that didn&apos;t post. Please try again in a moment.
            </p>
          )}
          <button type="submit" className="btn btn-primary feedback-send" disabled={status === 'sending' || !rating || message.trim().length < 3}>
            {status === 'sending' ? 'Posting…' : 'Post your review'}
          </button>
          <p className="hint review-public">Your review and name appear on this page for everyone to read.</p>
        </form>
      )}

      {loadFailed ? (
        <p className="hint">The reviews couldn&apos;t be loaded just now.</p>
      ) : reviews === null ? (
        <p className="hint">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="hint">No reviews yet. Be the first!</p>
      ) : (
        <>
          <ul className="review-list-public">
            {reviews.slice(0, shown).map((r) => (
              <li key={r.id} className="review-card">
                <div className="review-card-head">
                  <Stars n={r.rating} />
                  <span className="review-card-who">
                    {r.name || 'A player'} · {when(r.created_at)}
                  </span>
                </div>
                <p>{r.message}</p>
              </li>
            ))}
          </ul>
          {reviews.length > shown && (
            <button type="button" className="btn review-more" onClick={() => setShown((s) => s + SHOW)}>
              Show more reviews
            </button>
          )}
        </>
      )}
    </section>
  );
}

export function About({ onBack, onRecord }: { onBack: () => void; onRecord?: () => void }) {
  const mail = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`${APP_NAME} app feedback`)}`;
  return (
    <main className="rules about">
      <header className="rules-bar">
        <button type="button" className="btn btn-small rules-back" onClick={onBack} aria-label="Back">
          ←
        </button>
        <h1>About &amp; feedback</h1>
      </header>

      <section className="learn-hero">
        <div>
          <h2>Built for our pub league</h2>
          <p>Who made {APP_NAME}, how your record works, and how to get in touch.</p>
        </div>
        <img className="learn-hero-logo" src="/logo-mark.svg" alt="" width={56} height={84} />
      </section>

      <div className="about-card">
        <div>
          <p>
            This app was built by{' '}
            <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">
              Alex
            </a>
            , using Claude. It plays Euchre by our Cornish pub-league house rules, and its strategy
            advice comes from simulating hundreds of thousands of hands.
          </p>
          <p>Found a bug, or have an idea? Please email:</p>
          <a className="btn btn-primary about-mail" href={mail}>
            {FEEDBACK_EMAIL}
          </a>
          <p className="hint">Ideas, bugs, a rule that doesn&apos;t match your league: all welcome.</p>
        </div>
      </div>

      <section className="about-record" aria-labelledby="about-record-title">
        <h2 id="about-record-title">Your record</h2>
        <p>
          Every game you finish against the bots is added to <strong>Your record</strong> (on the front page). It shows how many
          games you&apos;ve won, and checks each of your calls against what the League bot would have done with the same cards,
          seat and score.
        </p>
        <ul>
          <li>
            <strong>Your calls, checked:</strong> where you and the League bot differ, such as passing a hand it would call, or
            calling one it would pass. Tap a group to see the hands, with the guide&apos;s reason.
          </li>
          <li>
            <strong>You and League bots:</strong> how often you call, are euchred, euchre the other side and march your loners,
            next to League bots playing each other over 4,000 games. These need about 100 hands before they mean much.
          </li>
        </ul>
        <p className="hint">
          The League bot is a guide, not the last word: it calls by the strategy guide&apos;s rules, which were tested over
          hundreds of thousands of hands. Guided practice games aren&apos;t counted.
        </p>
        <p className="hint">
          <strong>Private to you.</strong> Your record is kept only in this browser, on this device. It&apos;s never sent to us or
          anyone else, there&apos;s no account, and nobody but you can see it. The anonymous visit counter below only notes that
          the page was opened, never what&apos;s on it. Because it stays on this device, it doesn&apos;t follow you to another phone
          or computer, and clearing the browser&apos;s data clears it (as does &quot;Clear my record&quot; on the page).
        </p>
        {onRecord && (
          <button type="button" className="btn about-record-go" onClick={onRecord}>
            See your record
          </button>
        )}
      </section>

      <p className="hint about-privacy">
        Privacy: no account, no cookies. Your games, settings and quiz progress stay on this device. Visits are
        counted anonymously with{' '}
        <a href="https://www.goatcounter.com" target="_blank" rel="noopener noreferrer">
          GoatCounter
        </a>{' '}
        (which pages are opened, and from where), with nothing that identifies you.
      </p>

      {reviewsEnabled() && <Reviews />}
    </main>
  );
}
