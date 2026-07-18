interface ConfigErrorScreenProps {
  errors: string[];
}

export function ConfigErrorScreen({ errors }: ConfigErrorScreenProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="w-full max-w-lg rounded-lg border border-border bg-canvas-raised p-8 shadow-sm">
        <h1 className="text-lg font-semibold text-ink">ProofFlow can&apos;t start</h1>
        <p className="mt-2 text-sm text-ink-muted">
          The app is missing required configuration. Fix the following and reload the page:
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-accent-red">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
