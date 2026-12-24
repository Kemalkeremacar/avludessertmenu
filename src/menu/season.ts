import { useEffect, useState } from "react";

/**
 * Yılbaşı teması bu anda kendiliğinden kapanır: 1 Ocak 2027 00:00, Türkiye saati.
 * Gelecek yıl yeniden açmak için yalnızca bu tarihi değiştirmek yeterli.
 */
export const NEW_YEAR = Date.parse("2027-01-01T00:00:00+03:00");

/** Yalnızca geliştirme ortamında: /?tarih=2026-12-31T23:59:50 ile saati dene. */
const offset = (() => {
  if (!import.meta.env.DEV) return 0;
  const value = new URLSearchParams(window.location.search).get("tarih");
  const time = value ? Date.parse(`${value}+03:00`) : NaN;
  return Number.isNaN(time) ? 0 : time - Date.now();
})();

export const now = () => Date.now() + offset;

/** Sayfa gece yarısı açık kalmışsa ya da telefon uykudan uyanırsa da kapanır. */
export function useFestive(): boolean {
  const [festive, setFestive] = useState(() => now() < NEW_YEAR);

  useEffect(() => {
    if (!festive) return;
    let timer = 0;
    const check = () => {
      window.clearTimeout(timer);
      const left = NEW_YEAR - now();
      if (left <= 0) setFestive(false);
      else timer = window.setTimeout(check, Math.min(left, 3_600_000));
    };
    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [festive]);

  return festive;
}
