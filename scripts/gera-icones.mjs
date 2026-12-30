// Gera os ícones do PWA a partir de scripts/icone-fonte.png (Design §19.2).
//
// A arte-fonte fica em scripts/, NÃO em public/: tudo em public/ é empacotado
// no deploy e servido: 1MB de insumo de geração viajaria a cada build sem ter
// serventia alguma em runtime.
//
// Rodar da raiz do projeto, com o Playwright instalado de forma efêmera:
//   npm install playwright --no-save && node scripts/gera-icones.mjs
//
// O que faz, e por quê:
//   1. Separa o personagem do fundo quase preto do original e o compõe sobre
//      um degradê vertical, luz de cima (Task 155). Fundo é o que está
//      CONECTADO à borda, mais os vãos entre os braços e o corpo — nunca
//      "toda cor parecida", que furaria os olhos.
//   2. Recorta centrado NO CONTEÚDO, não na imagem: as cédulas puxam o eixo
//      para a esquerda, e centralizar pela imagem deixaria o personagem torto.
//      Alvo de 80% de ocupação, contra os 70,7% do original — presença
//      equivalente à dos ícones nativos vizinhos.
//   3. Reduz por halving sucessivo; reduzir 1108 -> 180 num passo só serrilha
//      a linha do contorno.
//   4. Força alfa 255 em todo pixel: o iOS pinta branco sob qualquer
//      transparência, o que num ícone escuro criaria moldura branca.
//
// Gera também as imagens do login e do primeiro acesso (Design §42.1 e §43.5), com o mesmo recorte.

import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const b64 = readFileSync("scripts/icone-fonte.png").toString("base64");
const browser = await chromium.launch();
const page = await browser.newPage();

