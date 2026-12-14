"use client";

import Link from "next/link";
import { History } from "lucide-react";
import { chip, chipIcon } from "./chipStyles";

export default function HistoryChip() {
  return (
    <Link href="/history" className={chip}>
      <span className={chipIcon}>
        <History size={20} />
      </span>
      <span className="text-left">
        <span className="block text-sm font-bold text-pri">History</span>
        <span className="block text-xs text-sec">Recently played</span>
      </span>
    </Link>
  );
}