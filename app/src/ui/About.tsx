// About this app, and a feedback form. The form posts to Web3Forms, which emails each message to the
// author; until its access key is set in config.ts, sending opens the player's email app instead.
import { useState, type FormEvent } from 'react';
import { APP_NAME, AUTHOR_URL, FEEDBACK_EMAIL, FEEDBACK_FORM_KEY } from '../config.ts';

const KINDS = ['An idea', 'Something broke', 'A rule question', 'Something else'] as const;

type Status = 'idle' | 'sending' | 'sent' | 'error';

export function About({ onBack }: { onBack: () => void }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]>(KINDS[0]);
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState(''); // a hidden field only spam bots fill in
  const [status, setStatus] = useState<Status>('idle');

  const subject = `${APP_NAME} feedback: ${kind.toLowerCase()}`;
  const mail = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`${APP_NAME} app feedback`)}`;
  const mailWithMessage = () => {
    const body = `${message}\n\n${name ? `From: ${name}\n` : ''}${email ? `Reply to: ${email}\n` : ''}`;
    return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    if (trap) {
      setStatus('sent');
      return;
    }
    if (!FEEDBACK_FORM_KEY) {
      location.href = mailWithMessage();
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: FEEDBACK_FORM_KEY,
          subject,
          from_name: name.trim() || `${APP_NAME} player`,
          name: name.trim() || '(not given)',
          email: email.trim() || undefined,
          kind,
          message: message.trim(),
          page: location.href,
          screen: `${innerWidth}×${innerHeight}`,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean };
      setStatus(res.ok && data.success ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
  };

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
        </div>
      </div>

      <section className="feedback" aria-labelledby="feedback-title">
        <h2 id="feedback-title">Send feedback</h2>
        {status === 'sent' ? (
          <div className="feedback-done" role="status">
            <p>
              <strong>Thank you!</strong> Your message is on its way to Alex.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setMessage('');
                setStatus('idle');
              }}
            >
              Send another
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="feedback-form">
            <p className="hint">Ideas, bugs, a rule that doesn&apos;t match your league: all welcome.</p>

            <fieldset className="feedback-kinds">
              <legend>What&apos;s it about?</legend>
              {KINDS.map((k) => (
                <label key={k} className={`feedback-kind ${kind === k ? 'feedback-kind-on' : ''}`}>
                  <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
                  {k}
                </label>
              ))}
            </fieldset>

            <label className="feedback-field">
              <span>Your message</span>
              <textarea
                required
                rows={5}
                maxLength={4000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={kind === 'Something broke' ? 'What happened, and what were you doing at the time?' : 'Tell us what you think'}
              />
            </label>

            <div className="feedback-row">
              <label className="feedback-field">
                <span>
                  Your name <em>(optional)</em>
                </span>
                <input type="text" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="feedback-field">
                <span>
                  Your email <em>(optional, if you&apos;d like a reply)</em>
                </span>
                <input type="email" autoComplete="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
            </div>

            <input className="feedback-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} />

            {status === 'error' && (
              <p className="feedback-error" role="alert">
                Sorry, that didn&apos;t send. Please try again, or <a href={mailWithMessage()}>send it by email instead</a>.
              </p>
            )}

            <button type="submit" className="btn btn-primary feedback-send" disabled={status === 'sending' || !message.trim()}>
              {status === 'sending' ? 'Sending…' : FEEDBACK_FORM_KEY ? 'Send feedback' : 'Send feedback by email'}
            </button>
          </form>
        )}
        <p className="hint feedback-alt">
          Or email Alex directly: <a href={mail}>{FEEDBACK_EMAIL}</a>
        </p>
      </section>
    </main>
  );
}
