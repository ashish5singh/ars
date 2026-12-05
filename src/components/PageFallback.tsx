export function PageFallback({ label }: { label: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl items-center px-6">
      <p className="text-3xl font-bold">{label}</p>
    </main>
  );
}
