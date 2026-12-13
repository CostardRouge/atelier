import { describe, expect, it } from 'vitest';
import { isPostizReturn, postizHomeOf, postizServer } from './oauth';

describe('signing in to a Postiz', () => {
  it('finds the Postiz from its page or from its API’s address', () => {
    expect(postizHomeOf('https://postiz.example/')).toBe('https://postiz.example');
    expect(postizHomeOf(' https://postiz.example/api/public/v1 ')).toBe('https://postiz.example');
    expect(postizHomeOf('https://example.org/postiz/public/v1')).toBe('https://example.org/postiz');
    expect(postizHomeOf('http://localhost:5000')).toBe('http://localhost:5000');
  });

  it('refuses an address it cannot read, or one in clear outside this machine', () => {
    expect(() => postizHomeOf('postiz.example')).toThrow(/https/);
    expect(() => postizHomeOf('http://postiz.example')).toThrow(/https/);
  });

  it('names where Postiz registers, asks and answers — it publishes no discovery document', () => {
    expect(postizServer('https://postiz.example')).toEqual({
      issuer: 'https://postiz.example',
      registration_endpoint: 'https://postiz.example/api/oauth/register',
      authorization_endpoint: 'https://postiz.example/oauth/authorize',
      token_endpoint: 'https://postiz.example/api/oauth/token',
    });
  });

  it('tells a Postiz coming back from Sésame coming back, by the state', () => {
    expect(isPostizReturn('?code=c&state=postiz.abc')).toBe(true);
    expect(isPostizReturn('?error=access_denied&state=postiz.abc')).toBe(true);
    expect(isPostizReturn('?code=c&state=abc')).toBe(false);
    expect(isPostizReturn('?state=postiz.abc')).toBe(false);
    expect(isPostizReturn('')).toBe(false);
  });
});
