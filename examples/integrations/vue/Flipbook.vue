<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  Flipbook,
  type FlipbookOptions,
  type FlipbookState,
} from "@dangerp/flipbook-typescript";

// The book fills its container: give this component's root a width and height from the parent.
const props = defineProps<{
  pages: (string | null)[];
  pagesHiRes?: (string | null)[];
  startPage?: number | null;
  forwardDirection?: FlipbookOptions["forwardDirection"];
}>();
const emit = defineEmits<{ change: [state: FlipbookState] }>();

const el = ref<HTMLDivElement>();
let book: Flipbook | undefined;

// Create on the client only (onMounted never runs during server rendering).
onMounted(() => {
  book = new Flipbook(el.value!, { ...props });
  book.on("change", (s) => emit("change", s));
  emit("change", book.state);
});
// Later prop changes go through setOptions; never recreate the instance.
watch(
  () => ({ ...props }),
  (next) => book?.setOptions(next),
);
onBeforeUnmount(() => book?.destroy());

// Expose the commands to a parent (`<Flipbook ref="fb" />` then `fb.value.flipRight()`).
defineExpose({
  flipLeft: () => book?.flipLeft(),
  flipRight: () => book?.flipRight(),
  zoomIn: () => book?.zoomIn(),
  zoomOut: () => book?.zoomOut(),
});
</script>

<template>
  <div ref="el" class="flipbook-host"></div>
</template>

<style scoped>
.flipbook-host {
  width: 100%;
  height: 100%;
}
</style>
