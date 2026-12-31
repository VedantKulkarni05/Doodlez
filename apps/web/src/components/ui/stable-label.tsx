/** Both labels contribute to layout; only the active label is visible and announced. */
export function StableLabel({ idle, active, showActive }: { idle: string; active: string; showActive: boolean }) {
  return <span className="stable-label">
    <span data-inactive={showActive || undefined} aria-hidden={showActive || undefined}>{idle}</span>
    <span data-inactive={!showActive || undefined} aria-hidden={!showActive || undefined}>{active}</span>
  </span>;
}
