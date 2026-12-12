/** Single, in-memory handoff across the login route. A different owner consumes
 * and discards it. No browser persistence and no delivery or retry logic. */
export function createNoorSessionHandoff<T>() {
  let pending: { owner: string; value: T } | undefined;
  return {
    hold(owner: string, value: T): void {
      if (owner) pending = { owner, value };
    },
    take(authorizedOwner: string): T | undefined {
      if (!authorizedOwner) return undefined;
      const saved = pending;
      pending = undefined;
      return saved?.owner === authorizedOwner ? saved.value : undefined;
    },
  };
}