const resultado = await page.evaluate(async (s) => {
  const img = new Image();
  await new Promise((r) => { img.onload = r; img.src = "data:image/png;base64," + s; });

  const W = img.width, H = img.height;
  const base = document.createElement("canvas");
  base.width = W; base.height = H;
  const bctx = base.getContext("2d");
  bctx.drawImage(img, 0, 0);
  const dados = bctx.getImageData(0, 0, W, H);
  const d = dados.data;

  // Fundo de origem: média dos quatro cantos (medido uniforme, variação de 1-2).
  const cantos = [[4,4],[W-5,4],[4,H-5],[W-5,H-5]].map(([x,y]) => {
    const i = (y*W+x)*4; return [d[i], d[i+1], d[i+2]];
  });
  const velho = [0,1,2].map(k => Math.round(cantos.reduce((a,c) => a + c[k], 0) / 4));

  // Distância de cada pixel à cor do fundo original (maior canal).
  const DENTRO = 10, FORA = 24, BORDA = 4;
  const dist = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) {
    dist[p] = Math.max(
      Math.abs(d[p*4] - velho[0]), Math.abs(d[p*4+1] - velho[1]), Math.abs(d[p*4+2] - velho[2])
    );
  }

  // Fundo por conexão: a partir do canto e de um ponto dentro de cada vão
  // fechado entre braço e corpo (coordenadas da arte-fonte).
  const fundo = new Uint8Array(W * H);
  const areas = [[4, 4], [358, 742], [963, 752]].map(([x, y]) => {
    const pilha = [y * W + x];
    let area = 0;
    while (pilha.length) {
      const p = pilha.pop();
      if (fundo[p] || dist[p] > DENTRO) continue;
      fundo[p] = 1;
      area++;
      const px = p % W;
      if (px > 0) pilha.push(p - 1);
      if (px < W - 1) pilha.push(p + 1);
      if (p >= W) pilha.push(p - W);
      if (p < W * (H - 1)) pilha.push(p + W);
    }
    return area;
  });
  if (areas.some((a) => a === 0)) throw new Error(`semente fora do fundo: ${areas}`);

  // Só a borda (até BORDA px do fundo) é semitransparente; o miolo fica intacto.
  const perto = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) {
    if (!fundo[p]) continue;
    const px = p % W, py = (p - px) / W;
    for (let v = Math.max(0, py - BORDA); v <= Math.min(H - 1, py + BORDA); v++) {
      for (let u = Math.max(0, px - BORDA); u <= Math.min(W - 1, px + BORDA); u++) perto[v * W + u] = 1;
    }
  }

  // Alfa do personagem, descontando a cor antiga dos pixels misturados: sem
  // isso sobra um halo escuro sobre a parte clara do degradê.
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    let t = 1;
    if (fundo[p]) t = 0;
    else if (perto[p] && dist[p] < FORA) t = Math.max(0, (dist[p] - DENTRO) / (FORA - DENTRO));
    if (t > 0 && t < 1) {
      for (let k = 0; k < 3; k++) {
        d[i+k] = Math.max(0, Math.min(255, Math.round((d[i+k] - (1 - t) * velho[k]) / t)));
      }
    }
    d[i+3] = Math.round(255 * t);
  }
  bctx.putImageData(dados, 0, 0);

  // Bbox do conteúdo.
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y*W+x)*4;
      if (d[i+3] > 0 && dist[y*W+x] > 18) {
        if (x<minX) minX=x; if (x>maxX) maxX=x;
        if (y<minY) minY=y; if (y>maxY) maxY=y;
      }
    }
  }

  // Tela de login: o personagem sem fundo e, no mesmo quadro, os olhos fechados.
  const q = { x: minX - 2, y: minY - 2, w: maxX - minX + 5, h: maxY - minY + 5 };
  const quadro = (origem) => {
    const c = document.createElement("canvas");
    c.width = 720; c.height = Math.round((720 * q.h) / q.w);
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(origem, q.x, q.y, q.w, q.h, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", 0.92);
  };

  // Cada olho é coberto, linha a linha, pela transição entre as cores do corpo
  // dos dois lados dele; por cima, o traço do olho fechado.
  const OLHOS_X = [552, 762.5], OLHO_Y = 635;
  const palpebras = document.createElement("canvas");
  palpebras.width = W; palpebras.height = H;
  const pctx = palpebras.getContext("2d");
  const remendo = pctx.createImageData(W, H);
  const corEm = (x, y) => [0,1,2].map((k) => {
    let soma = 0;
    for (let v = -2; v <= 2; v++) for (let u = 0; u < 4; u++) soma += d[((y+v)*W+x+u)*4+k];
    return soma / 20;
  });
  for (const olho of OLHOS_X) {
    for (let y = OLHO_Y - 48; y <= OLHO_Y + 48; y++) {
      const raio = 40 * Math.sqrt(1 - ((y - OLHO_Y) / 49) ** 2);
      const de = Math.floor(olho - raio), ate = Math.ceil(olho + raio);
      const esq = corEm(de - 4, y), dir = corEm(ate + 1, y);
      for (let x = de; x <= ate; x++) {
        const u = (x - de) / (ate - de), i = (y * W + x) * 4;
        for (let k = 0; k < 3; k++) remendo.data[i+k] = Math.round(esq[k] + (dir[k] - esq[k]) * u);
        remendo.data[i+3] = 255;
      }
    }
  }
  pctx.putImageData(remendo, 0, 0);
  pctx.strokeStyle = "#10140A"; pctx.lineWidth = 12; pctx.lineCap = "round";
  for (const olho of OLHOS_X) {
    pctx.beginPath();
    pctx.moveTo(olho - 29, OLHO_Y - 3);
    pctx.quadraticCurveTo(olho, OLHO_Y + 29, olho + 29, OLHO_Y - 3);
    pctx.stroke();
  }

  // Recorte quadrado centrado NO CONTEÚDO (não na imagem: as cédulas puxam o
  // eixo para a esquerda). Alvo: conteúdo ocupando ~80% do lado, contra os
  // 70,7% originais — presença equivalente à dos ícones nativos vizinhos.
  const larguraConteudo = Math.max(maxX-minX, maxY-minY);
  const lado = Math.round(larguraConteudo / 0.80);
  const cx = (minX+maxX)/2, cy = (minY+maxY)/2;
  let x0 = Math.round(cx - lado/2), y0 = Math.round(cy - lado/2);
  // Se o recorte sair da imagem, traz de volta pra dentro.
  x0 = Math.max(0, Math.min(x0, W - lado));
  y0 = Math.max(0, Math.min(y0, H - lado));

  const cortado = document.createElement("canvas");
  cortado.width = lado; cortado.height = lado;
  const cctx = cortado.getContext("2d");

  // Degradê vertical (Design §19.2). O ruído de ±0,5 nível antes de arredondar
  // evita faixas visíveis em tons tão escuros; a sequência é fixa para que o
  // script gere sempre os mesmos arquivos.
  const PARADAS = [[0, [0x22, 0x46, 0x35]], [0.45, [0x13, 0x29, 0x1F]], [1, [0x08, 0x11, 0x0C]]];
  let semente = 155;
  const ruido = () => ((semente = (semente * 48271) % 2147483647) / 2147483647) - 0.5;
  const luz = cctx.createImageData(lado, lado);
  for (let y = 0; y < lado; y++) {
    const v = y / (lado - 1);
    const n = v <= PARADAS[1][0] ? 0 : 1;
    const [v0, c0] = PARADAS[n], [v1, c1] = PARADAS[n + 1];
    const u = (v - v0) / (v1 - v0);
    for (let x = 0; x < lado; x++) {
      const i = (y * lado + x) * 4, r = ruido();
      for (let k = 0; k < 3; k++) luz.data[i+k] = Math.round(c0[k] + (c1[k] - c0[k]) * u + r);
      luz.data[i+3] = 255; // opaco: iOS pinta branco sob qualquer alfa
    }
  }
  cctx.putImageData(luz, 0, 0);
  cctx.drawImage(base, x0, y0, lado, lado, 0, 0, lado, lado);

  // Redução progressiva pela metade: reduzir 1108 -> 180 num passo só
  // serrilha o contorno; halving sucessivo preserva a linha.
  function reduzir(origem, alvo) {
    let atual = origem;
    while (atual.width / 2 > alvo) {
      const meio = document.createElement("canvas");
      meio.width = Math.round(atual.width/2); meio.height = Math.round(atual.height/2);
      const mctx = meio.getContext("2d");
      mctx.imageSmoothingEnabled = true; mctx.imageSmoothingQuality = "high";
      mctx.drawImage(atual, 0, 0, meio.width, meio.height);
      atual = meio;
    }
    const fim = document.createElement("canvas");
    fim.width = alvo; fim.height = alvo;
    const fctx = fim.getContext("2d");
    fctx.imageSmoothingEnabled = true; fctx.imageSmoothingQuality = "high";
    fctx.drawImage(atual, 0, 0, alvo, alvo);
    return fim.toDataURL("image/png");
  }

  return {
    velho, areas,
    mascote: quadro(base),
    olhosFechados: quadro(palpebras),
    bbox: { minX, minY, maxX, maxY },
    recorte: { x0, y0, lado },
    ocupacaoAntes: (Math.max(maxX-minX, maxY-minY) / W * 100).toFixed(1),
    ocupacaoDepois: (larguraConteudo / lado * 100).toFixed(1),
    png180: reduzir(cortado, 180),
    png192: reduzir(cortado, 192),
    png512: reduzir(cortado, 512),
  };
}, b64);

