<script setup lang="ts">
import { nextSortOrder } from '#shared/ordering';
import type { StudioCollection } from '#shared/types';

const props = defineProps<{ entryId: string; initial: string[] }>();
const toast = useToast();
const studio = useStudio();
const collections = ref<StudioCollection[]>([]);
const member = ref(new Set(props.initial));

onMounted(async () => {
  try {
    collections.value = await studio.list();
  } catch (e) {
    toast.error(errorMessage(e));
  }
});

async function toggle(c: StudioCollection, checked: boolean) {
  try {
    if (checked) {
      await studio.addEntry(c.id, props.entryId, nextSortOrder(c.studio_collection_entries));
      member.value = new Set([...member.value, c.id]);
    } else {
      await studio.removeEntry(c.id, props.entryId);
      member.value = new Set([...member.value].filter((x) => x !== c.id));
    }
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
</script>

<template>
  <section class="panel stack" aria-labelledby="studio-heading">
    <h2 id="studio-heading" class="eyebrow">In The Studio</h2>
    <div v-if="collections.length">
      <label v-for="c in collections" :key="c.id" class="check">
        <input type="checkbox" :checked="member.has(c.id)" @change="toggle(c, ($event.target as HTMLInputElement).checked)">
        {{ c.name }}
      </label>
    </div>
    <p v-else class="muted">You have no collections yet. <NuxtLink to="/studio">Create one in The Studio</NuxtLink>.</p>
  </section>
</template>