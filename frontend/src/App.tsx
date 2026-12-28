import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Cadre } from "./composants/Cadre";
import { Erreur } from "./composants/Erreur";
import { useMonde } from "./lib/donnees";
import { useLangue } from "./lib/langue";
import { Assiette } from "./pages/Assiette";
import { EtSi } from "./pages/EtSi";
import { Methode } from "./pages/Methode";
import { Suivre } from "./pages/Suivre";

export function App() {
  useLangue();
  const { donnee: monde, erreur, recommencer } = useMonde();
  const { pathname } = useLocation();
  const page = pathname.split("/")[1];
  useEffect(() => {
    // Sans accolades, React prendrait la promesse que renvoie scrollTo dans les Chrome récents pour une fonction de nettoyage
    window.scrollTo(0, 0);
  }, [page]);
  if (erreur && !monde) return <Erreur recommencer={recommencer} />;
  if (!monde) return null;
  return (
    <Cadre monde={monde}>
      <Routes>
        <Route path="/et-si/:aliment?/:pays?" element={<EtSi monde={monde} />} />
        <Route path="/assiette/:plat?/:pays?" element={<Assiette monde={monde} />} />
        <Route path="/methode" element={<Methode monde={monde} />} />
        <Route path="/:aliment?/:pays?" element={<Suivre monde={monde} />} />
        <Route path="*" element={<Suivre monde={monde} />} />
      </Routes>
    </Cadre>
  );
}
