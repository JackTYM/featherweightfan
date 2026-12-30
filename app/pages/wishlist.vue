<script setup lang="ts">
import { isUuid } from '#shared/ids';
import type { Part, PartSummary, WishlistItem } from '#shared/types';
import type { StagedPhoto } from '~/utils/stagedPhoto';

useSeoMeta({ title: 'Wishlist · FeatherweightFan.com' });
const route = useRoute();
const toast = useToast();
const wishlist = useWishlist();
const { ensureLiveSession } = useSaveGuard();
const PRIORITIES = [{ value: 1, label: 'High' }, { value: 2, label: 'Normal' }, { value: 3, label: 'Low' }] as const;

const items = usePageCache<WishlistItem[]>('wishlist');
const loading = ref(true); // also while refreshing: adding one meanwhile could lose it from the list
const { loadError, handleLoadError } = useLoadError();
const covers = usePageCache<Record<string, string>>('covers');
const partPhoto = (partId: string | null) => covers.value?.[partId ?? ''] ?? null;
const photo = shallowRef<StagedPhoto | null>(null); // for the item being added; uploads once that is saved
const recropping = ref(false);
function setPhoto(next: StagedPhoto | null) {
  if (photo.value) unstagePhoto(photo.value);
  photo.value = next;
  recropping.value = false;
}
onBeforeUnmount(() => setPhoto(null));
onMounted(async () => { covers.value = await fetchPartCovers(); });
const form = reactive({ part_id: null as string | null, name: '', part_number: '', target_price: '' as number | '', priority: 2 as 1 | 2 | 3, notes: '' });

function choose(p: Pick<Part, 'id' | 'name' | 'part_number'>) {
  Object.assign(form, { part_id: p.id, name: p.name, part_number: p.part_number ?? '' });
}

