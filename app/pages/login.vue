<script setup lang="ts">
import { safeNext } from '#shared/safeNext';

useSeoMeta({ title: 'Sign in · FeatherweightFan.com' });
const route = useRoute();
const toast = useToast();
const { signInEmail } = useAuth();
const { load } = useProfile();
const form = reactive({ email: '', password: '' });
const busy = ref(false);

const next = computed(() => safeNext(route.query.next));

// Google sends failures back here as ?error=<code>.
onMounted(() => {
  const { error } = route.query;
  if (!error) return;
  toast.error(
    error === 'account_not_linked'
      ? 'That email already has an account here. Sign in with your password instead.'
      : 'Google sign-in did not finish. Please try again.',
  );
});

async function submit() {
  busy.value = true;
  try {
    const res = await signInEmail(form.email.trim(), form.password);
    if (res.error) throw new Error(res.error.message || 'Sign-in failed. Check your email and password.');
    await load();
    await navigateTo(next.value);
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="auth panel">
    <p class="eyebrow">Welcome back</p>
    <h1 class="display">Sign in</h1>
    <DecoDivider />
    <GoogleSignIn :next="next" />
    <form class="stack" @submit.prevent="submit">
      <label class="field"><span>Email</span><input v-model="form.email" type="email" autocomplete="email" required></label>
      <label class="field"><span>Password</span><input v-model="form.password" type="password" autocomplete="current-password" required></label>
      <button class="btn btn-primary" type="submit" :disabled="busy">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
    </form>
    <p class="muted">New here? <NuxtLink :to="{ path: '/register', query: route.query }">Create an account</NuxtLink></p>
  </section>
</template>

<style scoped>
.auth { max-width: 440px; margin: 24px auto; }
h1 { font-size: 2.2rem; }
</style>