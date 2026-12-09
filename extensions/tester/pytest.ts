export type Counts = { passed: number; failed: number; errors: number; skipped: number }

export const describeCounts = (counts: Counts) =>
  [
    counts.failed && `${counts.failed} failed`,
    counts.errors && `${counts.errors} error${counts.errors === 1 ? '' : 's'}`,
    counts.passed && `${counts.passed} passed`,
    counts.skipped && `${counts.skipped} skipped`,
  ]
    .filter(Boolean)
    .join(', ') || 'no tests ran'

export function pytestSummary(line: string): Counts | undefined {
  if (!/\bin \d+(?:\.\d+)?s/.test(line)) return undefined
  const counts: Counts = { passed: 0, failed: 0, errors: 0, skipped: 0 }
  let found = false
  for (const [, n, kind] of line.matchAll(/(\d+) (passed|failed|errors?|skipped)/g)) {
    const count = Number(n)
    if (kind === 'passed') counts.passed += count
    else if (kind === 'failed') counts.failed += count
    else if (kind.startsWith('error')) counts.errors += count
    else counts.skipped += count
    found = true
  }
  return found || line.includes('no tests ran') ? counts : undefined
}
