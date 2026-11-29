import { useCallback, useEffect, useRef, useState } from "react";

interface Focusable {
  isConnected: boolean;
  focus: () => void;
}

/**
 * QA-1 (release candidate #79): pick where focus should go after an action finished.
 * Focus is moved only when it was lost (it sits on <body> or nowhere), which happens when the
 * button the user pressed was removed or disabled. If the user already moved focus elsewhere,
 * it is left alone. The first candidate still in the document wins.
 */
export function chooseFocusTarget<T extends Focusable>(
  activeElement: unknown,
  body: unknown,
  candidates: Array<T | null | undefined>,
): T | null {
  const active = activeElement as { disabled?: unknown; isConnected?: unknown } | null | undefined;
  const focusWasLost = active === null || active === undefined || active === body
    // Some browsers keep a just-disabled or just-removed button as activeElement.
    || active.disabled === true || active.isConnected === false;
  if (!focusWasLost) return null;
  return candidates.find((el): el is T => !!el && el.isConnected) ?? null;
}

/**
 * Returns `requestFocus`; call it when an action has finished. After the next render, focus moves
 * to the first connected candidate (for example the outcome message, then the page heading).
 * Candidates must be focusable, e.g. `tabIndex={-1}` on a status paragraph or heading.
 */
export function useFocusAfterAction(getCandidates: () => Array<HTMLElement | null | undefined>): () => void {
  const [tick, setTick] = useState(0);
  const getter = useRef(getCandidates);
  getter.current = getCandidates;

  useEffect(() => {
    if (tick === 0 || typeof document === "undefined") return;
    chooseFocusTarget(document.activeElement, document.body, getter.current())?.focus();
  }, [tick]);

  return useCallback(() => setTick(value => value + 1), []);
}
