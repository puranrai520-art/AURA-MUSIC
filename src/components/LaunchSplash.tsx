"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AuraLoader } from "@/components/AuraLoader";
import { AuraLogo } from "@/components/AuraLogo";
import { usePlayerStore } from "@/store/usePlayerStore";

export function LaunchSplash() {
  const [visible, setVisible] = useState(true);
  const loaderStyle = usePlayerStore((s) => s.loaderStyle);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: "easeOut" } }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#040509] select-none cursor-pointer"
          aria-label="AURA loading"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 44%, rgba(var(--accent-rgb),0.22) 0%, rgba(4,5,9,0) 60%)",
            }}
          />

          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="relative z-10 flex flex-col items-center gap-5"
          >
            <AuraLogo size={64} pulse />
            <div className="text-center">
              <p className="font-display text-2xl font-extrabold tracking-[0.26em] text-white">
                AU<span className="text-accent">RA</span>
              </p>
              <p className="mt-1 text-[11px] font-medium tracking-widest uppercase text-[#94A3B8]">
                Obsidian Dark · Neon Lyrics
              </p>
            </div>
            <AuraLoader variant={loaderStyle} label="Syncing your frequency..." />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
