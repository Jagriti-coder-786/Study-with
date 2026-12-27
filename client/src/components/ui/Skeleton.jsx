export function Skeleton({ className = 'h-4 w-full' }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-surface-muted dark:bg-surface-darkMuted ${className}`}
    />
  );
}