async function load() {
  loading.value = true;
  loadError.value = null;
  try {
    items.value = await wishlist.list();
  } catch (e) {
    await handleLoadError(e);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  const prefill = (async () => {
    if (!isUuid(route.query.part)) return;
    try {
      const { part } = await $fetch<{ part: Part }>(`/api/public/parts/${route.query.part}`);
      choose(part);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  })();
  await Promise.all([load(), prefill]);
});

const sorted = computed(() => [...(items.value ?? [])].sort((a, b) => a.priority - b.priority || b.created_at.localeCompare(a.created_at)));

const adding = ref(false);
async function add() {
  if (adding.value) return;
  adding.value = true; // before any await, so a double click cannot add twice
  try {
    if (!form.name.trim()) return toast.error('What are you looking for? Add a name.');
    if (!(await ensureLiveSession())) return;
    const item = await wishlist.add({
      part_id: form.part_id,
      name: form.name.trim(),
      part_number: form.part_number.trim() || null,
      target_price: form.target_price === '' ? null : Number(form.target_price),
      notes: form.notes.trim() || null,
      priority: form.priority,
    });
    // It is on the list now, so a photo that fails must not invite adding it again.
    if (photo.value) await wishlist.setPhoto(item, photo.value.file).catch((e) => toast.error(`Added, but the photo could not be saved: ${errorMessage(e)}`));
    items.value!.push(item);
    setPhoto(null);
    Object.assign(form, { part_id: null, name: '', part_number: '', target_price: '', priority: 2, notes: '' });
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    adding.value = false;
  }
}

async function setPriority(item: WishlistItem, value: string) {
  const priority = Number(value) as 1 | 2 | 3;
  try {
    await wishlist.setPriority(item.id, priority);
    item.priority = priority;
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function drop(item: WishlistItem) {
  try {
    await wishlist.remove(item);
    items.value = items.value!.filter((x) => x.id !== item.id);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="stack">
    <div><p class="eyebrow">Still hunting</p><h1 class="display">Wishlist</h1></div>
    <DecoDivider />
    <form class="panel stack" @submit.prevent="add">
      <PartPicker label="Pick from the parts database" @pick="(p: PartSummary) => choose(p)" />
      <p v-if="form.part_id" class="muted">Linked to the parts database. <button type="button" class="link-button" @click="form.part_id = null">Unlink</button></p>
      <div class="form-grid">
        <label class="field"><span>Name</span><input v-model="form.name" type="text" maxlength="200"></label>
        <label class="field"><span>Part #</span><input v-model="form.part_number" type="text" maxlength="40"></label>
        <label class="field"><span>Target price (USD)</span><input v-model="form.target_price" type="number" min="0" max="10000000" step="0.01"></label>
        <label class="field"><span>Priority</span>
          <select v-model.number="form.priority"><option v-for="p in PRIORITIES" :key="p.value" :value="p.value">{{ p.label }}</option></select></label>
      </div>
      <label class="field"><span>Notes</span><input v-model="form.notes" type="text" maxlength="2000"></label>
      <div>
        <p class="field-label">Photo</p>
        <ul class="photo-grid">
          <li v-if="photo">
            <div class="shot"><img :src="photo.url" alt="Your photo"></div>
            <PhotoTools :index="0" :count="1" :disabled="adding" @crop="recropping = true" @remove="setPhoto(null)" />
          </li>
          <template v-else>
            <li v-if="form.part_id && partPhoto(form.part_id)"><LinkedPartPhoto :part-id="form.part_id" :url="partPhoto(form.part_id)!" /></li>
            <PhotoAdder single label="Add a photo" :disabled="adding" @add="(file, original) => setPhoto(stagePhoto(file, original))" />
          </template>
        </ul>
        <PhotoCropper v-if="photo && recropping" :src="photo.originalUrl" :filename="photo.original.name" title="Adjust crop"
          @close="recropping = false" @whole="setPhoto(stagePhoto(photo.original, photo.original))" @crop="(file) => setPhoto(stagePhoto(file, photo!.original))" />
      </div>
      <div><button class="btn btn-primary" type="submit" :disabled="adding || !items || loading">{{ adding ? 'Adding…' : 'Add to wishlist' }}</button></div>
    </form>
    <p v-if="loading && !items" class="muted">Loading your wishlist…</p>
    <LoadError v-else-if="loadError" what="wishlist" :message="loadError" @retry="load" />
    <p v-else-if="!sorted.length" class="muted">Nothing on your wishlist yet.</p>
    <ul v-else class="wish">
      <li v-for="item in sorted" :key="item.id" class="panel">
        <WishlistPhoto :item="item" :part-photo="partPhoto(item.part_id)" />
        <div class="what">
          <p class="pn">{{ item.part_number ? `No. ${item.part_number}` : 'No part #' }}</p>
          <h2 class="serif">{{ item.name }}</h2>
          <p v-if="item.notes" class="muted">{{ item.notes }}</p>
        </div>
        <div class="side">
          <span v-if="item.target_price" class="serif price">≤ {{ formatMoney(item.target_price) }}</span>
          <label class="field"><span>Priority</span>
            <select :value="item.priority" @change="setPriority(item, ($event.target as HTMLSelectElement).value)">
              <option v-for="p in PRIORITIES" :key="p.value" :value="p.value">{{ p.label }}</option>
            </select></label>
          <div class="row">
            <NuxtLink v-if="item.part_id" :to="`/parts/${item.part_id}`">View part</NuxtLink>
            <NuxtLink v-if="item.part_id" :to="`/entry/new?part=${item.part_id}`" class="btn">Got it</NuxtLink>
            <button type="button" class="link-button" @click="drop(item)">Remove</button>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h1 { font-size: clamp(2.2rem, 5vw, 3.2rem); }
.wish { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.wish li { display: flex; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
.pn { margin: 0; font-size: 0.74rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--brass-deep); font-weight: 600; }
.what { flex: 1 1 200px; }
.field-label { margin: 0 0 6px; }
h2 { font-size: 1.4rem; font-weight: 600; }
.side { display: grid; gap: 8px; justify-items: end; }
.price { font-size: 1.2rem; font-weight: 600; }
</style>