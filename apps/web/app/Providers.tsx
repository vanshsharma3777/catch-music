"use client";

import React from "react";
import { SessionProvider } from "next-auth/react";
import ServiceWorkerRegister from "../components/ServiceWorkerRegister";
import { Toaster } from "sonner";
import { PlayerProvider, GlobalPlayer } from "../components/player";
import ConnectivityProvider from "../components/connectivity/ConnectivityProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <PlayerProvider>
        <ConnectivityProvider>
          <ServiceWorkerRegister />
          {children}
<Toaster position="bottom-center" theme="dark" richColors />
          <GlobalPlayer />
        </ConnectivityProvider>
      </PlayerProvider>
    </SessionProvider>
  );
}
