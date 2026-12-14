"use client";

import Home from "@/Home/pages/Home";
import { Suspense } from "react";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-label="Loading"
          className="fixed inset-0 z-[200000] flex items-center justify-center bg-[#f8faf7]"
        >
          <div className="relative flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 rounded-full border-[3px] border-[#dce9d4]" />
            <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-[#3a6328] border-r-[#6a994e]" />
            <span className="absolute inset-2.5 animate-spin rounded-full border-[2.5px] border-transparent border-b-[#3a6328]/70 [animation-direction:reverse] [animation-duration:900ms]" />
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#3a6328]" />
          </div>
        </div>
      }
    >
      <Home />
    </Suspense>
  );
}
