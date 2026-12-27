export function FormField({ label, htmlFor, error, children }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-sm font-medium text-ink dark:text-ink-dark"
        >
          {label}
        </label>
      )}
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className = '', error, ...props }) {
  return (
    <input
      className={`input-base ${
        error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''
      } ${className}`}
      {...props}
    />
  );
}
