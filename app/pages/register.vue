<script setup lang="ts">
useSeoMeta({ title: 'Join · FeatherweightFan.com' });
const toast = useToast();
const { signUpEmail } = useAuth();
const { create } = useProfile();
const form = reactive({ email: '', password: '', display_name: '', username: '' });
const busy = ref(false);
const usernameOk = computed(() => /^[a-z0-9-]{3,30}$/.test(form.username));

async function submit() {
  if (!usernameOk.value) {
    toast.error('Usernames are 3 to 30 lowercase letters, numbers or dashes.');
    return;
  }
  busy.value = true;
  try {
    const res = await signUpEmail(form.email.trim(), form.password, form.display_name.trim());
    if (res.error) throw new Error(res.error.message || 'Sign-up failed.');
    try {
      await create(form.username, form.display_name);
    } catch (e) {
      toast.error(errorMessage(e));
      await navigateTo('/settings?setup=1');
      return;
    }
    await navigateTo('/collection');
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="auth panel">
    <p class="eyebrow">Join the collectors</p>
    <h1 class="display">Create an account</h1>
    <DecoDivider />
    <form class="stack" @submit.prevent="submit">
      <label class="field"><span>Email</span><input v-model="form.email" type="email" autocomplete="email" required></label>
      <label class="field"><span>Password</span><input v-model="form.password" type="password" autocomplete="new-password" minlength="8" required></label>
      <label class="field"><span>Display name</span><input v-model="form.display_name" type="text" autocomplete="name" required></label>
      <label class="field">
        <span>Username</span>
        <input v-model="form.username" type="text" autocapitalize="none" spellcheck="false" required
               @input="form.username = form.username.toLowerCase()">
        <small class="muted">Your public page will be featherweightfan.com/u/{{ form.username || 'your-name' }}</small>
      </label>
      <button class="btn btn-primary" type="submit" :disabled="busy">{{ busy ? 'Creating…' : 'Create account' }}</button>
    </form>
    <p class="muted">Already a member? <NuxtLink to="/login">Sign in</NuxtLink></p>
  </section>
</template>

<style scoped>
.auth { max-width: 440px; margin: 24px auto; }
h1 { font-size: 2.2rem; }
</style>
