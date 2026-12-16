// Núcleo do ARA 969 — Florestas em Tempo Real.
// Grade de pixels florestais SIMULADA e rotulada: NDVI de brinquedo
// (índice de vegetação inventado para a demo), alertas de perda por
// queda de NDVI, nuvem atrapalhando a leitura e focos conectados.
// Não é imagem de satélite real, não vigia mata de verdade e não
// substitui monitoramento oficial (INPE/DETER, MapBiomas etc.).

export const AVISO =
  "Simulação rotulada: grade de pixels e NDVI de brinquedo, sem imagem " +
  "de satélite real e sem rede. Não é monitoramento florestal oficial.";

export interface Pixel {
  linha: number;
  coluna: number;
  ndviAntes: number;
  ndviDepois: number;
  nuvemPct: number;
}

export interface Grade {
  largura: number;
  altura: number;
  pixelHa: number;
  limiarPerda?: number;
  limiarNuvemPct?: number;
  pixels: Pixel[];
}

export type Classe = "perda" | "estresse" | "saudavel" | "ralo" | "nuvem";

export interface PixelClassificado extends Pixel {
  delta: number;
  classe: Classe;
}

export interface Foco {
  id: number;
  pixels: number;
  areaHa: number;
  centroLinha: number;
  centroColuna: number;
  deltaMedio: number;
}

export interface Resultado {
  aviso: string;
  largura: number;
  altura: number;
  pixelHa: number;
  totalPixels: number;
  areaTotalHa: number;
  coberturaUtilPct: number;
  ndviMedioAntes: number;
  ndviMedioDepois: number;
  deltaMedio: number;
  classes: Record<Classe, { pixels: number; areaHa: number; pct: number }>;
  focos: Foco[];
  pixels: PixelClassificado[];
}

function finito(v: unknown, campo: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error(`campo '${campo}' precisa ser número finito`);
  }
  return v;
}

export function validarGrade(entrada: unknown): Required<Grade> {
  if (typeof entrada !== "object" || entrada === null) {
    throw new Error("grade precisa ser um objeto JSON");
  }
  const g = entrada as Record<string, unknown>;
  const largura = finito(g.largura, "largura");
  const altura = finito(g.altura, "altura");
  const pixelHa = finito(g.pixelHa, "pixelHa");
  if (!Number.isInteger(largura) || largura < 1 || largura > 200) throw new Error("largura precisa ser inteiro entre 1 e 200");
  if (!Number.isInteger(altura) || altura < 1 || altura > 200) throw new Error("altura precisa ser inteiro entre 1 e 200");
  if (pixelHa <= 0) throw new Error("pixelHa precisa ser positivo");
  const limiarPerda = g.limiarPerda === undefined ? 0.25 : finito(g.limiarPerda, "limiarPerda");
  const limiarNuvemPct = g.limiarNuvemPct === undefined ? 50 : finito(g.limiarNuvemPct, "limiarNuvemPct");
  if (limiarPerda <= 0 || limiarPerda > 1) throw new Error("limiarPerda precisa estar entre 0 e 1");
  if (limiarNuvemPct < 0 || limiarNuvemPct > 100) throw new Error("limiarNuvemPct precisa estar entre 0 e 100");
  if (!Array.isArray(g.pixels) || g.pixels.length === 0) throw new Error("pixels precisa ser uma lista não vazia");
  const vistos = new Set<string>();
  const pixels: Pixel[] = g.pixels.map((bruto, i) => {
    if (typeof bruto !== "object" || bruto === null) throw new Error(`pixels[${i}] precisa ser objeto`);
    const p = bruto as Record<string, unknown>;
    const linha = finito(p.linha, `pixels[${i}].linha`);
    const coluna = finito(p.coluna, `pixels[${i}].coluna`);
    const ndviAntes = finito(p.ndviAntes, `pixels[${i}].ndviAntes`);
    const ndviDepois = finito(p.ndviDepois, `pixels[${i}].ndviDepois`);
    const nuvemPct = finito(p.nuvemPct, `pixels[${i}].nuvemPct`);
    if (!Number.isInteger(linha) || linha < 0 || linha >= altura) throw new Error(`pixels[${i}].linha fora da grade`);
    if (!Number.isInteger(coluna) || coluna < 0 || coluna >= largura) throw new Error(`pixels[${i}].coluna fora da grade`);
    if (ndviAntes < -1 || ndviAntes > 1 || ndviDepois < -1 || ndviDepois > 1) throw new Error(`pixels[${i}] NDVI precisa estar entre -1 e 1`);
    if (nuvemPct < 0 || nuvemPct > 100) throw new Error(`pixels[${i}].nuvemPct precisa estar entre 0 e 100`);
    const chave = `${linha},${coluna}`;
    if (vistos.has(chave)) throw new Error(`pixel duplicado em linha ${linha}, coluna ${coluna}`);
    vistos.add(chave);
    return { linha, coluna, ndviAntes, ndviDepois, nuvemPct };
  });
  return { largura, altura, pixelHa, limiarPerda, limiarNuvemPct, pixels };
}

