// Vista de satélite: moldura de visor escura com cantos de mira, grade
// de varredura, linha de varredura animada, mapa de pixels e painel de
// telemetria monoespaçado. Tudo inline, sem CDN nem fonte externa.
export const PAGINA_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 969 — Visor de Satélite · Florestas em Tempo Real</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;background:#05100a;color:#c8e6c9;font-family:ui-monospace,Menlo,Consolas,monospace}
  .visor{max-width:1060px;margin:22px auto;padding:18px;border:3px solid #2e5b3a;border-radius:14px;
    background:#0b1a12;box-shadow:0 0 0 6px #12291a,0 24px 60px rgba(0,0,0,.7)}
  header{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px}
  h1{margin:0;font-size:22px;letter-spacing:3px;color:#e8f5e9}
  h1 .rec{color:#ff5252}
  .sub{color:#81c784;font-size:13px;margin-top:4px}
  .aviso{border:1px dashed #f2b705;color:#ffe082;padding:8px 12px;margin:14px 0;font-size:12.5px;background:rgba(242,183,5,.07)}
  .palco{display:grid;grid-template-columns:1fr 250px;gap:16px}
  @media(max-width:760px){.palco{grid-template-columns:1fr}}
  .mira{position:relative;padding:14px;background:#07130c}
  .canto{position:absolute;width:34px;height:34px;border:3px solid #a5d6a7;z-index:3}
  .canto.tl{top:0;left:0;border-right:none;border-bottom:none}
  .canto.tr{top:0;right:0;border-left:none;border-bottom:none}
  .canto.bl{bottom:0;left:0;border-right:none;border-top:none}
  .canto.br{bottom:0;right:0;border-left:none;border-top:none}
  .mapa{position:relative;display:grid;gap:2px;overflow:hidden}
  .mapa::after{content:"";position:absolute;inset:0;pointer-events:none;
    background:repeating-linear-gradient(0deg,transparent 0 47px,rgba(165,214,167,.25) 47px 48px),
               repeating-linear-gradient(90deg,transparent 0 47px,rgba(165,214,167,.25) 47px 48px)}
  .varredura{position:absolute;left:0;right:0;height:26px;z-index:2;pointer-events:none;
    background:linear-gradient(180deg,transparent,rgba(129,199,132,.35),transparent);
    animation:desce 5s linear infinite}
  @keyframes desce{from{top:-30px}to{top:100%}}
  .px{aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:15px;color:#fff;cursor:pointer}
  .px:hover{outline:2px solid #fff;outline-offset:-2px}
  .telemetria{border:1px solid #2e5b3a;padding:12px 14px;font-size:13px;line-height:1.75;background:#08160e}
  .telemetria h2{margin:0 0 6px;font-size:13px;letter-spacing:2px;color:#a5d6a7}
  .telemetria b{color:#e8f5e9}
  .alerta{color:#ff8a80}
  .legenda{margin-top:10px;font-size:12px;line-height:1.9}
  .legenda i{display:inline-block;width:13px;height:13px;margin-right:7px;vertical-align:-2px}
  .controles{display:flex;gap:18px;flex-wrap:wrap;margin-top:16px;align-items:end}
  .controles label{font-size:12px;letter-spacing:1px;color:#a5d6a7;display:block}
  input[type=range]{accent-color:#66bb6a;width:190px}
  button{background:#1b5e20;color:#e8f5e9;border:1px solid #66bb6a;padding:9px 18px;
    font-family:inherit;letter-spacing:2px;cursor:pointer}
  button:hover{background:#2e7d32}
  #leitura{margin-top:12px;font-size:13px;color:#ffe082;min-height:20px}
  footer{margin-top:16px;font-size:12px;color:#66a06e;text-align:center}
</style>
</head>
<body>
<div class="visor">
  <header>
    <div>
      <h1><span class="rec">● REC</span> ARA 969 · VISOR ORBITAL</h1>
      <div class="sub">Florestas em Tempo Real — desmatamento e saúde da mata vigiados do espaço (simulado)</div>
    </div>
    <div id="relogio">ALT 786 km · ÓRBITA 969</div>
  </header>
  <div class="aviso">⚠ SIMULAÇÃO ROTULADA: grade de pixels fictícia e NDVI de brinquedo calculados nesta
  máquina (127.0.0.1:9690), sem imagem de satélite real e sem rede. Não é monitoramento florestal
  oficial nem substitui INPE/DETER ou MapBiomas.</div>
  <div class="palco">
    <div class="mira">
      <span class="canto tl"></span><span class="canto tr"></span>
      <span class="canto bl"></span><span class="canto br"></span>
      <div class="mapa" id="mapa"><div class="varredura"></div></div>
    </div>
    <aside class="telemetria">
      <h2>TELEMETRIA</h2>
      <div id="numeros">carregando passagem…</div>
      <div class="legenda" id="legenda"></div>
    </aside>
  </div>
  <div class="controles">
    <div><label for="limiar">LIMIAR DE PERDA (queda de NDVI): <b id="limiarVal">0,25</b></label>
      <input type="range" id="limiar" min="0.10" max="0.50" step="0.01" value="0.25"></div>
    <div><label for="nuvem">NUVEM MÁX. ACEITA: <b id="nuvemVal">50%</b></label>
      <input type="range" id="nuvem" min="10" max="100" step="5" value="50"></div>
    <button id="reprocessar">REPROCESSAR PASSAGEM</button>
  </div>
  <div id="leitura">Clique num pixel para ler NDVI antes/depois, nuvem e classe.</div>
  <footer>pixel de 6,25 ha · foco = pixels de perda conectados · nuvem acima do limiar = inconclusivo, nunca “sem desmatamento”</footer>
</div>
<script>
const CORES={saudavel:'#2e7d32',ralo:'#9ccc65',estresse:'#f2b705',perda:'#c62828',nuvem:'#cfd8dc'};
const ROTULOS={saudavel:'saudável',ralo:'ralo',estresse:'estresse',perda:'perda (alerta)',nuvem:'nuvem (inconclusivo)'};
let gradeDemo=null;
function desenhar(r){
  const mapa=document.getElementById('mapa');
  mapa.style.gridTemplateColumns='repeat('+r.largura+',1fr)';
  mapa.querySelectorAll('.px').forEach(e=>e.remove());
  for(const p of r.pixels){
    const d=document.createElement('div');
    d.className='px'; d.style.background=CORES[p.classe];
    d.textContent=p.classe==='perda'?'!':(p.classe==='nuvem'?'☁':'');
    d.title='linha '+p.linha+', coluna '+p.coluna;
    d.onclick=()=>{
      document.getElementById('leitura').textContent=
        'pixel linha '+p.linha+', coluna '+p.coluna+' · NDVI '+p.ndviAntes.toFixed(3)+' → '+
        p.ndviDepois.toFixed(3)+' (Δ '+p.delta.toFixed(3)+') · nuvem '+p.nuvemPct+'% · classe: '+ROTULOS[p.classe];
    };
    mapa.appendChild(d);
  }
  document.getElementById('numeros').innerHTML=
    'cobertura útil <b>'+r.coberturaUtilPct.toFixed(1)+'%</b><br>'+
    'NDVI médio <b>'+r.ndviMedioAntes.toFixed(3)+' → '+r.ndviMedioDepois.toFixed(3)+'</b><br>'+
    'área total <b>'+r.areaTotalHa.toFixed(2)+' ha</b><br>'+
    '<span class="alerta">perda <b>'+r.classes.perda.areaHa.toFixed(2)+' ha</b> em <b>'+r.focos.length+' foco(s)</b></span>'+
    r.focos.map(f=>'<br>· foco '+f.id+': '+f.areaHa.toFixed(2)+' ha (centro '+f.centroLinha+', '+f.centroColuna+')').join('');
  document.getElementById('legenda').innerHTML=Object.keys(CORES).map(c=>
    '<div><i style="background:'+CORES[c]+'"></i>'+ROTULOS[c]+' — '+r.classes[c].pixels+' px · '+
    r.classes[c].areaHa.toFixed(2)+' ha</div>').join('');
}
async function carregar(){
  const r=await (await fetch('/api/demo')).json();
  desenhar(r.resultado);
  gradeDemo=r.grade;
}
async function reprocessar(){
  if(!gradeDemo) return;
  const grade=Object.assign({},gradeDemo,{
    limiarPerda:Number(document.getElementById('limiar').value),
    limiarNuvemPct:Number(document.getElementById('nuvem').value)});
  const resp=await fetch('/api/analisar',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grade})});
  const dados=await resp.json();
  if(resp.ok) desenhar(dados);
  else document.getElementById('leitura').textContent='erro: '+(dados.erro||resp.status);
}
document.getElementById('limiar').oninput=e=>{
  document.getElementById('limiarVal').textContent=Number(e.target.value).toFixed(2).replace('.',',');};
document.getElementById('nuvem').oninput=e=>{
  document.getElementById('nuvemVal').textContent=e.target.value+'%';};
document.getElementById('reprocessar').onclick=reprocessar;
carregar();
</script>
</body>
</html>
`;
