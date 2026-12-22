export default function ConfidenceRing({ percent }: { percent: number }) {
  return (
    <div
      className="grid h-full w-full place-items-center rounded-full text-sm text-foreground"
      style={{ background: `conic-gradient(#2D5A42 ${percent}%, #E4EBE6 0)` }}
      role="meter"
      aria-label="Model confidence"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span className="grid h-[84%] w-[84%] place-items-center rounded-full bg-card">
        {percent}%
      </span>
    </div>
  );
}
