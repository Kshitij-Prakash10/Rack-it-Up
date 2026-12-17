/** One kind of saved data: where it lives in the browser and in the account, and how two copies combine. */
export interface SyncedKey {
  local: string;
  remote: string;
  guard: (v: unknown) => boolean;
  fallback: unknown;
  merge: (account: never, device: never) => unknown;
}

/**
 * Which copy to keep when a signed-in page loads.
 * - First sign-in on this browser: combine, so nothing saved as a guest is lost.
 * - Already in step: the account wins, so something deleted on another device stays deleted.
 * - Changed here but not sent yet: this browser wins.
 */
export function reconcile(key: SyncedKey, account: unknown, device: unknown, state: { firstSignIn: boolean; unsent: boolean }): unknown {
  const server = key.guard(account) ? account : key.fallback;
  if (state.firstSignIn) return key.merge(server as never, device as never);
  return state.unsent ? device : server;
}
