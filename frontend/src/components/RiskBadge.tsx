const BAND_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  low: { bg: "bg-[#2E7D4F]/10 border-[#2E7D4F]/30", text: "text-[#2E7D4F]", label: "LOW" },
  medium: { bg: "bg-[#B7791F]/10 border-[#B7791F]/30", text: "text-[#B7791F]", label: "MEDIUM" },
  high: { bg: "bg-[#C2540A]/10 border-[#C2540A]/30", text: "text-[#C2540A]", label: "HIGH" },
  critical: { bg: "bg-[#B3261E]/10 border-[#B3261E]/30", text: "text-[#B3261E]", label: "CRITICAL" },
};

export function RiskBadge({
  band,
  score,
}: {
  band: string;
  score?: number;
}) {
  const style = BAND_STYLES[band.toLowerCase()] || BAND_STYLES.low;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${style.bg} ${style.text}`}
    >
      <span>{style.label}</span>
      {typeof score === "number" && <span>{score}</span>}
    </span>
  );
}
