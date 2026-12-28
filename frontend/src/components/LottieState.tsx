import { CheckCircle2, Radar, UploadCloud } from "lucide-react";

const ICONS = {
  radar: Radar,
  shield: CheckCircle2,
  upload: UploadCloud,
} as const;

export function LottieState({
  type,
  size = 48,
}: {
  type: keyof typeof ICONS;
  size?: number;
}) {
  const Icon = ICONS[type];
  return (
    <div
      style={{ width: size, height: size }}
      className="mx-auto flex items-center justify-center rounded-[6px] border border-[#E3E0D5] bg-[#F7F6F0] text-[#1F3D2B]"
      aria-hidden="true"
    >
      <Icon className="w-6 h-6" />
    </div>
  );
}
