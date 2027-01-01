import { useEffect, useState } from "react";

const ESPERA_MS = 150;

/**
 * Se a espera já passou do ponto de mostrar um esqueleto. O que o Next tem
 * guardado chega em instantes, e o esqueleto só piscaria (Design §41 e §44).
 */
export function useDemorou(pendente) {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    if (!pendente) return;
    const espera = setTimeout(() => setDemorou(true), ESPERA_MS);
    return () => {
      clearTimeout(espera);
      setDemorou(false);
    };
  }, [pendente]);
  return demorou;
}
