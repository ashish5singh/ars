export function SpaceBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#1a3f73_0%,#07111f_52%,#04070f_100%)]" />
      <div className="starfield" />
      <div className="absolute -left-20 bottom-[-6rem] h-80 w-80 rounded-full bg-[radial-gradient(circle_at_32%_32%,#ffe3b0,#e8883a_46%,#6e2d12_78%)] opacity-90 shadow-[0_0_90px_#e8883a66]" />
      <div className="absolute right-[-3rem] top-8 h-44 w-44 rounded-full bg-[radial-gradient(circle_at_35%_35%,#e7efff,#6f8cff_48%,#1c2d5c)] opacity-80" />
    </div>
  );
}
