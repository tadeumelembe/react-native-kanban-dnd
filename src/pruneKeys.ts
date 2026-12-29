/** Deletes the entries of `record` whose key isn't in `keys`. Mutates `record`. */
export function pruneKeys<T extends Record<string, unknown>>(record: T, keys: string[]): T {
  'worklet';
  const keep = new Set(keys);
  for (const key of Object.keys(record)) {
    if (!keep.has(key)) delete record[key];
  }
  return record;
}
