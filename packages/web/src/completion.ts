/** "ukończone 8 z 9"; null when everything worked out. */
export function completedText(total: number, unfinished: number): string | null {
  if (!total || !unfinished) return null;
  return `ukończone ${total - unfinished} z ${total}`;
}

export function percent(part: number, total: number): number {
  return total ? Math.round(part / total * 100) : 0;
}

/** "udane 12 z 13 (92%)" for an element; null when nothing was recorded. */
export function successText(count: number, failed: number): string | null {
  if (!count) return null;
  const done = count - failed;
  return `udane ${done} z ${count} (${percent(done, count)}%)`;
}
