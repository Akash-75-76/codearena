/** One mark for each test. It shows how far a submission got before it failed. */
export function Track({ passed, total, label }: { passed: number; total: number; label?: string }) {
  return (
    <span className="track" role="img" aria-label={label ?? `${passed} of ${total} tests passed`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < passed ? "ok" : i === passed ? "bad" : ""} />
      ))}
    </span>
  );
}
