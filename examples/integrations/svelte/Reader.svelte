<script lang="ts">
  import type { Flipbook as FlipbookInstance, FlipbookState } from '@dangerp/flipbook-typescript'
  import Flipbook from './Flipbook.svelte'

  let { pages }: { pages: string[] } = $props()
  let book = $state<FlipbookInstance>()
  let info = $state<FlipbookState>()
</script>

<div style="width: 90vw; height: 80vh">
  <Flipbook {pages} bind:book onchange={(s) => (info = s)} />
</div>
<button disabled={!info?.canFlipLeft} onclick={() => book?.flipLeft()}>Previous</button>
<button disabled={!info?.canFlipRight} onclick={() => book?.flipRight()}>Next</button>
<button disabled={!info?.canZoomIn} onclick={() => book?.zoomIn()}>Zoom in</button>
{#if info}<span>Page {info.page} of {info.numPages}</span>{/if}
