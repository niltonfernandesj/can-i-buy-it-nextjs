import { TIPO_CONTA_ICONES } from "@/lib/contas";
import { cn } from "@/lib/utils";

// Inline de propósito: anda com o nome da conta, que segue truncando ou
// quebrando como texto (Design §35.2).
export function IconeConta({ tipo, className }) {
  const Icone = TIPO_CONTA_ICONES[tipo];
  return (
    <Icone
      aria-hidden="true"
      strokeWidth={1.8}
      className={cn("mr-2 inline h-4 w-4 align-[-3px]", className)}
    />
  );
}
