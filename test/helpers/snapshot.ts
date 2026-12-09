/**
 * Implementation-independent DOM snapshot. Reads only the *public* DOM contract
 * (class names + inline styles), so it works for the legacy Vue build and the port.
 * Runs inside the page: must stay self-contained (no outer references).
 */
export function collectSnapshot() {
  const host = document.getElementById('host') as HTMLElement
  const root = host.firstElementChild as HTMLElement | null
  if (!root) return { mounted: false }

  const norm = (s: string) =>
    s
      .replace(/https?:\/\/[^/"')\s]+/g, '')
      .replace(/data:image\/svg\+xml[^"]*/g, 'data:image/svg+xml')
  const styleOf = (el: Element, props: string[]) => {
    const out: Record<string, string> = {}
    const st = (el as HTMLElement).style
    for (const p of props) {
      const v = st.getPropertyValue(p)
      if (v) out[p] = norm(v)
    }
    return out
  }
  const classes = (el: Element) => Array.from(el.classList).sort()
  const one = (sel: string, ctx: ParentNode = root) => ctx.querySelector(sel)
  const all = (sel: string, ctx: ParentNode = root) => Array.from(ctx.querySelectorAll(sel))

  const viewport = one('.viewport') as HTMLElement
  const container = one('.flipbook-container') as HTMLElement
  const centerWrap = Array.from(container.children).find(
    (c) => !c.classList.contains('click-to-flip'),
  ) as HTMLElement
  const wrapKids = Array.from(centerWrap.children)
  const opacityWrap = wrapKids.find(
    (c) => c.tagName === 'DIV' && !c.classList.contains('bounding-box'),
  )
  const box = one('.bounding-box') as HTMLElement

  return {
    mounted: true,
    viewport: {
      classes: classes(viewport),
      style: styleOf(viewport, ['cursor']),
      scrollLeft: viewport.scrollLeft,
      scrollTop: viewport.scrollTop,
      clientWidth: viewport.clientWidth,
      clientHeight: viewport.clientHeight,
    },
    container: styleOf(container, ['transform']),
    clickToFlip: {
      left: styleOf(one('.click-to-flip.left')!, ['cursor']),
      right: styleOf(one('.click-to-flip.right')!, ['cursor']),
    },
    centerWrap: styleOf(centerWrap, ['transform']),
    fixedPages: all('img.page.fixed').map((img) => ({
      classes: classes(img),
      src: norm((img as HTMLImageElement).getAttribute('src') || ''),
      style: styleOf(img, ['width', 'height', 'left', 'top']),
    })),
    polygonsWrap: opacityWrap ? styleOf(opacityWrap, ['opacity']) : null,
    polygons: all('.polygon').map((p) => {
      const lighting = p.querySelector('.lighting') as HTMLElement | null
      return {
        classes: classes(p),
        style: styleOf(p, [
          'background-image',
          'background-size',
          'background-position',
          'width',
          'height',
          'transform',
          'z-index',
        ]),
        lighting: lighting
          ? {
              display: lighting.style.display || '',
              backgroundImage: norm(lighting.style.getPropertyValue('background-image')),
            }
          : null,
      }
    }),
    boundingBox: styleOf(box, ['left', 'top', 'width', 'height', 'cursor']),
  }
}
