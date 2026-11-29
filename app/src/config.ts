// App-wide settings. The name lives here so it's a one-line change when the project gets its own.
export const APP_NAME = 'Proper Euchre';
export const APP_TAGLINE = 'Pub-league house rules: the Benny, Up and Down, and defending alone';

/** Where feedback goes (shown on the About page). */
export const FEEDBACK_EMAIL = 'alexbr4cornwall@gmail.com';
/**
 * Web3Forms access key for the feedback form (web3forms.com: it emails each message to the address
 * it was created with). It's safe to publish: it can only send to that address. While it's empty,
 * the form opens the player's email app with their message filled in instead.
 */
export const FEEDBACK_FORM_KEY = '';
/** The author's name on the About page links here. */
export const AUTHOR_URL = 'https://www.linkedin.com/in/alexbrownracing/';

export const TARGET_MIN = 5;
export const TARGET_MAX = 21;

/** The human always sits at seat 0, at the bottom of the screen. Seats go clockwise. */
export const SEAT_NAMES = ['You', 'West', 'Partner', 'East'] as const;
