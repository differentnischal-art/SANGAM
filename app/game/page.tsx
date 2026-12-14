import Link from "next/link";

export default function GamePage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16"
    >
      <header className="space-y-3">
        <p className="text-sm font-semibold tracking-wider text-amber-400 uppercase">
          Mission Entry
        </p>
        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          The Lost Path
        </h1>
        <p className="text-slate-300">
          Project scaffold initialized. Gameplay modules, 3D environment,
          accessible audio/caption systems, and local demo mode will be
          connected here.
        </p>
      </header>

      <nav aria-label="Game navigation" className="mt-8 flex flex-wrap gap-4">
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-5 py-2.5 font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
        >
          Back to Main Menu
        </Link>
        <Link
          href="/settings"
          className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-5 py-2.5 font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
        >
          Accessibility Settings
        </Link>
      </nav>
    </main>
  );
}
