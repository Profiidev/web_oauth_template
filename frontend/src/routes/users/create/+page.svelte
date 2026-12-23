<script lang="ts">
  import { goto } from '$app/navigation';
  import { toast } from '@profidev/pleiades/components/util/general';
  import type { Stage } from '@profidev/pleiades/components/form/types';
  import MultiStepForm from '@profidev/pleiades/components/form/multistep-form.svelte';
  import Information from './Information.svelte';
  import { createUser } from '#lib/client/index.ts';
  import { getEncrypt } from '#lib/backend/auth.svelte.ts';
  import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from '#lib/password.ts';

  let { data } = $props();

  let stages: Stage<{
    mailActive: boolean;
  }>[] = [
    {
      title: 'Create User',
      content: Information,
      data: {}
    }
  ];

  let mailActive = $state(false);

  $effect(() => {
    data.mailActive.then((active) => {
      mailActive = active;
    });
  });

  const submit = async (rawData: object) => {
    let anyData = rawData as any;
    if (
      !mailActive &&
      (!anyData.password || anyData.password.length < MIN_PASSWORD_LENGTH)
    ) {
      return {
        error: PASSWORD_TOO_SHORT,
        field: 'password'
      };
    }

    let encrypt = getEncrypt();
    if (!encrypt) {
      return {
        error: 'Encryption function not available.',
        field: 'password'
      };
    }

    let encrypted_password = encrypt.encrypt(anyData.password || '');
    anyData.password = encrypted_password || '';

    let res = await createUser({
      body: anyData
    });

    if (!res.data) {
      if (res.response?.status === 409) {
        return {
          error: 'A user with this email already exists.',
          field: 'email'
        };
      } else {
        return { error: 'Error creating user.' };
      }
    } else {
      toast.success('User created successfully.');
      setTimeout(() => {
        goto(`/users/${res.data.uuid}`);
      });
    }
  };
</script>

<MultiStepForm
  {stages}
  onsubmit={submit}
  data={{ mailActive }}
  cancelHref="/users"
/>
