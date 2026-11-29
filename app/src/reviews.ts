// Player reviews, kept in a Supabase table (see supabase/reviews.sql). Plain fetch calls to its
// REST API, so the app needs no extra library. The key is Supabase's public one: the table's
// rules only let it read reviews and add new ones.
import { REVIEWS_KEY, REVIEWS_URL } from './config.ts';

export interface Review {
  id: string;
  created_at: string;
  name: string | null;
  rating: number;
  message: string;
}

export const reviewsEnabled = (): boolean => !!(REVIEWS_URL && REVIEWS_KEY);

function headers(): Record<string, string> {
  const h: Record<string, string> = { apikey: REVIEWS_KEY, 'Content-Type': 'application/json' };
  // Older "anon" keys are JWTs and go in Authorization too; newer publishable keys don't.
  if (!REVIEWS_KEY.startsWith('sb_')) h.Authorization = `Bearer ${REVIEWS_KEY}`;
  return h;
}

const endpoint = () => `${REVIEWS_URL.replace(/\/$/, '')}/rest/v1/reviews`;

export async function loadReviews(limit = 200): Promise<Review[]> {
  const res = await fetch(`${endpoint()}?select=id,created_at,name,rating,message&order=created_at.desc&limit=${limit}`, { headers: headers() });
  if (!res.ok) throw new Error(`reviews: ${res.status}`);
  return (await res.json()) as Review[];
}

export async function postReview(r: { name: string; rating: number; message: string }): Promise<Review> {
  const res = await fetch(endpoint(), {
    method: 'POST',
    headers: { ...headers(), Prefer: 'return=representation' },
    body: JSON.stringify({ name: r.name.trim() || null, rating: r.rating, message: r.message.trim() }),
  });
  if (!res.ok) throw new Error(`reviews: ${res.status}`);
  const rows = (await res.json()) as Review[];
  return rows[0]!;
}

// One review per browser per day keeps casual repeat-posting down.
const LAST_KEY = 'euchre.review.last';
const DAY = 24 * 60 * 60 * 1000;
export function postedRecently(): boolean {
  try {
    const t = Number(localStorage.getItem(LAST_KEY));
    return !!t && Date.now() - t < DAY;
  } catch {
    return false;
  }
}
export function markPosted(): void {
  try {
    localStorage.setItem(LAST_KEY, String(Date.now()));
  } catch {
    // Storage can be blocked; nothing to remember then.
  }
}
