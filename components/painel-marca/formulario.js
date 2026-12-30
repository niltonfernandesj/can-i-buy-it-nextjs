import {
  CLASSE_BOTAO_PRINCIPAL,
  CLASSE_CAMPO as CLASSE_CAMPO_BASE,
} from "@/components/visao-mensal/formulario";
import { cn } from "@/lib/utils";

export { CLASSE_ERRO } from "@/components/visao-mensal/formulario";

// Aparência dos formulários do painel, no login e no primeiro acesso: campos e
// botões de 52px (Design §42.3).
const CLASSE_ALTURA = "h-[52px] rounded-[14px]";

export const CLASSE_FORMULARIO = "flex w-full flex-col gap-3.5 md:max-w-[380px]";
export const CLASSE_CAMPO = cn(CLASSE_CAMPO_BASE, CLASSE_ALTURA, "px-3.5");
export const CLASSE_COM_ERRO = "border-texto-alerta";
export const CLASSE_ROTULO = "text-[14px] font-normal leading-[1.5] text-texto-secundario";
export const CLASSE_BOTAO = cn(CLASSE_BOTAO_PRINCIPAL, CLASSE_ALTURA, "mt-1 text-base");
