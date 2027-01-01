<script lang="ts">
  import { ModeWatcher } from '@profidev/pleiades/components/util/general';
  import { Toaster } from '@profidev/pleiades/components/ui/sonner';
  import '../app.css';
  import {
    connectWebsocket,
    disconnectWebsocket
  } from '#lib/backend/updater.svelte.ts';
  import { onMount } from 'svelte';
  import { beforeNavigate, goto } from '$app/navigation';
  import { page, updated } from '$app/state';
  import * as Alert from '@profidev/pleiades/components/ui/alert';
  import { Button } from '@profidev/pleiades/components/ui/button';
  import RefreshCw from '@lucide/svelte/icons/refresh-cw';
  import {
    items,
    noAuthPaths,
    noSidebarPaths
  } from '#lib/components/nav.svelte.ts';
  import { setMode } from 'mode-watcher';
  import { logout, testToken, type UserInfo } from '#lib/client/index.ts';
  import { client } from '#lib/client/client.gen.ts';
  import Sidebar from '@profidev/pleiades/components/nav/sidebar/sidebar.svelte';
  import { avatarUrl } from '#lib/permissions.svelte.ts';
  import { buildLoginUrl } from '#lib/redirect.ts';

  // @ts-ignore this is injected at build time via Vite's define option
  let version = __version__;

  let { children, data } = $props();

  let user: UserInfo | undefined = $state();
  let blockRedirect = false;
  let updateDismissed = $state(false);

  // pending update: make next client-side navigation a full page load
  beforeNavigate(({ willUnload, to }) => {
    if (updated.current && !willUnload && to?.url) {
      location.href = to.url.href;
    }
  });

  $effect(() => {
    data.user.then((u) => {
      user = u;
    });
  });

  let checking = false;

  const checkToken = async (initial: boolean) => {
    // coalesce bursts of 401s from parallel requests into one check
    if (checking) return;
    checking = true;
    try {
      const { data: dataRaw } = await testToken();
      let { valid } = (dataRaw as { valid: boolean } | undefined) ?? {
        valid: false
      };
      // can also be undefined if there was an error
      if (valid === false) {
        if (!noAuthPaths.includes(page.route.id ?? '') && !blockRedirect) {
          goto(buildLoginUrl(page.url.pathname + page.url.search));
        }
      } else if (initial) {
        let user = await data.user;
        connectWebsocket(user.uuid);
      }
    } finally {
      checking = false;
    }
  };

  onMount(() => {
    setMode('dark');
    checkToken(true);

    // a 401 anywhere means the session may be gone: let test_token decide.
    // Skipped on public pages: no redirect happens there, and test_token
    // clears the cookie, which can race with a login in progress.
    const onResponse = (res: Response) => {
      if (res.status === 401 && !noAuthPaths.includes(page.route.id ?? '')) {
        void checkToken(false);
      }
      return res;
    };
    client.interceptors.response.use(onResponse);

    (async () => {
      let { data: status, error } = await data.setupStatus;
      if (error) return;

      if (!status?.is_setup && page.route.id !== '/setup') {
        blockRedirect = true;
        await goto('/setup');
        blockRedirect = false;
      }
    })();

    return () => client.interceptors.response.eject(onResponse);
  });
</script>

<ModeWatcher />
<Toaster position="top-right" closeButton={true} richColors={true} />

{#if updated.current && !updateDismissed}
  <Alert.Root class="fixed right-4 bottom-4 z-50 w-80 shadow-lg">
    <RefreshCw />
    <Alert.Title>Update available</Alert.Title>
    <Alert.Description>
      A new version has been deployed.
      <div class="mt-2 flex w-full justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          class="cursor-pointer"
          onclick={() => (updateDismissed = true)}
        >
          Later
        </Button>
        <Button
          size="sm"
          class="cursor-pointer"
          onclick={() => location.reload()}
        >
          Reload
        </Button>
      </div>
    </Alert.Description>
  </Alert.Root>
{/if}

{#if noSidebarPaths.includes(page.route.id ?? '')}
  {@render children()}
{:else}
  <Sidebar
    {user}
    app_name="my-app"
    avatar={user ? `${avatarUrl}/${user.uuid}` : undefined}
    {version}
    {items}
    logout={async () => {
      let res = await logout();
      if (!res.error) {
        disconnectWebsocket();
      }
      return {
        error: res.error ? 'err' : undefined
      };
    }}
  >
    {@render children()}
  </Sidebar>
{/if}
