import { afterEach, describe, expect, it, vi } from 'vitest';

const get = vi.fn();
const key = vi.fn();

vi.mock('@profidev/pleiades/backend', () => ({
  RequestError: { Other: 'Other' },
  ResponseType: { Json: 'Json', None: 'None', Text: 'Text' },
  get: (...args: unknown[]) => get(...args)
}));
vi.mock('$app/env', () => ({ browser: true }));
vi.mock('#lib/client/index.ts', () => ({ key: () => key() }));

class FakeJSEncrypt {
  pub?: string;
  setPublicKey(k: string) {
    this.pub = k;
  }
  encrypt(s: string) {
    return `enc:${s}`;
  }
}
vi.mock('jsencrypt', () => ({ JSEncrypt: FakeJSEncrypt }));

// The module calls `fetchKey()` at import time, so give it a resolvable key.
key.mockResolvedValue({ data: { key: 'PUBKEY' } });

const mod = await import('#lib/backend/auth.svelte.ts');

afterEach(() => {
  get.mockReset();
  key.mockReset();
  key.mockResolvedValue({ data: { key: 'PUBKEY' } });
});

describe('fetchKey / getEncrypt', () => {
  it('builds a JSEncrypt instance from the fetched public key', async () => {
    const err = await mod.fetchKey();
    expect(err).toBeUndefined();

    const enc = mod.getEncrypt();
    expect(enc).toBeInstanceOf(FakeJSEncrypt);
    expect((enc as FakeJSEncrypt).pub).toBe('PUBKEY');
  });

  it('returns undefined without setting encrypt when no key data comes back', async () => {
    key.mockResolvedValueOnce({ data: null });
    const err = await mod.fetchKey();
    expect(err).toBeUndefined();
  });
});

describe('getOidcUrl', () => {
  it('requests the oidc url with the redirect query and returns it', async () => {
    get.mockResolvedValue({ url: 'https://idp/authorize' });

    const url = await mod.getOidcUrl('/account');

    expect(get).toHaveBeenCalledWith(
      '/api/auth/oidc/url?redirect_to=%2Faccount',
      expect.objectContaining({ res_type: 'Json' })
    );
    expect(url).toBe('https://idp/authorize');
  });

  it('encodes the redirect so it can not add query parameters', async () => {
    get.mockResolvedValue({ url: 'https://idp/authorize' });

    await mod.getOidcUrl('/apps?tab=logs&x=1#top');

    const [url] = get.mock.calls.at(-1) as [string];
    const params = new URL(url, 'http://localhost').searchParams;
    expect([...params.keys()]).toEqual(['redirect_to']);
    expect(params.get('redirect_to')).toBe('/apps?tab=logs&x=1#top');
  });

  it('omits the query string when no redirect is given', async () => {
    get.mockResolvedValue({ url: 'https://idp/authorize' });

    await mod.getOidcUrl();

    expect(get).toHaveBeenCalledWith(
      '/api/auth/oidc/url',
      expect.objectContaining({ res_type: 'Json' })
    );
  });

  it('returns undefined when the request fails (non-object result)', async () => {
    get.mockResolvedValue('Other');
    expect(await mod.getOidcUrl()).toBeUndefined();
  });
});
