import { useEffect, useRef, useState } from "react";
import {
  Flipbook,
  type FlipbookOptions,
  type FlipbookState,
} from "@dangerp/flipbook-typescript";

type Props = Omit<FlipbookOptions, "pages"> & {
  pages: (string | null)[];
  /** Called with the page, page count and what is possible (can flip, can zoom). */
  onChange?: (state: FlipbookState) => void;
  /** Gives you the instance for buttons (`flipLeft`, `zoomIn`, ...); called with `null` on unmount. */
  onReady?: (book: Flipbook | null) => void;
  className?: string;
};

/**
 * The book fills its container, so the container needs a size (set it with `className` or a wrapper).
 * The instance is created once on mount; later prop changes go through `setOptions`.
 */
export function FlipbookView({
  onChange,
  onReady,
  className,
  ...options
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const book = useRef<Flipbook | null>(null);
  const latest = useRef({ options, onChange, onReady });
  latest.current = { options, onChange, onReady };

  useEffect(() => {
    const instance = new Flipbook(el.current!, latest.current.options);
    const off = instance.on("change", (s) => latest.current.onChange?.(s));
    book.current = instance;
    latest.current.onChange?.(instance.state);
    latest.current.onReady?.(instance);
    return () => {
      off();
      instance.destroy(); // also under React strict mode's mount/unmount/mount in development
      book.current = null;
      latest.current.onReady?.(null);
    };
  }, []);

  // Keep the options in sync. A new array literal each render would re-run this: memoize `pages`.
  useEffect(() => {
    book.current?.setOptions(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, Object.values(options));

  return <div ref={el} className={className} />;
}

/** A reader with its own buttons: the book is driven only through the public API. */
export function Reader({ pages }: { pages: string[] }) {
  const [state, setState] = useState<FlipbookState | null>(null);
  const [book, setBook] = useState<Flipbook | null>(null);
  return (
    <div>
      <div style={{ width: "90vw", height: "80vh" }}>
        <FlipbookView pages={pages} onChange={setState} onReady={setBook} />
      </div>
      <button disabled={!state?.canFlipLeft} onClick={() => book?.flipLeft()}>
        Previous
      </button>
      <button disabled={!state?.canFlipRight} onClick={() => book?.flipRight()}>
        Next
      </button>
      <button disabled={!state?.canZoomIn} onClick={() => book?.zoomIn()}>
        Zoom in
      </button>
      {state && (
        <span>
          Page {state.page} of {state.numPages}
        </span>
      )}
    </div>
  );
}
