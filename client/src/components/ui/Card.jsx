export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`card-base relative overflow-hidden p-6 transition-all duration-200 hover:border-sage-300/70 hover:shadow-soft dark:hover:border-sage-700/60 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
