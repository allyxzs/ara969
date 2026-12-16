import { analisar, type Grade, type Resultado } from "./floresta.ts";

// Demo determinística offline: grade fictícia 12x10 (cada pixel = 6,25 ha,
// como um pixel de 250 m de brinquedo), data de referência fixa.
// Uma mancha de perda no sudeste, uma faixa de nuvem no norte e um
// bolsão de estresse — tudo gerado por fórmula fixa, sem sorteio.
export const DATA_REFERENCIA = "2026-12-16";

export function gradeDemo(): Grade {
  const largura = 12;
  const altura = 10;
  const pixels = [];
  for (let linha = 0; linha < altura; linha++) {
    for (let coluna = 0; coluna < largura; coluna++) {
      const base = 0.78 + 0.06 * Math.sin(linha * 1.3 + coluna * 0.7);
      let depois = base - 0.02;
      // Mancha de perda (sudeste): retângulo irregular.
      const naMancha =
        linha >= 6 && linha <= 8 && coluna >= 7 && coluna <= 10 &&
        !(linha === 6 && coluna === 10) && !(linha === 8 && coluna === 7);
      // Foco menor isolado (oeste).
      const focoMenor = (linha === 4 && coluna === 1) || (linha === 5 && coluna === 1);
      if (naMancha) depois = 0.28 + 0.03 * ((linha + coluna) % 3);
      else if (focoMenor) depois = 0.34;
      // Estresse ao redor da mancha e no sul.
      else if (linha === 9 && coluna >= 6) depois = base - 0.18;
      else if (linha === 5 && coluna >= 8) depois = base - 0.15;
      // Faixa de nuvem no norte + uma nuvem solta.
      let nuvemPct = 5 + ((linha * 7 + coluna * 3) % 15);
      if (linha === 0 && coluna >= 3 && coluna <= 8) nuvemPct = 82;
      if (linha === 1 && coluna >= 5 && coluna <= 7) nuvemPct = 67;
      if (linha === 3 && coluna === 10) nuvemPct = 74;
      pixels.push({
        linha,
        coluna,
        ndviAntes: Math.round(base * 1000) / 1000,
        ndviDepois: Math.round(depois * 1000) / 1000,
        nuvemPct,
      });
    }
  }
  return { largura, altura, pixelHa: 6.25, limiarPerda: 0.25, limiarNuvemPct: 50, pixels };
}

export function resultadoDemo(): Resultado {
  return analisar(gradeDemo());
}

const ROTULOS: Record<string, string> = {
  perda: "perda (alerta)",
  estresse: "estresse",
  saudavel: "saudável",
  ralo: "ralo",
  nuvem: "nuvem (inconclusivo)",
};

export function imprimirResultado(r: Resultado): void {
  console.log("ARA 969 — Florestas em Tempo Real (visor de satélite)");
  console.log(r.aviso);
  console.log(`data_referencia_demo: ${DATA_REFERENCIA}`);
  console.log(
    `grade: ${r.largura}x${r.altura} (${r.totalPixels} pixels de ${r.pixelHa} ha = ${r.areaTotalHa} ha)`,
  );
  console.log(`cobertura_util_pct: ${r.coberturaUtilPct.toFixed(2)}`);
  console.log(`ndvi_medio_antes: ${r.ndviMedioAntes.toFixed(4)}`);
  console.log(`ndvi_medio_depois: ${r.ndviMedioDepois.toFixed(4)}`);
  console.log(`delta_medio: ${r.deltaMedio.toFixed(4)}`);
  for (const classe of ["perda", "estresse", "saudavel", "ralo", "nuvem"] as const) {
    const c = r.classes[classe];
    console.log(`${classe}: ${c.pixels} pixels · ${c.areaHa.toFixed(2)} ha · ${c.pct.toFixed(2)}% (${ROTULOS[classe]})`);
  }
  console.log(`focos_de_perda: ${r.focos.length}`);
  for (const f of r.focos) {
    console.log(
      `  foco ${f.id}: ${f.pixels} pixels · ${f.areaHa.toFixed(2)} ha · centro linha ${f.centroLinha} coluna ${f.centroColuna} · delta medio ${f.deltaMedio.toFixed(4)}`,
    );
  }
}
