import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { criarServidor } from "../src/servidor.ts";
import { graficoSvg } from "../src/grafico.ts";
import { gradeDemo } from "../src/demo.ts";

let servidor: Server;
let base = "";

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  if (typeof endereco === "object" && endereco) base = `http://127.0.0.1:${endereco.port}`;
});

after(() => servidor.close());

test("health responde ok com porta", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { ok: boolean; agente: string; porta: number };
  assert.equal(corpo.ok, true);
  assert.equal(corpo.agente, "ara969");
  assert.equal(corpo.porta, 9690);
});

test("página é o visor com rótulo de simulação", async () => {
  const r = await fetch(`${base}/`);
  const html = await r.text();
  assert.equal(r.status, 200);
  assert.match(html, /VISOR ORBITAL/);
  assert.match(html, /SIMULAÇÃO ROTULADA/);
  assert.match(html, /varredura/);
});

test("demo via API traz os valores fixos", async () => {
  const r = await fetch(`${base}/api/demo`);
  const corpo = (await r.json()) as {
    resultado: { classes: { perda: { areaHa: number } }; focos: unknown[] };
    grade: { pixels: unknown[] };
  };
  assert.equal(corpo.resultado.classes.perda.areaHa, 75);
  assert.equal(corpo.resultado.focos.length, 2);
  assert.equal(corpo.grade.pixels.length, 120);
});

test("analisar via POST e erros 400/404/405", async () => {
  const r = await fetch(`${base}/api/analisar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grade: { ...gradeDemo(), limiarPerda: 0.6 } }),
  });
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { classes: { perda: { pixels: number } } };
  assert.equal(corpo.classes.perda.pixels, 0);

  const invalida = await fetch(`${base}/api/analisar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grade: { largura: 1 } }),
  });
  assert.equal(invalida.status, 400);

  assert.equal((await fetch(`${base}/nada`)).status, 404);
  assert.equal((await fetch(`${base}/api/demo`, { method: "POST" })).status, 405);
});

test("grafico determinístico com o mapa e a perda", () => {
  const a = graficoSvg();
  assert.equal(a, graficoSvg());
  assert.match(a, /<svg/);
  assert.match(a, /75\.00 ha/);
  assert.match(a, /não é satélite real/);
});
