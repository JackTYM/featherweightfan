<script setup lang="ts">
import { ownedAvatarKey } from '#shared/uploads';

useSeoMeta({ title: 'Settings · FeatherweightFan.com' });
const toast = useToast();
const { session, signOut } = useAuth();
const { profile, create, update, reset } = useProfile();
const { upload, removeObject } = useR2Upload();
const setup = computed(() => !profile.value);
const form = reactive({
  username: profile.value?.username ?? '',
  display_name: profile.value?.display_name ?? String(session.value?.user?.name ?? ''),
  bio: profile.value?.bio ?? '',
  is_public: profile.value?.is_public ?? false,
});
const saving = ref(false);
const uploadingAvatar = ref(false);

async function save() {
  saving.value = true;
  try {
    if (setup.value) {
      await create(form.username, form.display_name);
      toast.info('Welcome to FeatherweightFan!');
      await navigateTo('/collection');
    } else {
      await update({
        username: form.username.trim().toLowerCase(),
        display_name: form.display_name.trim(),
        bio: form.bio.trim() || null,
        is_public: form.is_public,
      });
      toast.info('Profile saved');
    }
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    saving.value = false;
  }
}

async function onAvatar(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || uploadingAvatar.value) return;
  uploadingAvatar.value = true;
  try {
    const previousUrl = profile.value?.avatar_url;
    const { publicUrl, key } = await upload('avatar', null, file);
    try {
      await update({ avatar_url: publicUrl });
    } catch (e) {
      await removeObject(key).catch(() => {}); // best effort: the new object is unreferenced
      throw e;
    }
    toast.info('Avatar updated');
    // Best effort: drop the replaced avatar, but only if it is one of ours.
    const oldKey = ownedAvatarKey(String(profile.value?.id), previousUrl, useRuntimeConfig().public.r2PublicBaseUrl as string);
    if (oldKey && oldKey !== key) await removeObject(oldKey).catch(() => {});
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    uploadingAvatar.value = false;
    input.value = '';
  }
}

async function logout() {
  try {
    await signOut();
    reset();
    await navigateTo('/');
  } catch (e) {
    toast.error(`Could not sign out: ${errorMessage(e)}`);
  }
}
</script>

<template>
  <section class="settings stack">
    <div>
      <p class="eyebrow">{{ setup ? 'One last step' : 'Your account' }}</p>
      <h1 class="display">{{ setup ? 'Choose your username' : 'Settings' }}</h1>
    </div>
    <DecoDivider />
    <form class="panel stack" @submit.prevent="save">
      <label class="field"><span>Display name</span><input v-model="form.display_name" type="text" maxlength="100" required></label>
      <label class="field">
        <span>Username</span>
        <input v-model="form.username" type="text" autocapitalize="none" spellcheck="false" maxlength="30" pattern="[a-z0-9\-]{3,30}" title="3 to 30 lowercase letters, numbers or dashes" required
               @input="form.username = form.username.toLowerCase()">
      </label>
      <template v-if="!setup">
        <label class="field"><span>About you</span><textarea v-model="form.bio" maxlength="1000" /></label>
        <label class="check">
          <input v-model="form.is_public" type="checkbox">
          Share my collection publicly
        </label>
        <p class="muted">
          When shared, anyone can see your catalogue, Studio collections and values at
          <NuxtLink :to="`/u/${profile?.username}`">featherweightfan.com/u/{{ profile?.username }}</NuxtLink>.
          Your notes are never shown, and documents are never shown on your public page.
        </p>
      </template>
      <div class="row">
        <button class="btn btn-primary" type="submit" :disabled="saving">{{ setup ? 'Continue' : 'Save profile' }}</button>
      </div>
    </form>
    <div v-if="!setup" class="panel stack">
      <label class="field"><span>Avatar (JPEG, PNG or WebP)</span><input type="file" accept="image/jpeg,image/png,image/webp" :disabled="uploadingAvatar" @change="onAvatar"></label>
      <div><button class="btn" type="button" @click="logout">Sign out</button></div>
    </div>
  </section>
</template>

<style scoped>
.settings { max-width: 620px; }
h1 { font-size: 2.2rem; }
</style>