import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CLASSE_FOCO } from "@/components/visao-mensal/bloco";
import { cn } from "@/lib/utils";

// Sem `aoAlternar`, não há botão: a visibilidade vem de outro campo da tela.
export function CampoSenha({ visivel, aoAlternar, className, ...props }) {
  const Icone = visivel ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input
        type={visivel ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cn(className, aoAlternar && "pr-[54px]")}
        {...props}
      />
      {aoAlternar && (
        <button
          type="button"
          aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
          // Mantém o foco no campo, para o teclado não fechar.
          onMouseDown={(e) => e.preventDefault()}
          onClick={aoAlternar}
          className={cn(
            "absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-[11px] text-texto-secundario transition-colors hover:text-foreground",
            CLASSE_FOCO,
          )}
        >
          <Icone className="h-[22px] w-[22px]" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
