import { useEffect, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { NEW_YEAR, now } from "./season";

const BULBS = 15;
const SWAGS = 3;
const COLORS = ["#ffcf5c", "#ff5a4f", "#7fd08a", "#ffcf5c", "#ff9ab0"];

/** Hero'nun üstünden sarkan ampul dizisi. */
export function Lights() {
  const sag = (x: number) => {
    const local = (x * SWAGS) % 1;
    return 4 * local * (1 - local);
  };
  return (
    <div className="mn-lights" aria-hidden="true">
      <svg viewBox="0 0 300 40" preserveAspectRatio="none">
        <path
          d={Array.from({ length: SWAGS }, (_, i) => `M${i * 100} 0q50 68 100 0`).join("")}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {Array.from({ length: BULBS }, (_, i) => {
        const x = (i + 0.5) / BULBS;
        return (
          <i
            key={i}
            style={{
              left: `${x * 100}%`,
              top: `${sag(x) * 34}px`,
              color: COLORS[i % COLORS.length],
              animationDelay: `${-((i * 7) % 11) * 0.37}s`,
            }}
          />
        );
      })}
    </div>
  );
}

const UNITS = {
  tr: ["gün", "saat", "dk", "sn"],
  en: ["days", "hrs", "min", "sec"],
};

export function Countdown() {
  const { lang } = useLanguage();
  const [left, setLeft] = useState(() => NEW_YEAR - now());

  useEffect(() => {
    const timer = window.setInterval(() => setLeft(NEW_YEAR - now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const s = Math.max(0, Math.floor(left / 1000));
  const parts = [
    Math.floor(s / 86400),
    Math.floor(s / 3600) % 24,
    Math.floor(s / 60) % 60,
    s % 60,
  ];

  return (
    <div className="mn-countdown" role="timer" aria-live="off">
      <p>{lang === "tr" ? "2027'ye kalan" : "Until 2027"}</p>
      <div>
        {parts.map((value, i) => (
          <span key={UNITS.tr[i]}>
            <b key={value}>{String(value).padStart(2, "0")}</b>
            {UNITS[lang][i]}
          </span>
        ))}
      </div>
    </div>
  );
}
