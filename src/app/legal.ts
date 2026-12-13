import { AUDIENCE_SRC } from '../shared/lib/audience';

/**
 * The facts the legal notice (`LegalNotice.tsx`, `#/legal`) states about
 * what leaves the browser, kept apart from the page so `legal.test.ts` can
 * hold them to the code: every host the notice names must be the one its
 * module contacts, and every third-party host a module names must be in
 * this list — a new request is a new line of the notice, or the test says so.
 *
 * The list is the README's "network exceptions" callout, in the notice's
 * words (`docs/memory/local-first.md` carries each one's reasoning). A
 * connected Winnow and the agent bridge are not here: one is a host the
 * person types, the other is the loopback address.
 */
export interface NetworkException {
  /** What the notice calls it. */
  name: string;
  /** The host contacted. */
  host: string;
  /** The module that holds the address, relative to the repository root. */
  module: string;
  /** When the request happens, and what leaves — one sentence, no markup. */
  when: string;
}

/** The counter's host, read from the one place the address lives. */
export const MEASUREMENT_HOST = new URL(AUDIENCE_SRC).host;

export const NETWORK_EXCEPTIONS: readonly NetworkException[] = [
  {
    name: 'OpenStreetMap map tiles',
    host: 'tile.openstreetmap.org',
    module: 'src/shared/map/track-map.ts',
    when:
      'Only once you turn a map background on, on this device — in Flight Map, Composer, Flight Atlas, the map of a trip, an opener that draws it or a Storytelling series whose maps are drawn over it. The tiles tell that server which area you look at; they are kept on this device for a month, and every frame they appear in credits © OpenStreetMap contributors.',
  },
  {
    name: 'OpenStreetMap place search',
    host: 'nominatim.openstreetmap.org',
    module: 'src/shared/map/geocode.ts',
    when:
      'Only once you turn it on, and only when you press Search for a place in Trips: the words you typed leave, nothing else — never a photo, a position or a trip.',
  },
  {
    name: 'The ffmpeg.wasm core',
    host: 'unpkg.com',
    module: 'src/shared/media/transcode.ts',
    when:
      'About 31 MB, fetched the first time you ask to convert a clip your browser cannot play, then kept by the browser’s cache. Nothing of yours leaves: the conversion runs in this browser.',
  },
  {
    name: 'Lensfun lens profiles',
    host: 'raw.githubusercontent.com',
    module: 'src/shared/lens/lensfun-source.ts',
    when:
      'Only once you turn it on in Develop’s Lens section: one maker’s file at a time, nothing of yours in the request; what is kept on this device is the matched camera and lens.',
  },
  {
    name: 'Sésame, the author’s private sign-in',
    host: 'auth.steeve.website',
    module: 'src/shared/sources/stockage/config.ts',
    when:
      'Only for the people the author invited, and only when you press Sign in with Sésame on Sources — shown on a device that opened it with #/sources?owner or is already signed in: you sign in there with your passkey, and this page receives a token for your storage, kept on this device until you sign out — signing out also takes you to Sésame’s page, which closes its sign-in and sends you back. While you are signed in, it is asked again for a token that opens your Winnow when Winnow says you are signed out; that one is handed to Winnow and not kept.',
  },
  {
    name: 'The author’s private storage',
    host: 'stockage.steeve.website',
    module: 'src/shared/sources/stockage/config.ts',
    when:
      'Only once you are signed in: the documents you keep there or move there (a trip, a project, a roll, a recap…), each under your account and this app, and what it says it can keep; and, when you open Sources, the addresses of the Winnows and the Postiz you connected with your publishing settings, so your other devices find them. Never a photo or a clip, and never a token or an API key.',
  },
  {
    name: 'The author’s Winnow',
    host: 'winnow.steeve.website',
    module: 'src/shared/sources/stockage/config.ts',
    when:
      'Only if you connected it yourself on Sources, like any Winnow. Signed in with Sésame, Atelier also hands it the token made for it, once, when it says you are signed out, so that you do not sign in twice.',
  },
  {
    name: 'Audience measurement',
    host: MEASUREMENT_HOST,
    module: 'src/shared/lib/audience.ts',
    when: 'The counter described below — loaded when the site opens, unless your browser says no or you switched it off.',
  },
];
