import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { Globe } from "../globe/globe";
import type { LonLat } from "../globe/sphere";
import type { Pays } from "../lib/donnees";
import { t } from "../lib/langue";
import type { Scene } from "../lib/scene";

const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Le globe. three.js est chargé à part, une fois le texte affiché. */
export function Monde({ scene, pays }: { scene: Scene; pays: Pays[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe>(null);
  const [etat, poserEtat] = useState<"attente" | "pret" | "impossible">("attente");
  const [bulle, poserBulle] = useState<{ x: number; y: number; texte: string } | null>(null);
  const lieux = useRef(new Map<string, LonLat>());
  const petits = useRef(new Map<string, LonLat>());
  const reveiller = useRef(() => {});

  useEffect(() => {
    const c = canvas.current!;
    let fini = false;
    let image = 0;
    let arreter = () => {};
    import("../globe/globe")
      .then(({ Globe, DESSINES }) => {
        if (fini) return;
        const leger = matchMedia("(max-width: 760px)").matches;
        const g = new Globe(c, leger ? 1024 : 2048);
        globe.current = g;
        lieux.current = new Map(pays.map((p) => [p.m49, p.lieu]));
        petits.current = new Map(pays.filter((p) => !DESSINES.has(p.m49)).map((p) => [p.m49, p.lieu]));

        let avant = 0;
        let horloge = 5;
        let reste = 0;
        let visible = true;
        const dessiner = (ms: number) => {
          image = 0;
          const dt = Math.min(0.05, (ms - avant) / 1000);
          avant = ms;
          if (calme()) {
            // Sans animation : on dessine le résultat, puis on s'arrête
            g.approcher(1);
            g.dessiner(horloge);
            return;
          }
          g.approcher(1 - Math.exp(-dt * 5));
          g.dessiner((horloge += dt));
          reste = Math.max(0, reste - dt);
          if (visible && !document.hidden) image = requestAnimationFrame(dessiner);
        };
        const relancer = () => {
          reste = 1;
          if (!image) {
            avant = performance.now();
            image = requestAnimationFrame(dessiner);
          }
        };
        reveiller.current = relancer;
        const taille = () => {
          const cote = c.clientWidth;
          if (cote) g.taille(cote, Math.min(devicePixelRatio, leger ? 1.75 : 2));
          relancer();
        };
        const mesure = new ResizeObserver(taille);
        mesure.observe(c);
        const vue = new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
          if (visible) relancer();
        });
        vue.observe(c);
        document.addEventListener("visibilitychange", relancer);
        arreter = () => {
          cancelAnimationFrame(image);
          mesure.disconnect();
          vue.disconnect();
          document.removeEventListener("visibilitychange", relancer);
          g.fermer();
          globe.current = null;
        };
        poserEtat("pret");
      })
      .catch(() => !fini && poserEtat("impossible"));
    return () => {
      fini = true;
      arreter();
    };
  }, [pays]);

  const { theme, peints, tetes, couches, cle, vue } = scene;
  useEffect(() => {
    globe.current?.colorer(theme);
    globe.current?.peindre(peints, lieux.current);
    globe.current?.animer(tetes, lieux.current);
    reveiller.current();
  }, [theme, peints, tetes, etat]);
  useEffect(() => {
    globe.current?.circuler(couches);
    reveiller.current();
  }, [couches, etat]);
  const premiere = useRef(true);
  useEffect(() => {
    if (!globe.current || !cle) return;
    globe.current.regarder(vue, premiere.current);
    premiere.current = false;
    reveiller.current();
    // La vue ne suit que la clé : changer d'année ne doit pas faire tourner le globe
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [cle, etat]);

  const geste = useRef<{ x: number; y: number; bouge: number } | null>(null);
  const viser = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return globe.current?.sous(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, petits.current) ?? null;
  };
  const bouger = (e: PointerEvent) => {
    const g = geste.current;
    if (g) {
      const [dx, dy] = [e.clientX - g.x, e.clientY - g.y];
      Object.assign(g, { x: e.clientX, y: e.clientY, bouge: g.bouge + Math.abs(dx) + Math.abs(dy) });
      if (g.bouge > 6) {
        globe.current?.tirer(dx, e.pointerType === "touch" ? 0 : dy);
        poserBulle(null);
        reveiller.current();
      }
    } else if (e.pointerType === "mouse") {
      const id = viser(e);
      const texte = id && scene.etiquette(id);
      const r = canvas.current!.getBoundingClientRect();
      poserBulle(texte ? { x: e.clientX - r.left, y: e.clientY - r.top, texte } : null);
    }
  };
  const lacher = (e: PointerEvent) => {
    const g = geste.current;
    geste.current = null;
    if (!g || g.bouge > 6) return;
    const id = viser(e);
    if (id) scene.choisir(id);
  };

  return (
    <section className="monde" aria-label={t("Le globe", "The globe")} data-etat={etat}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={scene.description}
        style={{ cursor: bulle ? "pointer" : "grab" }}
        onPointerDown={(e) => {
          geste.current = { x: e.clientX, y: e.clientY, bouge: 0 };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={bouger}
        onPointerUp={lacher}
        onPointerCancel={() => (geste.current = null)}
        onPointerLeave={() => poserBulle(null)}
      />
      {bulle && (
        <p className="bulle" aria-hidden="true" style={{ left: bulle.x, top: bulle.y }}>
          {bulle.texte}
        </p>
      )}
      {etat === "impossible" && <p className="sans-globe">{t("Ton navigateur n’affiche pas la 3D. Les chiffres, eux, sont là.", "Your browser cannot display 3D. The figures are still here.")}</p>}
    </section>
  );
}
