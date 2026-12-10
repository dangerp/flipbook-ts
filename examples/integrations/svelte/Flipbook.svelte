<script lang="ts">
  import { onMount } from 'svelte'
  import { Flipbook, type FlipbookOptions, type FlipbookState } from '@dangerp/flipbook-typescript'

  // The book fills its container: give the parent (or this wrapper's class) a width and height.
  let {
    book = $bindable(),
    onchange,
    ...options
  }: FlipbookOptions & {
    book?: Flipbook
    onchange?: (state: FlipbookState) => void
  } = $props()

  let el: HTMLDivElement

  // onMount only runs in the browser, so this is safe with SvelteKit server rendering.
  onMount(() => {
    const instance = new Flipbook(el, { ...options })
    instance.on('change', (s) => onchange?.(s))
    onchange?.(instance.state)
    book = instance
    return () => {
      instance.destroy()
      book = undefined
    }
  })

  // Later prop changes go through setOptions; never recreate the instance.
  $effect(() => {
    book?.setOptions({ ...options })
  })
</script>

<div bind:this={el} class="flipbook-host"></div>

<style>
  .flipbook-host { width: 100%; height: 100%; }
</style>
