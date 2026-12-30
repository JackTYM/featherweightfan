<script setup lang="ts">
import type { WishlistItem } from '#shared/types';

// The picture of one wishlist item: the collector's own, else the linked part's.
const props = defineProps<{ item: WishlistItem; partPhoto: string | null }>();
const toast = useToast();
const { ask } = useConfirm();
const { setPhoto } = useWishlist();
const { ensureLiveSession } = useSaveGuard();
const busy = ref(false);
const src = computed(() => (props.item.photo_key ? photoUrl(props.item.photo_key) : props.partPhoto));

async function change(file: File | null) {
  busy.value = true;
  try {
    if (await ensureLiveSession()) await setPhoto(props.item, file);
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}
async function drop() {
  if (await ask({ title: 'Remove this photograph?', detail: 'The file is deleted for good.', action: 'Remove photo' })) await change(null);
}
</script>

<template>
  <div class="pic">
    <div class="shot" :class="{ busy }">
      <img v-if="src" :src="thumbUrl(src, 480)" :alt="item.name" :class="{ borrowed: !item.photo_key }" loading="lazy">
      <FFMonogram v-else :size="36" />
      <span v-if="src && !item.photo_key" class="reference">Reference photo</span>
    </div>
    <p v-if="busy" class="muted" role="status">Saving…</p>
    <ul v-else class="tools">
      <PhotoAdder single compact :label="item.photo_key ? 'Change photo' : 'Add your own photo'" @add="change" />
      <li v-if="item.photo_key"><button type="button" class="link-button" @click="drop">Remove</button></li>
    </ul>
  </div>
</template>

<style scoped>
.pic { width: 180px; display: grid; gap: 6px; align-content: start; }
.shot { position: relative; display: grid; place-items: center; aspect-ratio: 4 / 3; background: var(--blush-wash); border: 1px solid var(--rule); overflow: hidden; }
.shot.busy { opacity: 0.5; }
.shot img { width: 100%; height: 100%; object-fit: cover; }
.shot img.borrowed { object-fit: scale-down; }
.reference { position: absolute; right: 6px; bottom: 6px; padding: 1px 6px; background: var(--paper); color: var(--ink-soft); border: 1px solid var(--rule); font-size: 0.68rem; }
.tools { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 0.86rem; }
.pic p { margin: 0; font-size: 0.86rem; }
</style>