mkdirSync("public", { recursive: true });
const salvar = (caminho, dataUrl) => {
  writeFileSync(caminho, Buffer.from(dataUrl.split(",")[1], "base64"));
};
salvar("public/apple-touch-icon.png", resultado.png180);
salvar("public/icon-192.png", resultado.png192);
salvar("public/icon-512.png", resultado.png512);

const MARCA = "components/painel-marca";
salvar(`${MARCA}/mascote.webp`, resultado.mascote);
salvar(`${MARCA}/olhos-fechados.webp`, resultado.olhosFechados);

// Linhas entrelaçadas do fundo de uma cédula: anéis de seis linhas onduladas,
// cada uma defasada da anterior. Coordenadas relativas, que ocupam menos.
const anel = (raio, onda, voltas) => [0,1,2,3,4,5].map((fase) => {
  const pontos = Array.from({ length: 361 }, (_, grau) => {
    const t = (grau * Math.PI) / 180;
    const r = raio + onda * Math.sin(voltas * t + (fase * Math.PI) / 3);
    return [Math.round(500 + r * Math.cos(t)), Math.round(500 + r * Math.sin(t))];
  });
  const passos = pontos.slice(1).map(([x, y], i) => `${x - pontos[i][0]} ${y - pontos[i][1]}`);
  return `M${pontos[0].join(" ")}l${passos.join(" ").replaceAll(" -", "-")}z`;
}).join("");
writeFileSync(`${MARCA}/cedula.svg`,
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">' +
  `<path d="${anel(205, 34, 12)}${anel(320, 46, 18)}${anel(445, 48, 24)}" ` +
  'fill="none" stroke="#9ED3B2" stroke-opacity=".12" stroke-width="1.6"/></svg>\n');

console.log("fundo original:", `rgb(${resultado.velho})`, "áreas (externo, vãos):", resultado.areas.join(", "));
console.log("recorte:", JSON.stringify(resultado.recorte));
console.log(`ocupação do conteúdo: ${resultado.ocupacaoAntes}% -> ${resultado.ocupacaoDepois}%`);
console.log("gerados: public/apple-touch-icon.png (180), icon-192.png, icon-512.png");
console.log(`gerados: ${MARCA}/mascote.webp, olhos-fechados.webp e cedula.svg`);

await browser.close();
