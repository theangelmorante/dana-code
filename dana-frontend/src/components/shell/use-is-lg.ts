"use client";

import { useEffect, useState } from "react";

const QUERY = "(min-width: 1024px)";

/** `true` cuando el viewport es `lg` o mayor (Tailwind). En SSR/hidratación inicial es `false`. */
export function useIsLg(): boolean {
  const [isLg, setIsLg] = useState(false);

  useEffect(() => {
    const m = window.matchMedia(QUERY);
    const update = () => setIsLg(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, []);

  return isLg;
}
