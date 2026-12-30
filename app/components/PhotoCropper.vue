<script setup lang="ts">
// Drag / zoom cropper, after the one in corvette-positraction. The frame has the shape of the entry cards.
// `round` is for avatars: a square with the circle that will show.
const props = defineProps<{ src: string; filename: string; title: string; round?: boolean }>();
const emit = defineEmits<{ close: []; whole: []; crop: [file: File] }>();

const MAX_ZOOM = 4;
const dialog = ref<HTMLDialogElement | null>(null);
const frameEl = ref<HTMLElement | null>(null);
const imgEl = ref<HTMLImageElement | null>(null);
const ready = ref(false);
const failed = ref(false);
const frame = reactive({ w: 0, h: 0 });
const natural = reactive({ w: 0, h: 0 });
const base = ref(1); // scale at which the photo just covers the frame
const zoom = ref(1);
const pan = reactive({ x: 0, y: 0 });
const scale = computed(() => base.value * zoom.value);

function clampPan() {
  pan.x = Math.min(0, Math.max(frame.w - natural.w * scale.value, pan.x));
  pan.y = Math.min(0, Math.max(frame.h - natural.h * scale.value, pan.y));
}

/** Zooms around a point of the frame, so what is under the cursor (or fingers) stays there. */
function zoomTo(value: number, x = frame.w / 2, y = frame.h / 2) {
  const next = Math.min(MAX_ZOOM, Math.max(1, value));
  const ratio = next / zoom.value;
  pan.x = x - (x - pan.x) * ratio;
  pan.y = y - (y - pan.y) * ratio;
  zoom.value = next;
  clampPan();
}

function fit() {
  if (!frameEl.value || !natural.w || frameEl.value.clientWidth === frame.w) return;
  frame.w = frameEl.value.clientWidth;
  frame.h = frameEl.value.clientHeight;
  base.value = Math.max(frame.w / natural.w, frame.h / natural.h);
  zoom.value = 1;
  pan.x = (frame.w - natural.w * base.value) / 2;
  pan.y = (frame.h - natural.h * base.value) / 2;
}

function onLoad() {
  natural.w = imgEl.value!.naturalWidth;
  natural.h = imgEl.value!.naturalHeight;
  fit();
  ready.value = true;
}

function local(e: { clientX: number; clientY: number }) {
  const box = frameEl.value!.getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top };
}
function onWheel(e: WheelEvent) {
  const { x, y } = local(e);
  if (ready.value) zoomTo(zoom.value * (1 - e.deltaY * 0.0018), x, y);
}

// One pointer drags; two pinch.
const pointers = new Map<number, { x: number; y: number }>();
function grip() {
  const [a, b] = [...pointers.values()];
  return b ? { x: (a!.x + b.x) / 2, y: (a!.y + b.y) / 2, spread: Math.hypot(a!.x - b.x, a!.y - b.y) } : { ...a!, spread: 0 };
}
function onDown(e: PointerEvent) {
  if (!ready.value) return;
  frameEl.value!.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, local(e));
}
function onMove(e: PointerEvent) {
  if (!pointers.has(e.pointerId)) return;
  const before = grip();
  pointers.set(e.pointerId, local(e));
  const after = grip();
  pan.x += after.x - before.x;
  pan.y += after.y - before.y;
  clampPan();
  if (before.spread && after.spread) zoomTo(zoom.value * (after.spread / before.spread), after.x, after.y);
}
function onUp(e: PointerEvent) {
  pointers.delete(e.pointerId);
}
function nudge(dx: number, dy: number) {
  pan.x += dx;
  pan.y += dy;
  clampPan();
}

async function confirm() {
  const w = frame.w / scale.value;
  const h = frame.h / scale.value;
  const shrink = Math.min(1, MAX_PHOTO_EDGE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * shrink));
  canvas.height = Math.max(1, Math.round(h * shrink));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(imgEl.value!, -pan.x / scale.value, -pan.y / scale.value, w, h, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) {
    failed.value = true;
    return;
  }
  emit('crop', new File([blob], props.filename.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' }));
}

onMounted(() => {
  dialog.value!.showModal();
  window.addEventListener('resize', fit);
});
onBeforeUnmount(() => window.removeEventListener('resize', fit));
</script>

<template>
  <dialog ref="dialog" aria-labelledby="crop-heading" @cancel.prevent="emit('close')">
    <div class="stack">
      <h2 id="crop-heading" class="eyebrow">{{ title }}</h2>
      <div ref="frameEl" class="frame" :class="{ round }" tabindex="0" role="group" aria-label="Photo position. Use the arrow keys to move the photo."
        @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @wheel.prevent="onWheel"
        @keydown.left.prevent="nudge(12, 0)" @keydown.right.prevent="nudge(-12, 0)" @keydown.up.prevent="nudge(0, 12)" @keydown.down.prevent="nudge(0, -12)">
        <img ref="imgEl" :src="src || undefined" alt="" crossorigin="anonymous" draggable="false" :class="{ ready }"
          :style="{ width: `${natural.w}px`, height: `${natural.h}px`, transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})` }"
          @load="onLoad" @error="failed = true">
        <p v-if="failed || !ready" class="muted" role="status">{{ failed ? 'That photo could not be opened.' : 'Loading…' }}</p>
      </div>
      <label class="zoom"><span class="field-label">Zoom</span>
        <input :value="zoom" type="range" min="1" :max="MAX_ZOOM" step="0.01" :disabled="!ready" @input="zoomTo(Number(($event.target as HTMLInputElement).value))"></label>
      <p class="muted hint">Drag to move. Pinch, scroll or slide to zoom.</p>
      <div class="row actions">
        <button type="button" class="btn btn-quiet" @click="emit('close')">Cancel</button>
        <button v-if="!round" type="button" class="btn" :disabled="!ready" @click="emit('whole')">Keep whole photo</button>
        <button type="button" class="btn btn-primary" :disabled="!ready || failed" @click="confirm">Use this crop</button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
dialog { width: min(560px, calc(100vw - 24px)); padding: 20px; background: var(--paper); color: var(--ink); border: 1px solid var(--brass); border-radius: var(--radius); }
dialog::backdrop { background: rgb(28 28 26 / 0.6); }
.frame { position: relative; width: 100%; aspect-ratio: 4 / 3; overflow: hidden; background: var(--blush-wash); border: 1px solid var(--rule); touch-action: none; cursor: grab; }
.frame.round { max-width: 340px; margin: 0 auto; aspect-ratio: 1; }
.frame.round::after { content: ''; position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 0 0 200px rgb(28 28 26 / 0.5); pointer-events: none; }
.frame:active { cursor: grabbing; }
.frame img { position: absolute; top: 0; left: 0; max-width: none; transform-origin: 0 0; visibility: hidden; user-select: none; -webkit-user-drag: none; }
.frame img.ready { visibility: visible; }
.frame p { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; }
.zoom { display: flex; align-items: center; gap: 12px; }
.zoom input { flex: 1; accent-color: var(--brass-deep); }
.hint { margin: 0; font-size: 0.82rem; text-align: center; }
.actions { justify-content: flex-end; gap: 8px; }
.actions .btn { padding: 11px 14px; justify-content: center; }
@media (max-width: 520px) { .actions .btn { flex: 1 0 auto; } }
</style>
