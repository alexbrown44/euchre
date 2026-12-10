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

export function About({ onBack }: { onBack: () => void }) {
  const mail = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`${APP_NAME} app feedback`)}`;
  return (
    <main className="rules about">
      <header className="rules-bar">
        <button type="button" className="btn btn-small rules-back" onClick={onBack} aria-label="Back">
          ←
        </button>
        <h1>About &amp; feedback</h1>
      </header>

      <div className="about-card">
        <img className="about-logo" src="/logo.svg" alt="" width={72} height={72} />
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
