<script setup lang="ts">
import type { ContributionStatus, PartField } from '#shared/constants';

interface AdminItem {
  id: string; part_id: string | null; proposed: Record<string, unknown>; note: string | null; status: ContributionStatus;
  review_note: string | null; created_at: string; username: string | null; current_part: Record<string, unknown> | null;
}

useSeoMeta({ title: 'Moderation · FeatherweightFan.com' });
const toast = useToast();
const authedFetch = useAuthedFetch();
const status = ref<ContributionStatus>('pending');
const items = ref<AdminItem[]>([]);
const notes = reactive<Record<string, string>>({});
const loading = ref(false);
const LABELS: Record<PartField, string> = {
  part_number: 'Part #', alt_part_numbers: 'Other part numbers', name: 'Name', categories: 'Categories', description: 'Description',
  compatibility: 'Compatibility', compatibility_other: 'Other machines', original_finish: 'Original finish', production_country: 'Production country', rarity: 'Rarity',
};
const show = (v: unknown) => (Array.isArray(v) ? v.join(', ') || '—' : v === null || v === undefined || v === '' ? '—' : String(v));

async function load() {
  loading.value = true;
  try {
    items.value = (await authedFetch<{ items: AdminItem[] }>('/api/admin/contributions', { query: { status: status.value } })).items;
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    loading.value = false;
  }
}
onMounted(load);
watch(status, load);

async function review(item: AdminItem, action: 'approve' | 'reject') {
  try {
    const res = await authedFetch<{ partId?: string }>(`/api/admin/contributions/${item.id}/${action}`, { method: 'POST', body: { note: notes[item.id] ?? '' } });
    items.value = items.value.filter((i) => i.id !== item.id);
    toast.info(action === 'approve' ? 'Approved and applied' : 'Rejected');
    if (action === 'approve' && !item.part_id && res.partId) await navigateTo(`/parts/${res.partId}`);
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="stack">
    <div><p class="eyebrow">Parts database</p><h1 class="display">Moderation</h1></div>
    <PhotoQueue />
    <div class="row" role="tablist" aria-label="Status">
      <button v-for="s in ['pending', 'approved', 'rejected'] as const" :key="s" type="button" role="tab" class="chip"
              :class="{ active: status === s }" :aria-selected="status === s" @click="status = s">{{ s }}</button>
    </div>
    <DecoDivider />
    <p v-if="loading" class="muted">Loading…</p>
    <p v-else-if="!items.length" class="muted">Nothing here.</p>
    <article v-for="item in items" :key="item.id" class="panel stack">
      <header>
        <h2 class="serif">
          <NuxtLink v-if="item.part_id" :to="`/parts/${item.part_id}`">{{ show(item.current_part?.name) }}</NuxtLink>
          <template v-else>New part</template>
        </h2>
        <p class="muted">from @{{ item.username ?? 'unknown' }} · {{ formatDate(item.created_at) }}</p>
        <p v-if="item.note">"{{ item.note }}"</p>
      </header>
      <table>
        <thead><tr><th scope="col">Field</th><th scope="col">Current</th><th scope="col">Proposed</th></tr></thead>
        <tbody>
          <tr v-for="(value, key) in item.proposed" :key="key">
            <th scope="row">{{ LABELS[key as PartField] ?? key }}</th>
            <td>{{ show(item.current_part?.[key]) }}</td>
            <td class="proposed">{{ show(value) }}</td>
          </tr>
        </tbody>
      </table>
      <template v-if="item.status === 'pending'">
        <label class="field"><span>Review note (optional, shown to the contributor)</span><input v-model="notes[item.id]" type="text"></label>
        <div class="row">
          <button class="btn btn-primary" type="button" @click="review(item, 'approve')">Approve</button>
          <button class="btn" type="button" @click="review(item, 'reject')">Reject</button>
        </div>
      </template>
      <p v-else-if="item.review_note" class="muted">Review note: "{{ item.review_note }}"</p>
    </article>
  </section>
</template>

<style scoped>
h1 { font-size: clamp(2rem, 5vw, 3rem); }
h2 { font-size: 1.5rem; font-weight: 600; }
.chip { text-transform: capitalize; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 8px; border-bottom: 1px solid var(--rule); vertical-align: top; }
thead th { font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-soft); }
.proposed { background: var(--green-wash); }
</style>
