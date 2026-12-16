import { resultadoDemo } from "./demo.ts";
import type { Classe } from "./floresta.ts";

export const CORES: Record<Classe, string> = {
  saudavel: "#2e7d32",
  ralo: "#9ccc65",
  estresse: "#f2b705",
  perda: "#c62828",
  nuvem: "#cfd8dc",
};

// Mapa SVG determinístico da grade da demo, como a imagem no visor:
// pixels coloridos por classe, grade de varredura e legenda.
export function graficoSvg(): string {
  const r = resultadoDemo();
  const celula = 46;
  const x0 = 40;
  const y0 = 96;
  const largura = x0 * 2 + r.largura * celula + 210;
  const altura = y0 + r.altura * celula + 56;
  const linhas: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">`,
    `<rect width="100%" height="100%" fill="#0b1a12"/>`,
    `<text x="40" y="40" font-family="monospace" font-size="21" fill="#c8e6c9">ARA 969 · Florestas em Tempo Real — mapa simulado</text>`,
    `<text x="40" y="64" font-family="monospace" font-size="12.5" fill="#81c784">NDVI de brinquedo · cobertura útil ${r.coberturaUtilPct.toFixed(1)}% · perda ${r.classes.perda.areaHa.toFixed(2)} ha em ${r.focos.length} foco(s) · não é satélite real</text>`,
  ];
  for (const p of r.pixels) {
    const x = x0 + p.coluna * celula;
    const y = y0 + p.linha * celula;
    linhas.push(
      `<rect x="${x}" y="${y}" width="${celula - 2}" height="${celula - 2}" fill="${CORES[p.classe]}"/>`,
    );
    if (p.classe === "perda") {
      linhas.push(`<text x="${x + celula / 2 - 1}" y="${y + celula / 2 + 5}" font-family="monospace" font-size="16" fill="#fff" text-anchor="middle">!</text>`);
    }
    if (p.classe === "nuvem") {
      linhas.push(`<ellipse cx="${x + celula / 2 - 1}" cy="${y + celula / 2 - 1}" rx="15" ry="8" fill="#eceff1" opacity="0.9"/>`);
    }
  }
  // Grade de varredura + cantos do visor.
  for (let c = 0; c <= r.largura; c += 3) {
    linhas.push(`<line x1="${x0 + c * celula}" y1="${y0}" x2="${x0 + c * celula}" y2="${y0 + r.altura * celula}" stroke="#a5d6a7" stroke-width="0.6" opacity="0.35"/>`);
  }
  for (let l = 0; l <= r.altura; l += 3) {
    linhas.push(`<line x1="${x0}" y1="${y0 + l * celula}" x2="${x0 + r.largura * celula}" y2="${y0 + l * celula}" stroke="#a5d6a7" stroke-width="0.6" opacity="0.35"/>`);
  }
  const lx = x0 + r.largura * celula + 28;
  const legenda: [Classe, string][] = [
    ["saudavel", "saudável"], ["ralo", "ralo"], ["estresse", "estresse"],
    ["perda", "perda (alerta)"], ["nuvem", "nuvem"],
  ];
  legenda.forEach(([classe, rotulo], i) => {
    const y = y0 + i * 52;
    const c = r.classes[classe];
    linhas.push(
      `<rect x="${lx}" y="${y}" width="26" height="26" fill="${CORES[classe]}"/>`,
      `<text x="${lx + 36}" y="${y + 13}" font-family="monospace" font-size="13" fill="#c8e6c9">${rotulo}</text>`,
      `<text x="${lx + 36}" y="${y + 30}" font-family="monospace" font-size="11.5" fill="#81c784">${c.pixels} px · ${c.areaHa.toFixed(2)} ha</text>`,
    );
  });
  linhas.push(
    `<text x="${lx}" y="${y0 + 5 * 52 + 10}" font-family="monospace" font-size="12" fill="#81c784">NDVI médio ${r.ndviMedioAntes.toFixed(3)} → ${r.ndviMedioDepois.toFixed(3)}</text>`,
    `<text x="40" y="${altura - 18}" font-family="monospace" font-size="11.5" fill="#81c784">simulação rotulada com dados fictícios · pixel de 6,25 ha · não substitui monitoramento oficial</text>`,
    `</svg>`,
  );
  return linhas.join("\n") + "\n";
}
