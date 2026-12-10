"use client";
import React, { useEffect, useState } from "react";

const MOBILE_LANDSCAPE_QUERY =
  "(orientation: landscape) and (max-height: 550px) and (max-width: 1023px)";

const MobileLandscapeGuard = () => {
  const [isMobileLandscape, setIsMobileLandscape] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_LANDSCAPE_QUERY);

    const sync = () => {
      setIsMobileLandscape(mq.matches);
      if (mq.matches) {
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
      } else {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      }
    };

    const tid = setTimeout(sync, 0);
    mq.addEventListener("change", sync);

    return () => {
      clearTimeout(tid);
      mq.removeEventListener("change", sync);
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal={isMobileLandscape ? "true" : undefined}
      aria-hidden={!isMobileLandscape}
      aria-label="Unsupported mobile landscape orientation"
      className="mobile-landscape-guard fixed inset-0 z-[9999] bg-[#141518] text-white flex-col items-center justify-center px-8 py-6 text-center select-none"
    >
      <div className="max-w-md flex flex-col items-center">
        {/* Clean rotate-device icon */}
        <div className="mb-4 w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-brand-yellow">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="6" y="3" width="12" height="18" rx="2.5" />
            <path d="M12 17h.01" />
          </svg>
        </div>

        <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-brand-orange mb-2">
          viewport {"//"} orientation
        </span>

        <h2 className="font-main font-black text-xl sm:text-2xl lowercase tracking-tight text-white mb-2">
          sideways doesn't quite fit.
        </h2>

        <p className="font-main text-xs sm:text-sm leading-relaxed text-white/70 mb-4">
          This layout is built for upright phones and wide desktop screens. Flip
          back to portrait—or hop on desktop—for the full experience.
        </p>
      </div>
    </div>
  );
};

export default MobileLandscapeGuard;
