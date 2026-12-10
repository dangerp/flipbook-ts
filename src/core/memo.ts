/** Single-entry memo keyed on argument identity. Used for derived values that several consumers read per state snapshot. */
export function memoLast<A extends object, R>(fn: (a: A) => R): (a: A) => R {
  let lastArg: A | undefined;
  let lastResult: R;
  return (a) => {
    if (a !== lastArg) {
      lastResult = fn(a);
      lastArg = a;
    }
    return lastResult;
  };
}
