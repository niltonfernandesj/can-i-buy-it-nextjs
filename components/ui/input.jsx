import * as React from "react"

import { cn } from "@/lib/utils"

// Com a aparência nativa, o Safari do iPhone força `content-box` no campo de
// data e soma padding e borda por fora dos 100%: ele vaza do formulário. O
// valor também vem centralizado, diferente dos outros campos.
// Lá a data é um bloco de texto só, que fica no topo se o campo for `block`. O
// `flex` a centraliza na altura, e o @supports só vale no iOS: no Chrome, ele
// cortaria o ícone do calendário nos campos que pedem `block`.
const CLASSE_DATA =
  "appearance-none [&::-webkit-date-and-time-value]:text-left [@supports(-webkit-touch-callout:none)]:flex [@supports(-webkit-touch-callout:none)]:items-center"

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-muted px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        type === "date" && CLASSE_DATA,
        className
      )}
      ref={ref}
      {...props} />
  );
})
Input.displayName = "Input"

export { Input }
