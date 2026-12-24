import type { ReactNode } from "react";

/** Tek renk çizimler: dolgu currentColor, iç çizgiler katın kendi rengi (.cut). */
const ART = {
  cup: (
    <>
      <path d="M16 40h54v22a22 22 0 0 1-22 22H38a22 22 0 0 1-22-22z" />
      <path className="line" d="M70 46h6a10 10 0 0 1 0 20h-8M32 30c-6-7 5-10 0-18M50 30c-6-7 5-10 0-18" />
      <path d="M12 88h62a4 4 0 0 1 0 6H12a4 4 0 0 1 0-6z" />
    </>
  ),
  bean: (
    <g transform="rotate(38 50 50)">
      <ellipse cx="50" cy="50" rx="30" ry="42" />
      <path className="cut" d="M52 8c-16 16 14 26-2 44s10 24-4 40" />
    </g>
  ),
  strawberry: (
    <>
      <path d="M50 94C24 82 12 56 18 38c5-14 22-15 32-8 10-7 27-6 32 8 6 18-6 44-32 56z" />
      <path className="cut" d="M34 48v5M50 44v5M66 48v5M42 63v5M58 63v5M50 78v5" />
      <path d="M50 28C40 32 30 28 26 20c8-4 14-2 18 2 0-8 2-13 6-17 4 4 6 9 6 17 4-4 10-6 18-2-4 8-14 12-24 8z" />
    </>
  ),
  citrus: (
    <>
      <circle cx="50" cy="50" r="44" />
      <circle className="cut" cx="50" cy="50" r="35" />
      <path className="cut" d="M50 15v70M15 50h70M25 25l50 50M75 25 25 75" />
    </>
  ),
  leaf: (
    <>
      <path d="M12 88C6 44 34 10 90 10c2 54-30 86-78 78z" />
      <path className="cut" d="M14 86 70 30M34 66V42M34 66h26M50 50V32M50 50h20" />
    </>
  ),
  star: (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 45} 50 50)`} d="M50 48C40 34 42 16 50 5c8 11 10 29 0 43z" />
      ))}
      <circle className="cut" cx="50" cy="50" r="5" />
    </>
  ),
  cake: (
    <>
      <path d="M8 46 66 18c14 2 24 12 26 28v40a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" />
      <path className="cut" d="M8 48h84M8 68h84" />
      <circle cx="58" cy="13" r="9" />
    </>
  ),
  cone: (
    <>
      <path d="M28 50h44L52 95a2 2 0 0 1-4 0z" />
      <path d="M22 48a9 9 0 0 1 2-17 27 27 0 0 1 52 0 9 9 0 0 1 2 17c-5 3-9 1-12-2-4 6-11 6-16 0-5 6-12 6-16 0-3 3-7 5-12 2z" />
      <path className="cut" d="m38 56 20 22M62 56 44 76" />
    </>
  ),
  glass: (
    <>
      <path d="M22 30h56l-7 58a6 6 0 0 1-6 6H35a6 6 0 0 1-6-6z" />
      <path className="line" d="M52 30 60 6h14" />
      <path className="cut" d="M25 44h50M38 56h12v12H38zM54 70h10v10H54z" />
    </>
  ),
  toast: (
    <>
      <path d="M24 92a6 6 0 0 1-6-6V48C2 40 8 10 34 10h32c26 0 32 30 16 38v38a6 6 0 0 1-6 6z" />
      <path className="cut" d="M30 80V44c-12-4-8-22 6-22h28c14 0 18 18 6 22v36z" />
    </>
  ),
  egg: (
    <>
      <path d="M50 8c18-4 24 12 34 22 12 13 12 34-2 42-10 6-14 20-32 20-20 0-20-14-32-20C2 62 4 42 14 32 24 22 32 12 50 8z" />
      <circle className="cut" cx="50" cy="50" r="17" />
    </>
  ),
} satisfies Record<string, ReactNode>;

type Art = keyof typeof ART;

const BY_CATEGORY: Record<string, Art> = {
  "yeni-urunlerimizi-denediniz-mi": "strawberry",
  "avlu-kahvalti": "egg",
  "sahlep-mevismi": "star",
  desserts: "cake",
  "sicak-bir-mutluluk": "cup",
  "turkish-coffee": "bean",
  coffee: "cup",
  "flavored-coffee": "bean",
  frappe: "glass",
  tea: "leaf",
  matcha: "leaf",
  milkshake: "glass",
  frozen: "cone",
  "saglikli-kaseler-cok-yakinda-avluda": "strawberry",
  smoothie: "strawberry",
  "fresh-juice": "citrus",
  mocktail: "glass",
  "lemonade-bar": "citrus",
  "soft-drinks": "glass",
  "ice-cream": "cone",
  toast: "toast",
};

export default function Doodle({ category, small }: { category: string; small?: boolean }) {
  return (
    <svg
      className="mn-doodle"
      data-small={small || undefined}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      {ART[BY_CATEGORY[category] ?? "cake"]}
    </svg>
  );
}
