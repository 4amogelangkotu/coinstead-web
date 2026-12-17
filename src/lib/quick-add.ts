// Lets the phone tab bar's Add button open the New transaction dialog, which lives on the
// Transactions page. A request made from another page stays pending until that page mounts.

let pending = false;
const listeners = new Set<() => void>();

export function requestQuickAdd() {
  pending = true;
  listeners.forEach((listener) => listener());
}

/** Reads without clearing, so it is safe in a render or useState initializer. */
export function isQuickAddPending() {
  return pending;
}

export function clearQuickAdd() {
  pending = false;
}

/** Calls `listener` on each request made while subscribed. Returns the unsubscribe function. */
export function onQuickAdd(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
