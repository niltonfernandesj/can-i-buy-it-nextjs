import { useState } from "react";
import { useRouter } from "next/navigation";

// Envio comum aos formulários de investimento: a Server Action devolve `error`,
// que fica na tela com os campos como estavam, ou a janela fecha.
export function useEnvio(onFechar) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar(e, acao) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const resultado = await acao();
    setCarregando(false);

    if (resultado?.error) {
      setErro(resultado.error);
      return;
    }
    onFechar();
    router.refresh();
  }

  return { erro, carregando, enviar };
}
