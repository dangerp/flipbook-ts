import { Emitter, type Unsubscribe } from '../core/emitter'
import { resolveOptions, validateOptions } from '../core/options'
import type { FlipbookEvents, FlipbookOptions, FlipbookState, ResolvedOptions, ZoomAt } from '../core/types'

/**
 * Phase 0 skeleton: creates the root element and wires options/events. Behavior arrives phase by phase
 * (see tmp/docs/port-strategy.md); until then the integration suite fails as expected.
 */
export class Flipbook {
  readonly root: HTMLElement
  private options: ResolvedOptions
  private readonly emitter = new Emitter<FlipbookEvents>()

  constructor(container: HTMLElement, options: FlipbookOptions) {
    for (const problem of validateOptions(options)) console.warn(`[flipbook] ${problem}`)
    this.options = resolveOptions(options)
    this.root = container.ownerDocument.createElement('div')
    container.appendChild(this.root)
  }

  get state(): FlipbookState {
    return { page: 0, numPages: 0, canFlipLeft: false, canFlipRight: false, canZoomIn: false, canZoomOut: false }
  }

  setOptions(partial: Partial<FlipbookOptions>): void {
    for (const problem of validateOptions(partial, { required: false })) console.warn(`[flipbook] ${problem}`)
    this.options = resolveOptions({ ...this.options, ...partial })
  }

  on<K extends keyof FlipbookEvents>(name: K, listener: (...args: FlipbookEvents[K]) => void): Unsubscribe {
    return this.emitter.on(name, listener)
  }

  flipLeft(): void {}
  flipRight(): void {}
  zoomIn(_at?: ZoomAt): void {}
  zoomOut(_at?: ZoomAt): void {}
  resize(): void {}

  destroy(): void {
    this.emitter.clear()
    this.root.remove()
  }
}
