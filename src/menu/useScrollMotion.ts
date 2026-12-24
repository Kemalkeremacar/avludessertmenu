import { useEffect } from "react";

/**
 * Kaydırma hareketleri. Yalnızca transform/opacity değişir; ekran dışındaki
 * katlar hesaplanmaz ve sayfa durunca döngü de durur.
 */
export function useScrollMotion(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const root = document.querySelector<HTMLElement>(".mn");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    root.dataset.motion = "true";

    // Başlık ve ürünler ekrana girince bir kez yerine oturur
    const reveal = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((entry, i) => {
            const el = entry.target as HTMLElement;
            el.style.setProperty("--wait", `${Math.min(i, 5) * 40}ms`);
            el.dataset.in = "true";
            reveal.unobserve(el);
          });
      },
      { rootMargin: "0px 0px -7% 0px" }
    );
    root.querySelectorAll(".mn-row, .mn-layer header").forEach((el) => reveal.observe(el));

    const visible = new Set<HTMLElement>();
    const layers = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) visible.add(el);
        else visible.delete(el);
      }
      wake();
    });
    root.querySelectorAll<HTMLElement>(".mn-layer").forEach((el) => layers.observe(el));

    const brand = root.querySelector<HTMLElement>(".mn-brand");
    let frame = 0;
    let lastY = window.scrollY;
    let stretch = 0; // kremanın esnemesi: hızla uzar, yay gibi geri döner
    let speed = 0;

    const tick = () => {
      const y = window.scrollY;
      const moved = Math.max(-120, Math.min(120, y - lastY));
      lastY = y;
      speed = (speed + moved * 0.0022 - stretch * 0.14) * 0.84;
      stretch = Math.max(-0.35, Math.min(0.6, stretch + speed));

      const height = window.innerHeight;
      // Önce ölç, sonra yaz: tarayıcı her katta yeniden yerleşim hesaplamasın
      const measured = [...visible].map((layer) => ({
        layer,
        box: layer.getBoundingClientRect(),
      }));
      for (const { layer, box } of measured) {
        const icing = layer.querySelector<HTMLElement>(".mn-icing");
        if (icing) icing.style.scale = `1 ${(1 + stretch).toFixed(3)}`;
        layer.querySelectorAll<SVGElement>(".mn-doodle").forEach((doodle, i) => {
          const anchor = i === 0 ? box.top + 120 : box.top + box.height * 0.66;
          const p = Math.max(-1.2, Math.min(1.2, anchor / height - 0.5));
          const turn = i === 0 ? -70 : 90;
          doodle.style.transform = `translate3d(0, ${(p * 110).toFixed(1)}px, 0) rotate(${(p * turn).toFixed(1)}deg)`;
        });
      }
      if (brand && y < height) {
        brand.style.transform = `translate3d(0, ${(y * 0.28).toFixed(1)}px, 0)`;
        brand.style.opacity = String(Math.max(0, 1 - y / (height * 0.6)));
      }

      const moving = moved !== 0 || Math.abs(stretch) > 0.002 || Math.abs(speed) > 0.002;
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);

    return () => {
      delete root.dataset.motion;
      cancelAnimationFrame(frame);
      reveal.disconnect();
      layers.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, [ready]);
}
