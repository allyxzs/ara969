import { test } from "node:test";
import assert from "node:assert/strict";
import { analisar, classificar } from "../src/floresta.ts";
import { gradeDemo, resultadoDemo } from "../src/demo.ts";

test("demo valores fixos", () => {
  const r = resultadoDemo();
  assert.equal(r.totalPixels, 120);
  assert.equal(r.areaTotalHa, 750);
  assert.equal(r.coberturaUtilPct, 91.67);
  assert.equal(r.ndviMedioAntes, 0.7825);
  assert.equal(r.ndviMedioDepois, 0.6998);
  assert.equal(r.classes.perda.pixels, 12);
  assert.equal(r.classes.perda.areaHa, 75);
  assert.equal(r.classes.nuvem.pixels, 10);
  assert.equal(r.classes.saudavel.pixels, 88);
  assert.equal(r.focos.length, 2);
  assert.equal(r.focos[0].pixels, 10);
  assert.equal(r.focos[0].areaHa, 62.5);
  assert.equal(r.focos[1].pixels, 2);
  assert.match(r.aviso, /Simulação rotulada/);
});

test("demo determinística", () => {
  assert.deepEqual(resultadoDemo(), resultadoDemo());
  assert.deepEqual(gradeDemo(), gradeDemo());
});

test("classificação: nuvem vence perda, limiares", () => {
  const base = { linha: 0, coluna: 0, ndviAntes: 0.8, ndviDepois: 0.3, nuvemPct: 5 };
  assert.equal(classificar(base, 0.25, 50), "perda");
  assert.equal(classificar({ ...base, nuvemPct: 80 }, 0.25, 50), "nuvem");
  assert.equal(classificar({ ...base, ndviDepois: 0.65 }, 0.25, 50), "estresse");
  assert.equal(classificar({ ...base, ndviDepois: 0.78 }, 0.25, 50), "saudavel");
  assert.equal(classificar({ ...base, ndviAntes: 0.5, ndviDepois: 0.5 }, 0.25, 50), "ralo");
  // Queda grande mas ainda verde: estresse, não perda.
  assert.equal(classificar({ ...base, ndviAntes: 0.95, ndviDepois: 0.6 }, 0.25, 50), "estresse");
});

test("focos: diagonal não conecta, vizinho conecta", () => {
  const grade = {
    largura: 3, altura: 3, pixelHa: 10,
    pixels: [
      { linha: 0, coluna: 0, ndviAntes: 0.8, ndviDepois: 0.3, nuvemPct: 0 },
      { linha: 1, coluna: 1, ndviAntes: 0.8, ndviDepois: 0.3, nuvemPct: 0 },
      { linha: 1, coluna: 2, ndviAntes: 0.8, ndviDepois: 0.3, nuvemPct: 0 },
      { linha: 2, coluna: 2, ndviAntes: 0.8, ndviDepois: 0.79, nuvemPct: 0 },
    ],
  };
  const r = analisar(grade);
  assert.equal(r.focos.length, 2);
  assert.equal(r.focos[0].pixels, 2);
  assert.equal(r.focos[0].areaHa, 20);
});

test("limiar mais alto reduz alertas", () => {
  const g = gradeDemo();
  const frouxo = analisar({ ...g, limiarPerda: 0.1 });
  const duro = analisar({ ...g, limiarPerda: 0.6 });
  assert.ok(frouxo.classes.perda.pixels >= resultadoDemo().classes.perda.pixels);
  assert.equal(duro.classes.perda.pixels, 0);
});

test("validação rejeita grade inválida", () => {
  assert.throws(() => analisar(null), /objeto/);
  assert.throws(() => analisar({ largura: 2, altura: 2, pixelHa: 1, pixels: [] }), /não vazia/);
  assert.throws(
    () => analisar({ largura: 1, altura: 1, pixelHa: 1, pixels: [{ linha: 5, coluna: 0, ndviAntes: 0.8, ndviDepois: 0.7, nuvemPct: 0 }] }),
    /fora da grade/,
  );
  assert.throws(
    () => analisar({ largura: 1, altura: 1, pixelHa: 1, pixels: [{ linha: 0, coluna: 0, ndviAntes: 2, ndviDepois: 0.7, nuvemPct: 0 }] }),
    /NDVI/,
  );
  const dup = { linha: 0, coluna: 0, ndviAntes: 0.8, ndviDepois: 0.7, nuvemPct: 0 };
  assert.throws(() => analisar({ largura: 1, altura: 1, pixelHa: 1, pixels: [dup, dup] }), /duplicado/);
});

test("cobertura útil exclui nuvem das médias", () => {
  const r = analisar({
    largura: 2, altura: 1, pixelHa: 5,
    pixels: [
      { linha: 0, coluna: 0, ndviAntes: 0.8, ndviDepois: 0.8, nuvemPct: 0 },
      { linha: 0, coluna: 1, ndviAntes: 0.8, ndviDepois: 0.1, nuvemPct: 90 },
    ],
  });
  assert.equal(r.coberturaUtilPct, 50);
  assert.equal(r.ndviMedioDepois, 0.8);
  assert.equal(r.classes.perda.pixels, 0);
});