export function classificar(p: Pixel, limiarPerda: number, limiarNuvemPct: number): Classe {
  const delta = p.ndviDepois - p.ndviAntes;
  if (p.nuvemPct >= limiarNuvemPct) return "nuvem";
  if (delta <= -limiarPerda && p.ndviDepois < 0.45) return "perda";
  if (delta <= -0.12) return "estresse";
  if (p.ndviDepois >= 0.6) return "saudavel";
  return "ralo";
}

/** Focos = componentes conectados (4 vizinhos) de pixels de perda. */
export function focosDePerda(pixels: PixelClassificado[], pixelHa: number): Foco[] {
  const perda = new Map<string, PixelClassificado>();
  for (const p of pixels) if (p.classe === "perda") perda.set(`${p.linha},${p.coluna}`, p);
  const visitados = new Set<string>();
  const focos: Foco[] = [];
  const ordenados = [...perda.values()].sort((a, b) => a.linha - b.linha || a.coluna - b.coluna);
  for (const inicio of ordenados) {
    const chaveInicio = `${inicio.linha},${inicio.coluna}`;
    if (visitados.has(chaveInicio)) continue;
    const fila = [inicio];
    visitados.add(chaveInicio);
    const grupo: PixelClassificado[] = [];
    while (fila.length) {
      const atual = fila.pop()!;
      grupo.push(atual);
      for (const [dl, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const chave = `${atual.linha + dl},${atual.coluna + dc}`;
        const vizinho = perda.get(chave);
        if (vizinho && !visitados.has(chave)) {
          visitados.add(chave);
          fila.push(vizinho);
        }
      }
    }
    const r2 = (v: number) => Math.round(v * 100) / 100;
    focos.push({
      id: 0,
      pixels: grupo.length,
      areaHa: r2(grupo.length * pixelHa),
      centroLinha: r2(grupo.reduce((s, p) => s + p.linha, 0) / grupo.length),
      centroColuna: r2(grupo.reduce((s, p) => s + p.coluna, 0) / grupo.length),
      deltaMedio: Math.round((grupo.reduce((s, p) => s + p.delta, 0) / grupo.length) * 10000) / 10000,
    });
  }
  focos.sort((a, b) => b.pixels - a.pixels || a.centroLinha - b.centroLinha);
  focos.forEach((f, i) => { f.id = i + 1; });
  return focos;
}

const r4 = (v: number) => Math.round(v * 10000) / 10000;
const r2 = (v: number) => Math.round(v * 100) / 100;

export function analisar(entrada: unknown): Resultado {
  const g = validarGrade(entrada);
  const pixels: PixelClassificado[] = g.pixels
    .map((p) => ({ ...p, delta: r4(p.ndviDepois - p.ndviAntes), classe: classificar(p, g.limiarPerda, g.limiarNuvemPct) }))
    .sort((a, b) => a.linha - b.linha || a.coluna - b.coluna);
  const uteis = pixels.filter((p) => p.classe !== "nuvem");
  const media = (lista: PixelClassificado[], campo: "ndviAntes" | "ndviDepois" | "delta") =>
    lista.length ? r4(lista.reduce((s, p) => s + p[campo], 0) / lista.length) : 0;
  const classes = {} as Resultado["classes"];
  for (const classe of ["perda", "estresse", "saudavel", "ralo", "nuvem"] as Classe[]) {
    const n = pixels.filter((p) => p.classe === classe).length;
    classes[classe] = { pixels: n, areaHa: r2(n * g.pixelHa), pct: r2((n / pixels.length) * 100) };
  }
  return {
    aviso: AVISO,
    largura: g.largura,
    altura: g.altura,
    pixelHa: g.pixelHa,
    totalPixels: pixels.length,
    areaTotalHa: r2(pixels.length * g.pixelHa),
    coberturaUtilPct: r2((uteis.length / pixels.length) * 100),
    ndviMedioAntes: media(uteis, "ndviAntes"),
    ndviMedioDepois: media(uteis, "ndviDepois"),
    deltaMedio: media(uteis, "delta"),
    classes,
    focos: focosDePerda(pixels, g.pixelHa),
    pixels,
  };
}
