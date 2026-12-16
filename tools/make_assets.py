#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460): visor orbital com
o mapa de pixels REAL de assets/grafico.svg (gerado pelo código) e os
números da saída de `./bin/ara969 demo`. Linha de varredura desce e os
alertas de perda piscam no GIF."""
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
L, A = 820, 460
FD = "/usr/share/fonts/truetype/dejavu/"


def fonte(nome, tam):
    return ImageFont.truetype(FD + nome, tam)


MONO = lambda t: fonte("DejaVuSansMono.ttf", t)  # noqa: E731
MONO_B = lambda t: fonte("DejaVuSansMono-Bold.ttf", t)  # noqa: E731

CORES = {
    "#2e7d32": (46, 125, 50), "#9ccc65": (156, 204, 101),
    "#f2b705": (242, 183, 5), "#c62828": (198, 40, 40),
    "#cfd8dc": (207, 216, 220),
}


def ler_dados():
    saida = subprocess.run([str(RAIZ / "bin" / "ara969"), "demo"],
                           capture_output=True, text=True, check=True, cwd=RAIZ).stdout
    perda = re.search(r"perda: (\d+) pixels · ([\d.]+) ha", saida)
    cobertura = re.search(r"cobertura_util_pct: ([\d.]+)", saida)
    focos = re.search(r"focos_de_perda: (\d+)", saida)
    svg = (RAIZ / "assets" / "grafico.svg").read_text(encoding="utf-8")
    pixels = re.findall(r'<rect x="\d+" y="\d+" width="44" height="44" fill="(#[0-9a-f]+)"/>', svg)
    if len(pixels) != 120 or not (perda and cobertura and focos):
        sys.exit(f"demo/grafico inesperados: {len(pixels)} pixels")
    return pixels, perda.group(2), cobertura.group(1), focos.group(1)


def cena(pixels, perda_ha, cobertura, focos, varredura_y=None, alerta_ligado=True):
    img = Image.new("RGB", (L, A), (5, 16, 10))
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([8, 8, L - 8, A - 8], outline=(46, 91, 58), width=3)
    d.ellipse([30, 24, 44, 38], fill=(255, 82, 82))
    d.text((52, 22), "REC  ARA 969 · VISOR ORBITAL", font=MONO_B(21), fill=(232, 245, 233))
    d.text((30, 52), "Florestas em Tempo Real — simulação rotulada, NDVI de brinquedo",
           font=MONO(13), fill=(129, 199, 132))
    # mapa 12x10
    x0, y0, cel = 34, 86, 34
    for i, cor in enumerate(pixels):
        linha, coluna = divmod(i, 12)
        x, y = x0 + coluna * cel, y0 + linha * cel
        rgb = CORES[cor]
        if cor == "#c62828" and not alerta_ligado:
            rgb = (120, 30, 30)
        d.rectangle([x, y, x + cel - 2, y + cel - 2], fill=rgb)
        if cor == "#c62828":
            d.text((x + cel / 2 - 1, y + cel / 2 - 1), "!", font=MONO_B(16),
                   fill=(255, 255, 255), anchor="mm")
        if cor == "#cfd8dc":
            d.ellipse([x + 6, y + 11, x + cel - 8, y + cel - 12], fill=(236, 239, 241))
    # grade de varredura
    for c in range(0, 13, 3):
        d.line([(x0 + c * cel, y0), (x0 + c * cel, y0 + 10 * cel)], fill=(165, 214, 167, 90))
    for l in range(0, 11, 3):
        d.line([(x0, y0 + l * cel), (x0 + 12 * cel, y0 + l * cel)], fill=(165, 214, 167, 90))
    if varredura_y is not None:
        d.rectangle([x0, varredura_y, x0 + 12 * cel, varredura_y + 18], fill=(129, 199, 132, 80))
        d.line([(x0, varredura_y + 9), (x0 + 12 * cel, varredura_y + 9)],
               fill=(200, 230, 201), width=2)
    # cantos da mira
    for (cx, cy, dx, dy) in [(22, 74, 1, 1), (x0 + 12 * cel + 12, 74, -1, 1),
                             (22, y0 + 10 * cel + 12, 1, -1),
                             (x0 + 12 * cel + 12, y0 + 10 * cel + 12, -1, -1)]:
        d.line([(cx, cy), (cx + dx * 30, cy)], fill=(165, 214, 167), width=4)
        d.line([(cx, cy), (cx, cy + dy * 30)], fill=(165, 214, 167), width=4)
    # telemetria
    tx = 486
    d.rectangle([tx, 86, L - 30, 426], outline=(46, 91, 58), width=2)
    d.text((tx + 16, 100), "TELEMETRIA", font=MONO_B(15), fill=(165, 214, 167))
    linhas = [
        f"cobertura útil {cobertura}%",
        f"perda {perda_ha} ha",
        f"focos de perda {focos}",
        "pixel de 6,25 ha",
        "grade 12x10 · 750 ha",
    ]
    for i, texto in enumerate(linhas):
        cor = (255, 138, 128) if texto.startswith("perda") else (200, 230, 201)
        d.text((tx + 16, 132 + i * 30), texto, font=MONO(15), fill=cor)
    legenda = [("#2e7d32", "saudável"), ("#f2b705", "estresse"),
               ("#c62828", "perda (alerta)"), ("#cfd8dc", "nuvem")]
    for i, (cor, rotulo) in enumerate(legenda):
        y = 300 + i * 30
        d.rectangle([tx + 16, y, tx + 34, y + 18], fill=CORES[cor])
        d.text((tx + 44, y), rotulo, font=MONO(14), fill=(200, 230, 201))
    d.text((30, A - 30), "127.0.0.1:9690 · sem satélite real · não é monitoramento oficial",
           font=MONO(12.5), fill=(102, 160, 110))
    return img


def main():
    pixels, perda_ha, cobertura, focos = ler_dados()
    cena(pixels, perda_ha, cobertura, focos, varredura_y=86 + 5 * 34).save(
        RAIZ / "assets" / "print.png")
    quadros = []
    for i in range(12):
        y = 86 + int((10 * 34) * i / 11)
        quadros.append(cena(pixels, perda_ha, cobertura, focos,
                            varredura_y=y, alerta_ligado=(i % 2 == 0)))
    quadros[0].save(RAIZ / "assets" / "demo.gif", save_all=True,
                    append_images=quadros[1:], duration=420, loop=0)
    print("assets gerados: print.png e demo.gif (12 quadros)")


if __name__ == "__main__":
    main()
