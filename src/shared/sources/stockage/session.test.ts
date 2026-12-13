import { describe, expect, it } from 'vitest';
import { SESAME_CLIENT_ID, STOCKAGE_URL, WINNOW_URL, scopeFor } from './config';
import { endSessionUrl, isSesameReturn, readSession, refusedForAnApi, safeReturn, signOutLanding } from './session';

describe('the Sésame session', () => {
  it('reads a stored session back, and refuses what is not one', () => {
    expect(readSession({ sub: 's', accessToken: 't', expiresAt: 1 })).toMatchObject({ sub: 's', refreshToken: null, name: null });
    expect(readSession({ sub: '', accessToken: 't', expiresAt: 1 })).toBeNull();
    expect(readSession({ sub: 's', accessToken: 't' })).toBeNull();
    expect(readSession('nope')).toBeNull();
  });

  it('keeps which APIs the sign-in was granted, and says when it is too old to know', () => {
    const held = { sub: 's', accessToken: 't', expiresAt: 1 };
    expect(readSession(held)?.apis).toBeNull();
    expect(readSession({ ...held, apis: [WINNOW_URL, 3] })?.apis).toEqual([WINNOW_URL]);
  });

  it('names the scope of each API asked for', () => {
    expect(scopeFor([STOCKAGE_URL, WINNOW_URL])).toBe('openid offline_access stockage winnow');
    expect(scopeFor([STOCKAGE_URL])).toBe('openid offline_access stockage');
  });

  it('starts again for the store alone only when an API was refused and there is one to drop', () => {
    const both = [STOCKAGE_URL, WINNOW_URL];
    expect(refusedForAnApi('?error=invalid_target&state=s', both)).toBe(true);
    expect(refusedForAnApi('?error=access_denied&state=s', both)).toBe(false);
    expect(refusedForAnApi('?error=invalid_target&state=s', [STOCKAGE_URL])).toBe(false);
    expect(refusedForAnApi('?code=c&state=s', both)).toBe(false);
  });

  it('lands only on a hash route of ours after a sign-in', () => {
    expect(safeReturn('#/recap/home')).toBe('#/recap/home');
    expect(safeReturn('https://evil.example')).toBe('#/sources');
    expect(safeReturn('#//evil.example')).toBe('#/sources');
    expect(safeReturn(null)).toBe('#/sources');
  });

  it('treats a load as Sésame’s return only when this tab started a sign-in', () => {
    expect(isSesameReturn('?code=c&state=s', '{"verifier":"v"}')).toBe(true);
    expect(isSesameReturn('?error=access_denied&state=s', '{}')).toBe(true);
    expect(isSesameReturn('?code=c&state=s', null)).toBe(false);
    expect(isSesameReturn('', '{}')).toBe(false);
  });

  it('closes Sésame’s own sign-in on its page, coming back to the site’s root', () => {
    const url = new URL(endSessionUrl('https://auth.example/session/end', 'https://atelier.example/', 'signout.x'));
    expect(url.origin + url.pathname).toBe('https://auth.example/session/end');
    expect(url.searchParams.get('client_id')).toBe(SESAME_CLIENT_ID);
    expect(url.searchParams.get('post_logout_redirect_uri')).toBe('https://atelier.example/');
    expect(url.searchParams.get('state')).toBe('signout.x');
  });

  it('lands back where the sign-out started, only when the load is its return', () => {
    const leaving = JSON.stringify({ state: 'signout.x', returnTo: '#/sources' });
    expect(signOutLanding('?state=signout.x', leaving)).toBe('#/sources');
    expect(signOutLanding('', leaving)).toBe('#/sources');
    expect(signOutLanding('?state=other', leaving)).toBeNull();
    expect(signOutLanding('?code=c&state=signout.x', leaving)).toBeNull();
    expect(signOutLanding('?state=signout.x', null)).toBeNull();
    expect(signOutLanding('', 'not json')).toBeNull();
    expect(signOutLanding('', JSON.stringify({ state: 's', returnTo: 'https://elsewhere' }))).toBe('#/sources');
  });
});
