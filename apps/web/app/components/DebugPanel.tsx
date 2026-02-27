"use client";

type DebugPanelProps = {
  title: string;
  payload: unknown;
};

const toPrettyJson = (payload: unknown) => {
  try {
    return JSON.stringify(payload, null, 2);
  } catch {
    return String(payload);
  }
};

export function DebugPanel({ title, payload }: DebugPanelProps) {
  const shouldShow =
    process.env.NODE_ENV !== "production"
    || process.env.NEXT_PUBLIC_SHOW_DEBUG_PANEL === "1";

  if (!shouldShow) return null;

  return (
    <section className="mt-6 rounded-2xl border border-[var(--stroke)] bg-[var(--panel-strong)]/50 p-4">
      <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
        Debug
      </p>
      <p className="mt-2 text-sm font-semibold">{title}</p>
      <pre className="mt-3 overflow-x-auto rounded-xl border border-[var(--stroke)] bg-black/30 p-3 text-xs text-[#d6e2ff]">
        {toPrettyJson(payload)}
      </pre>
    </section>
  );
}
