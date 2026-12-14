import Link from "next/link";

export default function HomePage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16"
    >
      <header className="space-y-4">
        <p className="text-sm font-semibold tracking-wider text-amber-400 uppercase">
          Cooperative Accessibility Game
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          SANGAM — The Lost Path
        </h1>
        <p className="text-lg text-slate-300">
          Different perspectives. One shared goal. Designed to be played
          together by a blind player and a Deaf player.
        </p>
      </header>

      <section aria-labelledby="mission-heading" className="mt-10 space-y-4">
        <h2 id="mission-heading" className="text-xl font-semibold text-white">
          Mission Overview
        </h2>
        <p className="text-slate-300">
          A landslide has cut off a remote Himalayan village. Work together
          across sensory channels to interpret the radio riddle, study the old
          map, scout the three mountain paths, and deliver urgent medicine in
          time.
        </p>
      </section>

      <nav aria-label="Main menu" className="mt-10 flex flex-wrap gap-4">
        <Link
          href="/game"
          className="inline-flex items-center justify-center rounded-lg bg-amber-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-amber-300"
        >
          Enter Mission
        </Link>
        <Link
          href="/settings"
          className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-6 py-3 font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
        >
          Accessibility Settings
        </Link>
      </nav>
    </main>
  );
}
