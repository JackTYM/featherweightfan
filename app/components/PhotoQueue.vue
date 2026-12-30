<script setup lang="ts">
interface PendingPhoto { id: string; part_id: string; r2_key: string; created_at: string; part_name: string; part_number: string | null; username: string | null }

const toast = useToast();
const { ask } = useConfirm();
const authedFetch = useAuthedFetch();
const items = ref<PendingPhoto[]>([]);

// New uploads join the queue after 5 minutes (see server/api/admin/part-photos).
onMounted(async () => {
  try {
    items.value = (await authedFetch<{ items: PendingPhoto[] }>('/api/admin/part-photos')).items;
  } catch (e) {
    toast.error(errorMessage(e));
  }
});

async function review(photo: PendingPhoto, action: 'approve' | 'remove') {
  if (action === 'remove' && !(await ask({ title: 'Reject and delete this photograph?', action: 'Reject and delete' }))) return;
  try {
    await authedFetch(`/api/admin/part-photos/${photo.id}/${action}`, { method: 'POST' });
    items.value = items.value.filter((p) => p.id !== photo.id);
    toast.info(action === 'approve' ? 'Approved. It can take 5 minutes to appear.' : 'Rejected and deleted');
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section v-if="items.length" class="panel stack" aria-labelledby="photo-queue-heading">
    <h2 id="photo-queue-heading" class="eyebrow">Photos to review</h2>
    <ul class="queue">
      <li v-for="p in items" :key="p.id">
        <a :href="thumbUrl(photoUrl(p.r2_key), 1600)" target="_blank" rel="noopener"><img :src="thumbUrl(photoUrl(p.r2_key), 480)" :alt="`Proposed photo of ${p.part_name}`"></a>
        <p><NuxtLink :to="`/parts/${p.part_id}`">{{ p.part_name }}</NuxtLink> <span class="muted">{{ p.part_number }} · from @{{ p.username ?? 'unknown' }} · {{ formatDate(p.created_at) }}</span></p>
        <div class="row">
          <button class="btn btn-primary" type="button" :aria-label="`Approve photo of ${p.part_name}`" @click="review(p, 'approve')">Approve</button>
          <button class="btn" type="button" :aria-label="`Reject photo of ${p.part_name}`" @click="review(p, 'remove')">Reject</button>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.queue { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 18px; }
.queue img { width: 100%; aspect-ratio: 4 / 3; object-fit: contain; border: 1px solid var(--rule); background: var(--ivory); }
</style>
