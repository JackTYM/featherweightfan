<script setup lang="ts">
useSeoMeta({ title: 'The Studio · FeatherweightFan.com' });
const toast = useToast();
const studio = useStudio();
const { list: listEntries, cached: cachedEntries } = useEntries();
const { ensureLiveSession } = useSaveGuard();
const collections = computed(() => studio.cached.value ?? []);
const entries = computed(() => cachedEntries.value ?? []);
const form = reactive({ name: '', description: '' });
const loading = ref(true); // also while refreshing: creating one meanwhile could lose it from the list
const { loadError, handleLoadError } = useLoadError();

async function load() {
  loading.value = true;
  loadError.value = null;
  try {
    await Promise.all([studio.list(), listEntries()]);
  } catch (e) {
    await handleLoadError(e);
  } finally {
    loading.value = false;
  }
}
onMounted(load);

const creating = ref(false);
async function createOne() {
  if (creating.value) return;
  creating.value = true; // before any await, so a double click cannot create twice
  try {
    if (!form.name.trim()) return toast.error('Give the collection a name.');
    if (!(await ensureLiveSession())) return;
    await studio.create(form.name.trim(), form.description.trim() || null);
    Object.assign(form, { name: '', description: '' });
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <section class="stack">
    <div><p class="eyebrow">Curate</p><h1 class="display">The Studio</h1>
      <p class="muted">Group similar pieces together: all your hemmers, a boxed set, everything in black japanning.</p></div>
    <DecoDivider />
    <form class="panel form-grid" @submit.prevent="createOne">
      <label class="field"><span>Collection name</span><input v-model="form.name" type="text" maxlength="200"></label>
      <label class="field"><span>Description</span><input v-model="form.description" type="text" maxlength="2000"></label>
      <div class="form-action"><button class="btn btn-primary" type="submit" :disabled="creating || loading">Create collection</button></div>
    </form>
    <p v-if="loading && !collections.length" class="muted">Loading…</p>
    <LoadError v-else-if="loadError" what="collections" :message="loadError" @retry="load" />
    <p v-else-if="!collections.length" class="muted">No collections yet. Create your first above.</p>
    <div v-else class="grid">
      <NuxtLink v-for="c in collections" :key="c.id" :to="`/studio/${c.id}`" class="coll">
        <div class="cover">
          <img v-if="collectionCover(c, entries)" :src="thumbUrl(collectionCover(c, entries)!, 480)" alt="">
          <FFMonogram v-else :size="48" />
        </div>
        <h2 class="serif">{{ c.name }}</h2>
        <p class="muted">{{ c.studio_collection_entries.length }} {{ c.studio_collection_entries.length === 1 ? 'entry' : 'entries' }}</p>
      </NuxtLink>
    </div>
  </section>
</template>

<style scoped>
h1 { font-size: clamp(2.2rem, 5vw, 3.2rem); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px; }
.coll { display: grid; gap: 4px; padding: 10px; background: var(--paper); border: 1px solid var(--rule); color: var(--ink); text-decoration: none; box-shadow: var(--shadow-card); }
.coll:hover { border-color: var(--brass); }
.cover { aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--blush-wash); overflow: hidden; }
.cover img { width: 100%; height: 100%; object-fit: cover; }
h2 { font-size: 1.35rem; font-weight: 600; }
</style>