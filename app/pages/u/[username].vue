<script setup lang="ts">
import { computeMetrics } from '#shared/metrics';
import type { EntryWithRelations, Profile, StudioCollection } from '#shared/types';

type PublicProfile = Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url' | 'bio'>;
const route = useRoute();
const { data, error } = await useFetch<{ profile: PublicProfile; entries: EntryWithRelations[]; collections: StudioCollection[] }>(
  () => `/api/public/profiles/${route.params.username}`,
  { key: `profile-${route.params.username}` },
);
if (error.value || !data.value) throw createError({ statusCode: 404, statusMessage: 'Collector not found', fatal: true });

const profile = computed(() => data.value!.profile);
const entries = computed(() => data.value!.entries);
const metrics = computed(() => computeMetrics(entries.value));
const entryName = (id: string) => entries.value.find((e) => e.id === id)?.name ?? '';

const heading = () => `${profile.value.display_name}'s Featherweight collection`;
useShareCard({
  title: () => `${heading()} · FeatherweightFan.com`,
  heading,
  description: () => `${metrics.value.entryCount} Singer Featherweight ${metrics.value.entryCount === 1 ? 'piece' : 'pieces'} collected by ${profile.value.display_name}.`,
  photo: entries.value.map(entryCover).find(Boolean) ?? profile.value.avatar_url,
});
</script>

<template>
  <div class="stack">
    <header class="row who">
      <UserAvatar :url="profile.avatar_url" :name="profile.display_name" :size="84" />
      <div>
        <p class="eyebrow">A collection by</p>
        <h1 class="display">{{ profile.display_name }}</h1>
        <p class="muted">@{{ profile.username }} · {{ metrics.entryCount }} {{ metrics.entryCount === 1 ? 'entry' : 'entries' }}</p>
      </div>
    </header>
    <p v-if="profile.bio" class="bio">{{ profile.bio }}</p>
    <DecoDivider />
    <div class="with-metrics">
      <div class="stack">
        <div v-if="entries.length" class="entry-grid">
          <EntryCard v-for="e in entries" :key="e.id" :entry="e" :to="null" />
        </div>
        <p v-else class="muted">Nothing catalogued yet.</p>
        <section v-if="data!.collections.length" class="stack">
          <h2 class="eyebrow">The Studio</h2>
          <div v-for="c in data!.collections" :key="c.id" class="panel">
            <h3 class="serif coll">{{ c.name }}</h3>
            <p v-if="c.description" class="muted">{{ c.description }}</p>
            <p>{{ c.studio_collection_entries.map((s) => entryName(s.entry_id)).filter(Boolean).join(' · ') }}</p>
          </div>
        </section>
      </div>
      <MetricsColumn :metrics="metrics" :link-base="null" />
    </div>
  </div>
</template>

<style scoped>
.who { gap: 18px; }
h1 { font-size: clamp(2rem, 5vw, 3rem); }
.bio { max-width: 680px; }
.coll { font-size: 1.4rem; font-weight: 600; }
</style>