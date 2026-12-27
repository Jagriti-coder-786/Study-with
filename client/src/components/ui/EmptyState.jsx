export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-12 text-center dark:border-border-dark">
      {Icon && (
        <div className="mb-3 rounded-full bg-sage-50 p-3 text-sage-600 dark:bg-sage-700/20 dark:text-sage-300">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-ink dark:text-ink-dark">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-ink-muted dark:text-ink-darkMuted">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
