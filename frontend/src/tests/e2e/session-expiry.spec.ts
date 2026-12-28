import { type Page, expect } from '@playwright/test';
import { HttpResponse } from 'msw';
import * as gen from '#lib/client/msw.gen.ts';
import { test } from '#test_helpers/e2e-fixture.ts';
import { setupSession } from '#test_helpers/session.ts';
import { gotoReady } from '#test_helpers/layout.ts';

// SvelteKit intercepts anchor clicks, so this runs the target's load in the
// Browser (the sidebar link is hidden on mobile).
const clientNavigate = async (page: Page, path: string) =>
  page.evaluate((href) => {
    const a = document.createElement('a');
    a.href = href;
    document.body.append(a);
    a.click();
  }, path);

test.beforeEach(async ({ context }) => setupSession(context));

// A 401 from any client request re-runs the layout's token check, so a
// Session that expires after page load still ends up on /login.
test.describe('session expiry after load', () => {
  test('redirects to /login when a request 401s and the token is invalid', async ({
    context,
    page,
    network
  }) => {
    await gotoReady(page, '/users');

    // The real test_token clears the auth cookie; without that /login bounces back.
    await context.clearCookies({ name: 'centaurus_jwt' });
    network.use(
      gen.handleListGroups(() => new HttpResponse(null, { status: 401 })),
      gen.handleTestToken(() =>
        HttpResponse.json({ exp_short: false, valid: false })
      )
    );
    await clientNavigate(page, '/groups');

    // The check runs mid-navigation, so the redirect param may still name /users.
    await expect(page).toHaveURL(/\/login\?redirect=/);
  });

  test('stays on the page when a request 401s but the token is valid', async ({
    page,
    network
  }) => {
    await gotoReady(page, '/users');

    const checked = page.waitForRequest((r) =>
      r.url().endsWith('/api/auth/test_token')
    );
    network.use(
      gen.handleListGroups(() => new HttpResponse(null, { status: 401 })),
      gen.handleTestToken(() =>
        HttpResponse.json({ exp_short: false, valid: true })
      )
    );
    await clientNavigate(page, '/groups');
    await checked;

    await expect(page).toHaveURL(/\/groups$/);
  });
});
