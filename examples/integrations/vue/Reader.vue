<script setup lang="ts">
import { ref } from "vue";
import type { FlipbookState } from "@dangerp/flipbook-typescript";
import Flipbook from "./Flipbook.vue";

defineProps<{ pages: string[] }>();
const state = ref<FlipbookState>();
const book = ref<InstanceType<typeof Flipbook>>();
</script>

<template>
  <div style="width: 90vw; height: 80vh">
    <Flipbook ref="book" :pages="pages" @change="(s) => (state = s)" />
  </div>
  <button :disabled="!state?.canFlipLeft" @click="book?.flipLeft()">
    Previous
  </button>
  <button :disabled="!state?.canFlipRight" @click="book?.flipRight()">
    Next
  </button>
  <button :disabled="!state?.canZoomIn" @click="book?.zoomIn()">Zoom in</button>
  <span v-if="state">Page {{ state.page }} of {{ state.numPages }}</span>
</template>
