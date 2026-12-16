<p align="center">
  <img src="assets/demo.gif" width="820" alt="Visor orbital: a linha de varredura desce sobre o mapa de pixels da mata e os alertas de perda piscam em vermelho">
</p>

<p align="center">
  <img src="assets/logo.svg" width="96" alt="Grade de pixels verdes, amarelos e vermelhos dentro dos cantos de mira de um visor de satélite">
</p>

<h1 align="center">ARA 969 — Florestas em Tempo Real</h1>

<p align="center"><em>Desmatamento e saúde da mata vigiados do espaço — em simulação rotulada, na sua máquina.</em></p>

<p align="center">
  <img src="assets/print.png" width="820" alt="Visor de satélite com mapa de pixels por classe, cantos de mira, grade de varredura e painel de telemetria">
</p>

A **Florestas em Tempo Real** vigia uma **grade de pixels florestais
simulada**: cada pixel traz um **NDVI de brinquedo** antes/depois (o
índice de vegetação que satélites reais estimam pela luz refletida) e o
percentual de **nuvem**. O agente classifica cada pixel — **saudável**,
**ralo**, **estresse**, **perda (alerta)** ou **nuvem (inconclusivo)** —,
agrupa os pixels de perda em **focos conectados**, soma áreas em
hectares e declara a **cobertura útil** da passagem. Tudo **100% na sua
máquina**, em TypeScript só com a biblioteca padrão do Node 22+.

> **Honestidade científica:** é uma **simulação rotulada**. Não há imagem
> de satélite real, rede nem IA: os pixels da demo são fictícios e o
> NDVI é inventado por fórmula fixa. Nuvem acima do limiar vira
> **inconclusivo** — nunca "sem desmatamento". Isto **não substitui**
> monitoramento oficial (INPE/DETER, MapBiomas) nem fiscalização.

É o agente **969** da família ARA (9xx — Inteligência & Pesquisa).

## A demonstração

`./bin/ara969 demo` processa uma passagem fictícia de 12×10 pixels
(pixel de 6,25 ha, data de referência fixa 2026-12-16), sempre com os
mesmos valores:

| Classe | Pixels | Área | % |
|---|---|---|---|
| perda (alerta) | 12 | 75,00 ha | 10,00% |
| estresse | 10 | 62,50 ha | 8,33% |
| saudável | 88 | 550,00 ha | 73,33% |
| ralo | 0 | 0,00 ha | 0,00% |
| nuvem (inconclusivo) | 10 | 62,50 ha | 8,33% |

- **Cobertura útil: 91,67%** (a faixa de nuvem no norte esconde o resto).
- **NDVI médio** (só pixels úteis): **0,7825 → 0,6998** (Δ −0,0828).
- **2 focos de perda**: o maior com 10 pixels / 62,50 ha (centro linha 7,
  coluna 8,5) e um menor isolado com 2 pixels / 12,50 ha.

<p align="center">
  <img src="assets/grafico.svg" width="820" alt="Mapa SVG da grade da demo com pixels coloridos por classe, grade de varredura e legenda">
</p>

## Como a classificação funciona

1. **Nuvem primeiro**: `nuvemPct ≥ limiarNuvemPct` (padrão 50%) →
   inconclusivo, fora das médias.
2. **Perda**: queda de NDVI `≥ limiarPerda` (padrão 0,25) **e** NDVI
   depois `< 0,45` — caiu e ficou ralo.
3. **Estresse**: queda `≥ 0,12` sem virar perda.
4. **Saudável**: NDVI depois `≥ 0,60`; o resto é **ralo**.
5. **Focos**: componentes conectados (4 vizinhos) de pixels de perda,
   com área, centro e Δ médio.

## Como rodar

Pré-requisito: Node 22.18+ (type stripping nativo; zero dependências,
sem build).

```sh
./bin/ara969 demo                          # passagem simulada da demo
./bin/ara969 analisar exemplo/grade.json   # analisa a sua grade (JSON)
./bin/ara969 grafico assets/grafico.svg    # mapa SVG da demo
./bin/ara969 serve                         # visor web em http://127.0.0.1:9690
./bin/ara969 --help                        # ajuda completa
```

Formato da grade (veja `exemplo/grade.json`):

```json
{"largura":4,"altura":3,"pixelHa":6.25,"limiarPerda":0.25,"limiarNuvemPct":50,
 "pixels":[{"linha":0,"coluna":0,"ndviAntes":0.8,"ndviDepois":0.78,"nuvemPct":5}]}
```

Também dá para usar o `Makefile`: `make demo`, `make serve`,
`make test`, `make check`.

## O visor web

`./bin/ara969 serve` abre o visor em **http://127.0.0.1:9690** — só
nesta máquina, nunca na rede. A interface é a **vista de satélite com
moldura de visor**: cantos de mira, **grade de varredura**, linha de
varredura descendo sobre o mapa de pixels, `● REC`, painel de
**telemetria** e legenda. Ajuste o limiar de perda e a nuvem máxima e
reprocesse a passagem; clique num pixel para ler NDVI antes/depois,
nuvem e classe. Tudo desenhado à mão em CSS, fontes do sistema, zero
CDN — funciona offline.

### API JSON

| Rota | Método | O que faz |
|---|---|---|
| `/` | GET | o visor (HTML) |
| `/api/health` | GET | `{"ok":true, ...}` |
| `/api/demo` | GET | grade da demo + resultado |
| `/api/analisar` | POST | `{"grade":{...}}` → classes, focos, cobertura |

Respostas: `200` sucesso, `400` grade inválida, `404` rota
desconhecida, `405` método errado. Corpo limitado a 512 KB,
`Cache-Control: no-store`.

```sh
curl -s http://127.0.0.1:9690/api/health
```

## Testes

```sh
make test    # node --test tests/*.test.ts
make check   # testes + grafico byte a byte + demo + analisar no exemplo
```

Os testes cobrem valores fixos da demo, determinismo, classificação
(nuvem vence perda, queda grande ainda verde é estresse), focos
(diagonal não conecta), limiar mais alto reduzindo alertas, validação
da grade, cobertura útil, gráfico determinístico e o servidor (health,
página, demo, analisar e erros).

## Privacidade

Local e privado por construção: o servidor escuta só em `127.0.0.1`,
não há chamadas de rede, CDN, fonte externa, conta ou telemetria. Suas
grades não saem da máquina.

## Licença

MIT — veja [LICENSE](LICENSE). Copyright (c) 2026 allyxzs.
