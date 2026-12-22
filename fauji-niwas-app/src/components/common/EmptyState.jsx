/**
 * Reusable Empty State Display
 */
export default function EmptyState({ icon = '📍', title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="text-3xl mb-2 opacity-75">{icon}</div>
      {title && (
        <div className="text-sm font-bold mb-1" style={{ color: 'var(--text)' }}>
          {title}
        </div>
      )}
      {description && (
        <p className="text-xs max-w-[260px] leading-relaxed" style={{ color: 'var(--muted)' }}>
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
