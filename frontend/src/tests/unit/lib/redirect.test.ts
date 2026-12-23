import { describe, expect, it } from 'vitest';
import {
  buildLoginUrl,
  getRedirectTarget,
  isSafeRedirectPath
} from '#lib/redirect.ts';

describe('isSafeRedirectPath', () => {
  it.each(['/', '/users', '/groups/abc?tab=1', '/password/reset?token=x'])(
    'accepts %s',
    (path) => {
      expect(isSafeRedirectPath(path)).toBe(true);
    }
  );

  it.each([
    '',
    'users',
    '//evil.com',
    'http://evil.com',
    '/login',
    '/login?redirect=%2Fusers',
    'https://evil.com/path',
    String.raw`/\evil.com`,
    String.raw`/\/evil.com`,
    '/\t/evil.com',
    '/\n/evil.com',
    '/\r\nSet-Cookie:x',
    '/\u0000/evil.com',
    '/\u007f',
    '/login/',
    '/login/extra',
    '/./login',
    '/a/../login'
  ])('rejects %j', (path) => {
    expect(isSafeRedirectPath(path)).toBe(false);
  });
});

describe('buildLoginUrl', () => {
  it('returns /login for an unsafe intended path', () => {
    expect(buildLoginUrl('//evil.com')).toBe('/login');
    expect(buildLoginUrl('/login')).toBe('/login');
  });

  it('appends a redirect query for a safe intended path', () => {
    expect(buildLoginUrl('/users')).toBe('/login?redirect=%2Fusers');
    expect(buildLoginUrl('/groups/1?tab=2')).toBe(
      '/login?redirect=%2Fgroups%2F1%3Ftab%3D2'
    );
  });
});

describe('getRedirectTarget', () => {
  it('returns a validated redirect param', () => {
    const params = new URLSearchParams('redirect=%2Fusers');
    expect(getRedirectTarget(params)).toBe('/users');
  });

  it('falls back when the redirect param is missing or unsafe', () => {
    expect(getRedirectTarget(new URLSearchParams())).toBe('/');
    expect(getRedirectTarget(new URLSearchParams('redirect=//evil.com'))).toBe(
      '/'
    );
    expect(getRedirectTarget(new URLSearchParams('redirect=/login'))).toBe('/');
  });

  it('returns the normalized path', () => {
    expect(
      getRedirectTarget(new URLSearchParams('redirect=/a/../users?x=1%23y'))
    ).toBe('/users?x=1#y');
    expect(getRedirectTarget(new URLSearchParams('redirect=/apps#tab'))).toBe(
      '/apps#tab'
    );
  });

  it('falls back on backslash and control character tricks', () => {
    const params = new URLSearchParams();
    params.set('redirect', String.raw`/\evil.com`);
    expect(getRedirectTarget(params)).toBe('/');
    params.set('redirect', '/\t/evil.com');
    expect(getRedirectTarget(params)).toBe('/');
  });

  it('honours a custom fallback', () => {
    expect(getRedirectTarget(new URLSearchParams(), '/account')).toBe(
      '/account'
    );
  });
});
