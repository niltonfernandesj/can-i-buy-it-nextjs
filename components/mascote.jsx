import { cn } from "@/lib/utils";
import estilos from "@/components/mascote.module.css";

// O chuchu do ícone, redesenhado em partes que se mexem (Design §37.4). O
// original, em scripts/icone-fonte.png, é uma imagem única.
// `estado`: undefined, parado; "pronto", um pulo; "pulando", enquanto atualiza.
export function Mascote({ estado, className }) {
  return (
    <svg
      viewBox="40 40 440 425"
      aria-hidden="true"
      className={cn(estilos.mascote, estilos[estado], className)}
    >
      <g className={estilos.corpo}>
        <g stroke="#22300F" strokeWidth="22">
          <path d="M232 405v44q-14 2-24 3M342 405v44q14 2 26 3"/>
        </g>
        <g stroke="#8FA32C" strokeWidth="9">
          <path d="M232 405v44q-14 2-24 3M342 405v44q14 2 26 3"/>
        </g>
        <path d="M412 286q62 14 34 48-14 16-24 22" stroke="#22300F" strokeWidth="34"/>
        <path d="M412 286q62 14 34 48-14 16-24 22" stroke="#B4C43A" strokeWidth="18"/>
        <path d="M293 82c22-4 42 12 52 40 24 4 38 20 41 50 3 45 16 68 28 104 14 42 14 82-14 110-14 14-34 20-52 22-16 14-44 14-62 4-20 12-46 8-58-6-26 0-50-22-60-52-10-38 6-74 20-112 12-34 14-62 20-90 6-26 18-38 38-42 10-18 26-28 47-28z" fill="#B9C840" stroke="#22300F" strokeWidth="10"/>
        <circle cx="293" cy="74" r="18" fill="#B9C840" stroke="#22300F" strokeWidth="9"/>
        <path d="M279 86q14-8 28 0v8h-28z" fill="#B9C840"/>
        <g stroke="#8FA32C" strokeWidth="7">
          <path d="M182 316q0 46 28 78M404 316q0 46-26 76"/>
        </g>
        <g stroke="#22300F" strokeWidth="6">
          <path d="M277 96q-16 8-20 30M311 96q16 10 22 30M224 132q-6 10-7 22M362 130q6 10 7 24M243 402q-8-4-10-10M332 404q8-4 12-12"/>
        </g>
        <g className={estilos.olhos}>
          <ellipse cx="237" cy="259" rx="16" ry="21" fill="#10140A"/>
          <ellipse cx="334" cy="259" rx="16" ry="21" fill="#10140A"/>
          <circle cx="241" cy="251" r="7" fill="#fff"/>
          <circle cx="338" cy="251" r="7" fill="#fff"/>
        </g>
        <g stroke="#10140A" strokeWidth="7">
          <path d="M222 219q10-11 23-6M328 211q12-4 22 8"/>
          <path d="M260 287q23 32 48 0" strokeWidth="8"/>
        </g>
        <ellipse cx="211" cy="287" rx="15" ry="10" fill="#E5805C"/>
        <ellipse cx="359" cy="287" rx="15" ry="10" fill="#E5805C"/>
        <g className={estilos.braco}>
          <path d="M172 326q-30 6-52-18" stroke="#22300F" strokeWidth="34"/>
          <path d="M174 326q-32 6-54-18" stroke="#B4C43A" strokeWidth="18"/>
          <g className={estilos.nota} style={{ "--angulo": "-30deg" }}>
            <rect x="86" y="162" width="68" height="136" rx="4" fill="#6E8F35" stroke="#22300F" strokeWidth="8"/>
          </g>
          <g className={estilos.nota} style={{ "--angulo": "-12deg" }}>
            <rect x="86" y="162" width="68" height="136" rx="4" fill="#7FA23C" stroke="#22300F" strokeWidth="8"/>
            <circle cx="120" cy="186" r="9" fill="#5C7C2A"/>
          </g>
          <g className={estilos.nota} style={{ "--angulo": "6deg" }}>
            <rect x="86" y="162" width="68" height="136" rx="4" fill="#8DB046" stroke="#22300F" strokeWidth="8"/>
            <circle cx="120" cy="226" r="24" fill="#D3E07A"/>
            <path d="M109 236v-20h7q6 1 6 6t-6 6h-7m8 0 6 8M138 219q-8-5-11 0t5 7 5 8-12 1M132 213v26" stroke="#3D5A1C" strokeWidth="4.500"/>
          </g>
          <path d="M98 278q-10 12-2 26 12 14 28 6 14-10 10-26-4-12-14-16-14-2-22 10z" fill="#B9C840" stroke="#22300F" strokeWidth="8"/>
          <path d="M112 286q10-2 18 0M112 297q8-1 14 1" stroke="#22300F" strokeWidth="5"/>
        </g>
      </g>
    </svg>
  );
}
