"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Home } from "lucide-react";

// Change this if your offline songs page lives at a different route

export default function NotFound() {
  const router = useRouter();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      {/* soft gold glow, same mood as the home page */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] opacity-20 blur-[120px]"
      />

      {/* brand */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center px-6 pt-8">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/cm circular.png"
            alt="CatchMusic"
            width={36}
            height={36}
            className="rounded-full"
          />
          <span className="text-xl font-extrabold tracking-tight text-white">
            CatchMusic
          </span>
        </Link>
      </header>

      {/* content */}
      <section className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <span className="bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] bg-clip-text text-[7rem] font-black leading-none tracking-tighter text-transparent sm:text-[10rem]">
          404
        </span>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          This{" "}
          <span className="bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] bg-clip-text text-transparent">
            track
          </span>{" "}
          doesn&apos;t exist.
        </h1>

        <p className="mt-4 max-w-md text-base text-white/60">
          The page you&apos;re looking for was moved or never made it to the
          playlist.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] px-6 text-sm font-bold text-black shadow-[var(--shadow-premium)] transition hover:-translate-y-0.5 hover:brightness-110 active:scale-95"
          >
            <Home size={16} />
            Back to home
          </Link>

          <button
            type="button"
            onClick={goBack}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-white/5 px-6 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <ArrowLeft size={16} />
            Go back
          </button>

          <Link
            href={"/offline-play"}
            className="inline-flex h-12 items-center gap-2 rounded-full border border-white/10 px-6 text-sm font-semibold text-white/60 transition hover:border-white/20 hover:text-white active:scale-95"
          >
            <Download size={16} />
            Offline songs
          </Link>
        </div>
      </section>
    </main>
  );
}