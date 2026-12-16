import { readFileSync, writeFileSync } from "node:fs";
import { analisar } from "./floresta.ts";
import { imprimirResultado, resultadoDemo } from "./demo.ts";
import { graficoSvg } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";

const VERSAO = "1.0.0";
const AJUDA = `ARA 969 — Florestas em Tempo Real (visor de satélite)
Desmatamento e saúde da mata vigiados do espaço — em simulação
rotulada: grade de pixels fictícia, NDVI de brinquedo, alertas de
perda e nuvem atrapalhando. Sem imagem real, sem rede, sem IA.

Uso:
  ./bin/ara969 demo                        passagem simulada da demo (12x10)
  ./bin/ara969 analisar exemplo/grade.json analisa a sua grade (JSON)
  ./bin/ara969 grafico [arquivo]           mapa SVG da demo (padrão: stdout)
  ./bin/ara969 serve [--porta N]           visor web em 127.0.0.1:9690
  ./bin/ara969 --version                   versão
  ./bin/ara969 --help                      esta ajuda

Formato da grade (veja exemplo/grade.json):
  {"largura":4,"altura":3,"pixelHa":6.25,"limiarPerda":0.25,
   "limiarNuvemPct":50,
   "pixels":[{"linha":0,"coluna":0,"ndviAntes":0.8,"ndviDepois":0.78,"nuvemPct":5}]}
`;

function main(args: string[]): number {
  const [comando, ...resto] = args;
  try {
    switch (comando) {
      case undefined:
      case "--help":
      case "-h":
      case "help":
      case "ajuda":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "version":
        console.log(`ara969 ${VERSAO}`);
        return 0;
      case "demo":
        imprimirResultado(resultadoDemo());
        return 0;
      case "analisar": {
        if (!resto[0]) throw new Error("uso: analisar arquivo.json");
        const grade = JSON.parse(readFileSync(resto[0], "utf-8")) as unknown;
        imprimirResultado(analisar(grade));
        return 0;
      }
      case "grafico": {
        const svg = graficoSvg();
        if (resto[0]) writeFileSync(resto[0], svg);
        else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        let porta = PORTA_PADRAO;
        for (let i = 0; i < resto.length; i++) {
          if (resto[i] === "--porta" && resto[i + 1]) {
            porta = Number(resto[i + 1]);
            if (!Number.isInteger(porta) || porta <= 0) throw new Error(`porta inválida: ${resto[i + 1]}`);
            i++;
          } else {
            throw new Error(`argumento desconhecido: ${resto[i]}`);
          }
        }
        servir(porta);
        return 0;
      }
      default:
        throw new Error(`comando desconhecido: ${comando} (tente --help)`);
    }
  } catch (e) {
    console.error(`erro: ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
