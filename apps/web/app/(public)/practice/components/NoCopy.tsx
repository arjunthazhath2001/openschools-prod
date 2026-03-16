"use client";

import { useEffect } from "react";

export default function NoCopy() {
  useEffect(() => {
    const block = (e: Event) => e.preventDefault();
    document.addEventListener("copy", block);
    document.addEventListener("cut", block);
    document.addEventListener("contextmenu", block);
    return () => {
      document.removeEventListener("copy", block);
      document.removeEventListener("cut", block);
      document.removeEventListener("contextmenu", block);
    };
  }, []);

  return (
    <style>{`
      .practice-no-copy {
        -webkit-user-select: none;
        -moz-user-select: none;
        user-select: none;
      }
    `}</style>
  );
}
