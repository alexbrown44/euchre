// How League bots do, playing each other, for "You and League bots" on the record page.
// From engine/experiments/record-benchmarks.ts (11 Dec 2026): 4,000 games to 10, every seat counted
// as a player (159,796 player-hands; 39,927 calls; 11,322 loners, Up and Down included).

export const LEAGUE = {
  games: 4000,
  /** Calls made, per hand dealt. */
  callTrump: 39927 / 159796, // 25.0%
  /** Of a player's calls, how many were euchred. */
  euchredCalling: 7744 / 39927, // 19.4%
  /** Of the other side's calls, how many a player's side euchred. */
  euchreMakers: 15488 / 79854, // 19.4%
  /** Of a player's loners (Up and Down included), how many marched. */
  lonersMarched: 3304 / 11322, // 29.2%
};
