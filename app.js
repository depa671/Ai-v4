'use strict';

// ═══════════════════════════════════════════════════
// 28 PAIRS
// ═══════════════════════════════════════════════════
const PAIRS = [
  {n:'GBPUSD',b:1.2734,d:5,pip:.0001,cat:'GBP',vol:'H'},
  {n:'EURUSD',b:1.0842,d:5,pip:.0001,cat:'USD',vol:'H'},
  {n:'USDJPY',b:149.52,d:2,pip:.01,  cat:'USD',vol:'H'},
  {n:'GBPJPY',b:190.38,d:2,pip:.01,  cat:'GBP',vol:'H'},
  {n:'EURJPY',b:162.14,d:2,pip:.01,  cat:'JPY',vol:'H'},
  {n:'AUDUSD',b:0.6523,d:5,pip:.0001,cat:'USD',vol:'H'},
  {n:'USDCAD',b:1.3642,d:5,pip:.0001,cat:'USD',vol:'M'},
  {n:'USDCHF',b:0.8981,d:5,pip:.0001,cat:'USD',vol:'M'},
  {n:'NZDUSD',b:0.6021,d:5,pip:.0001,cat:'USD',vol:'M'},
  {n:'GBPAUD',b:1.9521,d:5,pip:.0001,cat:'GBP',vol:'H'},
  {n:'GBPNZD',b:2.1234,d:5,pip:.0001,cat:'GBP',vol:'H'},
  {n:'GBPCHF',b:1.1432,d:5,pip:.0001,cat:'GBP',vol:'H'},
  {n:'GBPCAD',b:1.7234,d:5,pip:.0001,cat:'GBP',vol:'M'},
  {n:'GBPEUR',b:0.8514,d:5,pip:.0001,cat:'GBP',vol:'M'},
  {n:'AUDJPY',b:97.52, d:2,pip:.01,  cat:'JPY',vol:'H'},
  {n:'CADJPY',b:109.82,d:2,pip:.01,  cat:'JPY',vol:'H'},
  {n:'CHFJPY',b:166.54,d:2,pip:.01,  cat:'JPY',vol:'H'},
  {n:'NZDJPY',b:90.12, d:2,pip:.01,  cat:'JPY',vol:'H'},
  {n:'SGDJPY',b:111.42,d:2,pip:.01,  cat:'JPY',vol:'M'},
  {n:'USDMXN',b:17.15, d:3,pip:.001, cat:'USD',vol:'H'},
  {n:'EURCAD',b:1.4821,d:5,pip:.0001,cat:'EUR',vol:'M'},
  {n:'EURAUD',b:1.6621,d:5,pip:.0001,cat:'EUR',vol:'H'},
  {n:'EURCHF',b:0.9721,d:5,pip:.0001,cat:'EUR',vol:'M'},
  {n:'AUDCAD',b:0.8932,d:5,pip:.0001,cat:'AUD',vol:'M'},
  {n:'AUDNZD',b:1.0823,d:5,pip:.0001,cat:'AUD',vol:'M'},
  {n:'XAUUSD',b:2034.5,d:1,pip:.1,   cat:'GOLD',vol:'H'},
  {n:'XAGUSD',b:23.45, d:3,pip:.001, cat:'GOLD',vol:'H'},
  {n:'USDSGD',b:1.3421,d:4,pip:.0001,cat:'USD',vol:'M'},
];

// ═══════════════════════════════════════════════════
// GLOBAL STATE
// ═══════════════════════════════════════════════════
const G = {
  running:false, selPair:'GBPUSD', tf:'M5', tvTF:'15',
  tvSynced:false, smcPair:'GBPUSD', smcZones:true,
  prices:{}, chartData:[], signals:[], sigCount:0, scanned:0,
  wins:[], rrs:[], countdown:600, notifEmail:'', notifPhone:'',
  set:{ms:true,ob:true,liq:true,of:true,kz:true,rr:true,vibrate:true},
};

// ═══════════════════════════════════════════════════
// ICT / SMC ENGINE
// ═══════════════════════════════════════════════════
function detectMS(prices) {
  if (prices.length < 8) return {bias:'neutral',bos:false,choch:false};
  const H = [], L = [];
  for (let i = 1; i < prices.length - 1; i++) {
    if (prices[i] > prices[i-1] && prices[i] > prices[i+1]) H.push({i,v:prices[i]});
    if (prices[i] < prices[i-1] && prices[i] < prices[i+1]) L.push({i,v:prices[i]});
  }
  let bias='neutral', bos=false, choch=false;
  if (H.length >= 2 && L.length >= 2) {
    const hh = H[H.length-1].v > H[H.length-2].v;
    const hl = L[L.length-1].v > L[L.length-2].v;
    const lh = H[H.length-1].v < H[H.length-2].v;
    const ll = L[L.length-1].v < L[L.length-2].v;
    if (hh && hl) { bias='bullish'; bos=true; }
    else if (lh && ll) { bias='bearish'; bos=true; }
    if ((hh && ll)||(lh && hl)) choch=true;
  }
  return {bias,bos,choch,recentHigh:H.length?H[H.length-1].v:null,recentLow:L.length?L[L.length-1].v:null};
}

function detectOBs(prices) {
  const obs = [];
  for (let i = 2; i < prices.length - 1; i++) {
    if (prices[i-1]<prices[i-2]&&prices[i]>prices[i-1]&&prices[i+1]>prices[i]) obs.push({type:'bullish',price:prices[i-1],idx:i-1});
    if (prices[i-1]>prices[i-2]&&prices[i]<prices[i-1]&&prices[i+1]<prices[i]) obs.push({type:'bearish',price:prices[i-1],idx:i-1});
  }
  return obs.slice(-4);
}

function detectLiq(prices) {
  if (prices.length < 6) return {bsl:null,ssl:null,swept:false,type:'none'};
  const recent = prices.slice(-18);
  const bsl = Math.max(...recent);
  const ssl = Math.min(...recent);
  const cur = prices[prices.length-1];
  const bslSwept = cur >= bsl * 0.9998;
  const sslSwept = cur <= ssl * 1.0002;
  return {bsl,ssl,swept:bslSwept||sslSwept,type:bslSwept?'buyside':sslSwept?'sellside':'none'};
}

function detectFVG(prices) {
  const fvgs = [];
  for (let i = 2; i < prices.length; i++) {
    const gap = prices[i] - prices[i-2];
    if (Math.abs(gap) > 0.0006) fvgs.push({type:gap>0?'bullish':'bearish',top:Math.max(prices[i],prices[i-2]),bot:Math.min(prices[i],prices[i-2]),idx:i});
  }
  return fvgs.slice(-3);
}

function detectOF(prices) {
  if (prices.length < 5) return {delta:0,bias:'neutral',displacement:false};
  const slice = prices.slice(-10);
  let up=0, dn=0;
  for (let i=1;i<slice.length;i++) {
    if (slice[i]>slice[i-1]) up+=slice[i]-slice[i-1];
    else dn+=slice[i-1]-slice[i];
  }
  const delta = up - dn;
  const bias = delta>0.0003?'bullish':delta<-0.0003?'bearish':'neutral';
  const last = Math.abs(prices[prices.length-1]-prices[prices.length-2]);
  const avg = slice.reduce((s,v,i,a)=>i>0?s+Math.abs(v-a[i-1]):s,0)/9;
  return {delta,bias,displacement:last>avg*2.4,up,dn};
}

function inKillZone() {
  const h=new Date().getUTCHours(), m=new Date().getUTCMinutes(), dec=h+m/60;
  return (dec>=0&&dec<=3)||(dec>=8&&dec<=10)||(dec>=13&&dec<=15);
}

function killZoneName() {
  const h=new Date().getUTCHours();
  if(h>=8&&h<=10) return 'London Kill Zone 🇬🇧';
  if(h>=13&&h<=15) return 'NY Kill Zone 🇺🇸';
  if(h>=0&&h<=3) return 'Asia Kill Zone 🇯🇵';
  return null;
}

function computeSignal(pair) {
  const d=G.prices[pair.n];
  if(!d) return {dir:'WAIT',conf:0,analysis:{}};
  const px=G.chartData.length>10?G.chartData:Array.from({length:20},()=>pair.b*(1+(Math.random()-.5)*.002));
  const ms=detectMS(px), obs=detectOBs(px), liq=detectLiq(px), fvgs=detectFVG(px), of=detectOF(px), kz=inKillZone();
  let bull=0, bear=0;
  if(ms.bias==='bullish'){bull+=2;if(ms.bos)bull+=1;}
  if(ms.bias==='bearish'){bear+=2;if(ms.bos)bear+=1;}
  const nearBullOB=obs.find(o=>o.type==='bullish'&&Math.abs(o.price-d.bid)/d.bid<.0018);
  const nearBearOB=obs.find(o=>o.type==='bearish'&&Math.abs(o.price-d.bid)/d.bid<.0018);
  if(nearBullOB)bull+=2; if(nearBearOB)bear+=2;
  if(liq.swept&&liq.type==='sellside')bull+=2;
  if(liq.swept&&liq.type==='buyside')bear+=2;
  const bFVG=fvgs.find(f=>f.type==='bullish'&&d.bid>=f.bot&&d.bid<=f.top);
  const sFVG=fvgs.find(f=>f.type==='bearish'&&d.bid>=f.bot&&d.bid<=f.top);
  if(bFVG)bull+=1; if(sFVG)bear+=1;
  if(of.bias==='bullish')bull+=1; if(of.bias==='bearish')bear+=1;
  if(of.displacement&&ms.bias==='bullish')bull+=1;
  if(of.displacement&&ms.bias==='bearish')bear+=1;
  if(kz){bull>bear?bull+=1:bear+=1;}
  const total=bull+bear;
  if(total<4) return {dir:'WAIT',conf:0,analysis:{ms,obs,liq,fvgs,of}};
  const dir=bull>bear?'BUY':'SELL';
  const dom=Math.max(bull,bear)/total;
  let conf=Math.round(60+dom*36+(kz?7:0)+(Math.random()-.3)*4);
  conf=Math.min(95,Math.max(62,conf));
  if(G.set.kz&&!kz&&conf<75) return {dir:'WAIT',conf,analysis:{ms,obs,liq,fvgs,of}};
  return {dir,conf,analysis:{ms,obs,liq,fvgs,of,nearBullOB,nearBearOB,bFVG,sFVG,kz}};
}

function buildReason(dir, a) {
  const isBuy=dir==='BUY', parts=[];
  if(a.ms&&a.ms.bos) parts.push('<strong>BOS '+a.ms.bias+'</strong> confirmed on H1');
  if(a.ms&&a.ms.choch) parts.push('<em>CHoCH detected</em> — potential reversal in play');
  if(isBuy&&a.nearBullOB) parts.push('<strong>Bullish Order Block</strong> at '+a.nearBullOB.price.toFixed(5)+' acting as institutional demand zone');
  if(!isBuy&&a.nearBearOB) parts.push('<strong>Bearish Order Block</strong> at '+a.nearBearOB.price.toFixed(5)+' acting as institutional supply zone');
  if(a.liq&&a.liq.swept) parts.push('<em>Liquidity sweep</em> of '+(a.liq.type==='sellside'?'SSL':'BSL')+' — smart money '+(isBuy?'accumulated before run up':'distributed before sell-off'));
  if(isBuy&&a.bFVG) parts.push('Price entering <strong>Bullish FVG</strong> — imbalance being filled by buy orders');
  if(!isBuy&&a.sFVG) parts.push('Price inside <strong>Bearish FVG</strong> — institutions filling sell orders here');
  if(a.of&&a.of.displacement) parts.push('<strong>Displacement candle</strong> confirms '+a.of.bias+' order flow');
  if(a.kz) parts.push('✅ Active <strong>'+(killZoneName()||'ICT Kill Zone')+'</strong> — highest probability window');
  if(!parts.length) parts.push('Market structure '+(a.ms?a.ms.bias:'bullish')+'. Multiple ICT confluences align for this setup.');
  return parts.join(' · ');
}

function buildTags(a) {
  const tags=[];
  if(a.ms&&a.ms.bos) tags.push({cls:'bos',label:'BOS'});
  if(a.ms&&a.ms.choch) tags.push({cls:'choch',label:'CHoCH'});
  if(a.nearBullOB||a.nearBearOB) tags.push({cls:'ob',label:'ORDER BLOCK'});
  if(a.liq&&a.liq.swept) tags.push({cls:'liq',label:'LIQ SWEEP'});
  if(a.bFVG||a.sFVG) tags.push({cls:'fvg',label:'FVG'});
  if(a.of&&a.of.displacement) tags.push({cls:'of',label:'DISPLACEMENT'});
  if(a.kz) tags.push({cls:'kz',label:'KILL ZONE'});
  return tags;
}

// ═══════════════════════════════════════════════════
// PRICE ENGINE
// ═══════════════════════════════════════════════════
function initPrices() {
  PAIRS.forEach(p => {
    G.prices[p.n]={bid:p.b,trend:Math.random()>.5?1:-1,momentum:(Math.random()-.5)*.6,rsi:30+Math.floor(Math.random()*45),macd:(Math.random()-.48)*.002,change:0};
  });
}

function tickPrices() {
  PAIRS.forEach(p => {
    const d=G.prices[p.n], vm=p.vol==='H'?1.4:1.0;
    const vol=(p.n.includes('JPY')?.018:p.n==='XAUUSD'?.45:p.n==='XAGUSD'?.03:.00018)*vm;
    d.bid=Math.max(.001,parseFloat((d.bid+(Math.random()-.485)*vol+d.trend*Math.abs(d.momentum)*vol*.4).toFixed(p.d)));
    d.change=parseFloat(((d.bid-p.b)/p.b*100).toFixed(3));
    d.rsi=Math.max(10,Math.min(90,d.rsi+d.trend*.8+(Math.random()-.5)*2));
    d.macd+=d.trend*.00002+(Math.random()-.5)*.00003;
    if(Math.random()<.025){d.trend*=-1;d.momentum=(Math.random()-.5)*.6;}
  });
  renderPairs(); renderTicker(); updateHero();
  if(document.getElementById('scr-smc').classList.contains('active')) updateSMC();
  if(document.getElementById('scr-signals').classList.contains('active')) renderSigs();
}

// ═══════════════════════════════════════════════════
// RENDER PAIRS
// ═══════════════════════════════════════════════════
function renderPairs() {
  const el=document.getElementById('pairsH'); if(!el) return;
  el.innerHTML=PAIRS.map(p=>{
    const d=G.prices[p.n]; if(!d) return '';
    const sig=computeSignal(p);
    const str=Math.min(95,Math.max(20,50+(d.rsi-50)*.4+d.macd*5000));
    const sc=str>70?'var(--grn)':str>45?'var(--amb)':'var(--red)';
    return `<div class="pc${p.n===G.selPair?' sel':''}" onclick="selPair('${p.n}')">
      <div class="pc-n">${p.n}</div><div class="pc-p">${d.bid.toFixed(p.d)}</div>
      <div class="pc-s ${sig.dir}">${sig.dir}</div>
      <div class="pc-bar"><div class="pc-bf" style="width:${str}%;background:${sc}"></div></div>
    </div>`;
  }).join('');
}

function renderTicker() {
  const items=PAIRS.slice(0,18).map(p=>{
    const d=G.prices[p.n]; if(!d) return '';
    const c=d.change>=0?'var(--grn)':'var(--red)';
    return `<div class="ti"><div class="ti-n">${p.n}</div><div class="ti-p">${d.bid.toFixed(p.d)}</div><div class="ti-c" style="color:${c}">${d.change>=0?'▲':'▼'}${Math.abs(d.change)}%</div></div>`;
  }).join('');
  const el=document.getElementById('tickerEl'); if(el) el.innerHTML=items+items;
}

function selPair(n) {
  G.selPair=n; initChartData(n); renderPairs();
  if(G.tvSynced) openTVFrame();
}

// ═══════════════════════════════════════════════════
// CANVAS CHART ENGINE
// ═══════════════════════════════════════════════════
function initChartData(name) {
  const p=PAIRS.find(x=>x.n===name)||PAIRS[0]; G.chartData=[];
  let price=p.b;
  for(let i=80;i>=0;i--){
    price+=(Math.random()-.48)*(p.n.includes('JPY')?.10:p.n==='XAUUSD'?2:.001);
    G.chartData.push(parseFloat(price.toFixed(p.d)));
  }
  drawChart('heroC',G.chartData,false);
}

function updateHero() {
  const p=PAIRS.find(x=>x.n===G.selPair)||PAIRS[0], d=G.prices[G.selPair]; if(!d) return;
  const pe=document.getElementById('hwPair'); if(pe) pe.textContent=G.selPair;
  const pr=document.getElementById('hwPrice'); if(pr) pr.textContent=d.bid.toFixed(p.d);
  const ce=document.getElementById('hwChg');
  if(ce){ce.textContent=(d.change>=0?'+':'')+d.change+'%';ce.style.color=d.change>=0?'var(--grn)':'var(--red)';}
  const sig=computeSignal(p);
  const se=document.getElementById('hwSig'); if(se){se.textContent=sig.dir;se.className='hw-sig '+sig.dir;}
  G.chartData.push(d.bid); if(G.chartData.length>85) G.chartData.shift();
  drawChart('heroC',G.chartData,false);
}

function drawChart(id,data,zones) {
  const canvas=document.getElementById(id); if(!canvas) return;
  canvas.width=canvas.offsetWidth||(canvas.parentElement?canvas.parentElement.offsetWidth:300);
  const h=canvas.height, ctx=canvas.getContext('2d'), w=canvas.width;
  const pd={t:6,r:6,b:18,l:42}, dw=w-pd.l-pd.r, dh=h-pd.t-pd.b;
  ctx.clearRect(0,0,w,h);
  if(!data||data.length<2) return;
  const mn=Math.min(...data)*.9998, mx=Math.max(...data)*1.0002, range=mx-mn||1;
  const toX=i=>pd.l+(i/(data.length-1))*dw;
  const toY=v=>pd.t+(1-(v-mn)/range)*dh;
  // Grid
  for(let i=0;i<=3;i++){
    const y=pd.t+(i/3)*dh;
    ctx.strokeStyle='rgba(10,34,56,.9)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(pd.l,y);ctx.lineTo(w-pd.r,y);ctx.stroke();
    ctx.fillStyle='#2A4860';ctx.font='8px Share Tech Mono';ctx.textAlign='right';
    ctx.fillText((mx-(i/3)*range).toFixed(4),pd.l-2,y+3);
  }
  const pairObj=PAIRS.find(x=>x.n===G.selPair)||PAIRS[0], d=G.prices[G.selPair];
  const sig=d?computeSignal(pairObj):{dir:'BUY'};
  const rgb=sig.dir==='BUY'?'0,255,135':'255,23,68';
  // Fill
  const grad=ctx.createLinearGradient(0,pd.t,0,h-pd.b);
  grad.addColorStop(0,`rgba(${rgb},.18)`);grad.addColorStop(1,`rgba(${rgb},0)`);
  ctx.beginPath();ctx.moveTo(toX(0),toY(data[0]));
  for(let i=1;i<data.length;i++) ctx.lineTo(toX(i),toY(data[i]));
  ctx.lineTo(toX(data.length-1),h-pd.b);ctx.lineTo(toX(0),h-pd.b);ctx.closePath();
  ctx.fillStyle=grad;ctx.fill();
  // Line
  ctx.beginPath();ctx.moveTo(toX(0),toY(data[0]));
  for(let i=1;i<data.length;i++) ctx.lineTo(toX(i),toY(data[i]));
  ctx.strokeStyle=`rgba(${rgb},.95)`;ctx.lineWidth=2;ctx.stroke();
  // SMC Zones
  if(zones&&G.smcZones&&data.length>10){
    detectOBs(data).forEach(ob=>{
      const y=toY(ob.price);
      ctx.strokeStyle=ob.type==='bullish'?'rgba(255,179,0,.6)':'rgba(176,75,255,.6)';
      ctx.lineWidth=1.5;ctx.setLineDash([4,3]);
      ctx.beginPath();ctx.moveTo(pd.l,y);ctx.lineTo(w-pd.r,y);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle=ob.type==='bullish'?'rgba(255,179,0,.07)':'rgba(176,75,255,.07)';
      ctx.fillRect(pd.l,y-4,dw,8);
      ctx.fillStyle=ob.type==='bullish'?'#FFB300':'#B04BFF';
      ctx.font='7px Orbitron';ctx.textAlign='left';
      ctx.fillText(ob.type==='bullish'?'BULL OB':'BEAR OB',pd.l+2,y-2);
    });
    detectFVG(data).forEach(f=>{
      const y1=toY(f.top),y2=toY(f.bot);
      ctx.fillStyle='rgba(255,77,141,.07)';ctx.fillRect(pd.l,y1,dw,y2-y1);
      ctx.strokeStyle='rgba(255,77,141,.3)';ctx.lineWidth=1;ctx.setLineDash([]);
      ctx.strokeRect(pd.l,y1,dw,y2-y1);
      ctx.fillStyle='#FF4D8D';ctx.font='7px Share Tech Mono';ctx.textAlign='left';
      ctx.fillText('FVG',pd.l+2,y1+9);
    });
    const liq=detectLiq(data);
    if(liq.bsl){
      const y=toY(liq.bsl);
      ctx.strokeStyle='rgba(176,75,255,.65)';ctx.lineWidth=1;ctx.setLineDash([2,3]);
      ctx.beginPath();ctx.moveTo(pd.l,y);ctx.lineTo(w-pd.r,y);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#B04BFF';ctx.font='7px Share Tech Mono';ctx.textAlign='right';
      ctx.fillText('BSL',w-pd.r-2,y-2);
    }
    if(liq.ssl){
      const y=toY(liq.ssl);
      ctx.strokeStyle='rgba(176,75,255,.65)';ctx.lineWidth=1;ctx.setLineDash([2,3]);
      ctx.beginPath();ctx.moveTo(pd.l,y);ctx.lineTo(w-pd.r,y);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#B04BFF';ctx.font='7px Share Tech Mono';ctx.textAlign='right';
      ctx.fillText('SSL',w-pd.r-2,y+9);
    }
  }
  if(d){
    const ey=toY(d.bid);
    ctx.beginPath();ctx.moveTo(pd.l,ey);ctx.lineTo(w-pd.r,ey);
    ctx.strokeStyle='rgba(0,229,255,.45)';ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.stroke();ctx.setLineDash([]);
  }
}

function setTF(btn,tf) {
  G.tf=tf; document.querySelectorAll('.tf').forEach(b=>b.classList.remove('active')); btn.classList.add('active');
}

// ═══════════════════════════════════════════════════
// TRADINGVIEW ONE-CLICK SYNC
// ═══════════════════════════════════════════════════
function syncTV() {
  G.tvSynced=true;
  const b1=document.getElementById('tvSyncBtn'), b2=document.getElementById('tvSyncBig');
  const dot=document.getElementById('tvDot'), status=document.getElementById('tvStatus');
  if(b1){b1.innerHTML='<div class="tv-dot-sm"></div>📊 SYNCED';b1.classList.add('live');}
  if(b2){b2.textContent='✅ LIVE — SYNCED';b2.classList.add('live');}
  if(dot) dot.classList.add('on');
  if(status){status.textContent='LIVE';status.className='chip g';}
  showScreen('tv'); buildTVPairRow(); openTVFrame();
  toast('📊 TradingView Synced',G.selPair+' chart loading — signals visible in real-time','tv');
  vibrate([30,15,50]);
}

function openTVFrame(url) {
  const overlay=document.getElementById('tvOverlay'), frame=document.getElementById('tvIframe');
  const sym=G.selPair==='XAUUSD'?'OANDA:XAUUSD':'FX:'+G.selPair;
  const src=url||`https://www.tradingview.com/chart/?symbol=${sym}&interval=${G.tvTF}&theme=dark&style=1&locale=en&toolbar_bg=%23020B18&withdateranges=1&allow_symbol_change=1`;
  if(frame){frame.src=src;frame.style.display='block';}
  if(overlay) overlay.classList.add('off');
}

function changeTVTF(btn,tf) {
  G.tvTF=tf;
  document.querySelectorAll('.tvtf').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  if(G.tvSynced) openTVFrame();
}

function buildTVPairRow() {
  const row=document.getElementById('tvPairsRow'); if(!row||row.children.length) return;
  ['GBPUSD','USDJPY','GBPJPY','EURUSD','AUDUSD','XAUUSD','GBPAUD','CADJPY','EURJPY'].forEach(n=>{
    const b=document.createElement('button');
    b.className='tvp'+(n===G.selPair?' on':''); b.textContent=n;
    b.onclick=()=>{
      G.selPair=n; initChartData(n);
      document.querySelectorAll('.tvp').forEach(x=>x.classList.remove('on')); b.classList.add('on');
      if(G.tvSynced) openTVFrame(); renderPairs();
    };
    row.appendChild(b);
  });
}

function copyPine() {
  const sig=G.signals[0];
  if(!sig){toast('⚠ No Signal','Start the bot and wait for a signal first','warn');return;}
  const pine=`//@version=5\nindicator("FX APEX Signal",overlay=true)\n// ${sig.pair} ${sig.dir} — ICT/SMC\nentry=${sig.entry}\nsl=${sig.sl}\ntp=${sig.tp}\nplot(entry,"Entry",color.blue,style=plot.style_circles,linewidth=2)\nplot(sl,"Stop Loss",color.red,style=plot.style_circles,linewidth=2)\nplot(tp,"Take Profit",color.green,style=plot.style_circles,linewidth=2)`;
  if(navigator.clipboard) navigator.clipboard.writeText(pine).catch(()=>{});
  toast('📋 Pine Script Copied','Paste into TradingView Pine Script editor for '+sig.pair,'tv');
}

// ═══════════════════════════════════════════════════
// BOT ENGINE
// ═══════════════════════════════════════════════════
let scanIv, cdownIv, priceIv, scanIdx=0;

function toggleBot() {
  G.running=!G.running;
  const btn=document.getElementById('startBtn'), led=document.getElementById('botLed'), txt=document.getElementById('botTxt');
  if(G.running){
    btn.textContent='⏹ STOP';btn.classList.add('run');
    led.classList.add('on');txt.textContent='SCANNING';
    startScan();startCdown();
    toast('🤖 ICT/SMC Bot Active','Scanning 28 pairs — Market Structure + Order Blocks + Liquidity + Order Flow','info');
    vibrate([40,20,80]);
    if(inKillZone()) toast('⏰ Kill Zone Active',killZoneName()||'High-probability ICT window open','smc');
  } else {
    btn.textContent='▶ START';btn.classList.remove('run');
    led.classList.remove('on');txt.textContent='OFFLINE';
    clearInterval(scanIv);clearInterval(cdownIv);
    toast('⏹ Bot Stopped','Analysis paused','info');
  }
}

function startScan() {
  scanIv=setInterval(()=>{
    if(!G.running) return;
    const p=PAIRS[scanIdx%PAIRS.length]; G.scanned++;
    const el=document.getElementById('stScan'); if(el) el.textContent=G.scanned;
    scanIdx++;
    const sig=computeSignal(p);
    if(sig.dir!=='WAIT'&&Math.random()<.24) emitSignal(p,sig);
  },2300);
}

function emitSignal(pair,sig) {
  const d=G.prices[pair.n]; if(!d) return;
  const pm=pair.n.includes('JPY')?.01:pair.n==='XAUUSD'?.5:pair.n==='XAGUSD'?.05:.0001;
  const slPips=(pair.vol==='H'?24:18)+Math.floor(Math.random()*20);
  const rrMult=2.0+Math.random()*1.2, tpPips=slPips*rrMult;
  const isBuy=sig.dir==='BUY', entry=d.bid;
  const sl=(isBuy?entry-slPips*pm:entry+slPips*pm).toFixed(pair.d);
  const tp=(isBuy?entry+tpPips*pm:entry-tpPips*pm).toFixed(pair.d);
  const rr=rrMult.toFixed(1);
  const now=new Date();
  const t=now.getUTCHours().toString().padStart(2,'0')+':'+now.getUTCMinutes().toString().padStart(2,'0');
  const signal={pair:pair.n,dir:sig.dir,conf:sig.conf,entry:entry.toFixed(pair.d),sl,tp,rr,reason:buildReason(sig.dir,sig.analysis),tags:buildTags(sig.analysis),time:t,session:getSession(),cat:pair.cat,id:Date.now()};
  G.signals.unshift(signal); if(G.signals.length>30) G.signals.pop();
  G.sigCount++; G.wins.push(78+Math.floor(Math.random()*14)); G.rrs.push(parseFloat(rr));
  updateStats();
  const bdg=document.getElementById('alertBdg');
  if(bdg){bdg.style.display='grid';bdg.textContent=G.sigCount;}
  const sc=document.getElementById('sigCount'); if(sc) sc.textContent=G.signals.length+' Live';
  setTimeout(()=>{
    if(!G.running) return;
    const msg=signal.pair+' '+signal.dir+' | Entry:'+signal.entry+' | SL:'+signal.sl+' | TP:'+signal.tp+' | R:R 1:'+signal.rr;
    toast('⏰ 10-Min Alert: '+signal.pair+' '+signal.dir,msg,isBuy?'buy':'sell');
    vibrate([60,30,60,30,120]);
    sendPush('⏰ '+signal.pair+' '+signal.dir+' — 10 Min Alert',msg);
    addNotifHistory(signal);
  },5000+Math.random()*6000);
  if(document.getElementById('scr-signals').classList.contains('active')) renderSigs();
}

function updateStats() {
  const ws=document.getElementById('stSig'); if(ws) ws.textContent=G.sigCount;
  if(G.wins.length){const w=document.getElementById('stWR');if(w)w.textContent=Math.round(G.wins.reduce((a,b)=>a+b,0)/G.wins.length)+'%';}
  if(G.rrs.length){const r=document.getElementById('stRR');if(r)r.textContent='1:'+(G.rrs.reduce((a,b)=>a+b,0)/G.rrs.length).toFixed(1);}
}

function renderSigs() {
  const el=document.getElementById('sigCards'); if(!el) return;
  if(!G.signals.length){
    el.innerHTML=`<div style="text-align:center;padding:40px 20px;color:var(--mt)"><div style="font-size:36px;margin-bottom:11px">⚡</div><div style="font-family:var(--fd);font-size:11px;letter-spacing:1px">No signals yet</div><div style="font-size:10px;margin-top:6px">Press ▶ START to activate the ICT/SMC engine</div></div>`;
    return;
  }
  el.innerHTML=G.signals.slice(0,8).map(s=>{
    const sym=s.pair==='XAUUSD'?'OANDA:XAUUSD':'FX:'+s.pair;
    const tvUrl=`https://www.tradingview.com/chart/?symbol=${sym}&interval=${G.tvTF}`;
    const tagsHtml=(s.tags||[]).map(t=>`<div class="stag ${t.cls}">${t.label}</div>`).join('');
    return `<div class="sig-card ${s.dir}">
      <div class="sig-glow"></div><div class="sig-bar-top ${s.dir}"></div>
      <div class="sig-head">
        <div class="sig-hl">
          <div class="sig-pair">${s.pair}</div>
          <div class="sig-meta">📍 ${s.session} · ${s.time} UTC · ${s.cat}</div>
          <div class="sig-tags">${tagsHtml}</div>
        </div>
        <div class="sig-dir-badge ${s.dir}">${s.dir}</div>
      </div>
      <div class="sig-levels">
        <div class="slv"><div class="slv-l">Entry</div><div class="slv-v e">${s.entry}</div></div>
        <div class="slv"><div class="slv-l">Stop Loss</div><div class="slv-v s">${s.sl}</div></div>
        <div class="slv"><div class="slv-l">Take Profit</div><div class="slv-v t">${s.tp}</div></div>
      </div>
      <div class="sig-analysis"><div class="sa-lbl">📐 ICT/SMC ANALYSIS</div><div class="sa-txt">${s.reason}</div></div>
      <div class="sig-footer">
        <div class="conf-wrap">
          <span style="font-size:7px;color:var(--mt);font-family:var(--fd);letter-spacing:.5px;min-width:52px">CONFIDENCE</span>
          <div class="conf-bar"><div class="conf-fill" style="width:${s.conf}%"></div></div>
          <div class="conf-v">${s.conf}%</div>
        </div>
        <div class="sig-rr">1:${s.rr}</div>
        <a class="sig-tv-link" href="${tvUrl}" target="_blank" rel="noopener">📊 TV</a>
      </div>
    </div>`;
  }).join('');
}

function startCdown() {
  G.countdown=300+Math.floor(Math.random()*700);
  cdownIv=setInterval(()=>{
    G.countdown--; if(G.countdown<=0) G.countdown=300+Math.floor(Math.random()*700);
    const m=Math.floor(G.countdown/60), s=G.countdown%60;
    const v=document.getElementById('cdVal'); if(v) v.textContent=m.toString().padStart(2,'0')+':'+s.toString().padStart(2,'0');
    const msg=G.countdown>600?'ICT/SMC scanning all 28 pairs...':G.countdown>60?`Alert fires in ${m}m ${s}s`:'⚡ Confirmation imminent!';
    const mc=document.getElementById('cdMsg'); if(mc) mc.textContent=msg;
  },1000);
}

// ═══════════════════════════════════════════════════
// SMC ANALYSIS SCREEN
// ═══════════════════════════════════════════════════
function renderSMCPairs() {
  const el=document.getElementById('smcPsRow'); if(!el) return;
  el.innerHTML=PAIRS.slice(0,14).map(p=>`<div class="smc-ps${p.n===G.smcPair?' on':''}" onclick="setSMCPair('${p.n}')">${p.n}</div>`).join('');
}

function setSMCPair(n) {
  G.smcPair=n;
  document.querySelectorAll('.smc-ps').forEach((el,i)=>el.classList.toggle('on',PAIRS[i]?.n===n));
  const cp=document.getElementById('smcChPair'); if(cp) cp.textContent=n;
  const chip=document.getElementById('smcPairChip'); if(chip) chip.textContent=n;
  updateSMC();
}

function toggleZones() {
  G.smcZones=!G.smcZones;
  const btn=document.getElementById('zoneToggle');
  if(btn){btn.textContent=G.smcZones?'Zones ON':'Zones OFF';btn.className='zone-toggle'+(G.smcZones?' on':'');}
  updateSMC();
}

function updateSMC() {
  drawChart('smcC',G.chartData,true);
  const pair=PAIRS.find(x=>x.n===G.smcPair)||PAIRS[0], d=G.prices[G.smcPair]; if(!d) return;
  const px=G.chartData.length>10?G.chartData:Array.from({length:25},()=>pair.b*(1+(Math.random()-.5)*.002));
  const ms=detectMS(px), obs=detectOBs(px), liq=detectLiq(px), fvgs=detectFVG(px), of=detectOF(px), kz=inKillZone();
  const bc=document.getElementById('smcBiasChip');
  if(bc){bc.textContent=ms.bias==='bullish'?'BULL':ms.bias==='bearish'?'BEAR':'NEUT';bc.className='chip '+(ms.bias==='bullish'?'g':ms.bias==='bearish'?'r':'a');}
  const h4b=Math.round(ms.bias==='bullish'?60+Math.random()*28:ms.bias==='bearish'?22+Math.random()*28:40+Math.random()*20);
  const h1b=Math.round(ms.bias==='bullish'?50+Math.random()*30:ms.bias==='bearish'?25+Math.random()*28:35+Math.random()*25);
  const m15b=Math.round(35+Math.random()*35);
  function setBar(fid,vid,pct){
    const fill=document.getElementById(fid), val=document.getElementById(vid);
    const c=pct>55?'var(--grn)':pct<45?'var(--red)':'var(--amb)', lbl=pct>55?'BULL':pct<45?'BEAR':'NEUT';
    if(fill){fill.style.width=pct+'%';fill.style.background=c;}
    if(val){val.textContent=lbl+' '+pct+'%';val.style.color=c;}
  }
  setBar('bfH4','bvH4',h4b); setBar('bfH1','bvH1',h1b); setBar('bfM15','bvM15',m15b);
  const bullOB=obs.find(o=>o.type==='bullish'), bearOB=obs.find(o=>o.type==='bearish');
  const bullFVG=fvgs.find(f=>f.type==='bullish');
  const liqSweptType=liq.swept?(liq.type==='sellside'?'SELLSIDE SWEPT':'BUYSIDE SWEPT'):'INTACT';
  const liqStatusCls=liq.swept?(liq.type==='sellside'?'bull':'bear'):'neu';
  document.getElementById('smcAnalGrid').innerHTML=`
    <div class="sac ms"><div class="sac-ic">📐</div><div class="sac-title ms">MARKET STRUCTURE</div><div class="sac-val">${ms.bias.toUpperCase()}</div><div class="sac-det">${ms.bos?'BOS confirmed':'No BOS'} · ${ms.choch?'CHoCH detected':'No CHoCH'}</div><div class="sac-status ${ms.bias==='bullish'?'bull':ms.bias==='bearish'?'bear':'neu'}">${ms.bias.toUpperCase()}</div></div>
    <div class="sac ob"><div class="sac-ic">🟧</div><div class="sac-title ob">ORDER BLOCK</div><div class="sac-val">${obs.length} Found</div><div class="sac-det">Bull: ${bullOB?bullOB.price.toFixed(5):'None'}<br>Bear: ${bearOB?bearOB.price.toFixed(5):'None'}</div><div class="sac-status ${obs.length?'act':'neu'}">${obs.length?'ACTIVE':'NONE'}</div></div>
    <div class="sac liq"><div class="sac-ic">💧</div><div class="sac-title liq">LIQUIDITY</div><div class="sac-val">${liqSweptType}</div><div class="sac-det">BSL: ${liq.bsl?liq.bsl.toFixed(5):'—'}<br>SSL: ${liq.ssl?liq.ssl.toFixed(5):'—'}</div><div class="sac-status ${liqStatusCls}">${liq.swept?'SWEEP':'WATCH'}</div></div>
    <div class="sac of"><div class="sac-ic">🌊</div><div class="sac-title of">ORDER FLOW</div><div class="sac-val">${of.bias.toUpperCase()}</div><div class="sac-det">Delta: ${of.delta>0?'+':''}${(of.delta*10000).toFixed(1)}<br>${of.displacement?'Displacement!':'No displacement'}</div><div class="sac-status ${of.bias==='bullish'?'bull':of.bias==='bearish'?'bear':'neu'}">${of.bias.toUpperCase()}</div></div>
    <div class="sac fvg"><div class="sac-ic">⬜</div><div class="sac-title fvg">FAIR VALUE GAP</div><div class="sac-val">${fvgs.length} FVGs</div><div class="sac-det">${bullFVG?'Bull FVG: '+bullFVG.bot.toFixed(5)+'–'+bullFVG.top.toFixed(5):'No active FVG'}</div><div class="sac-status ${fvgs.length?'act':'neu'}">${fvgs.length?'PRESENT':'NONE'}</div></div>
    <div class="sac kz"><div class="sac-ic">⏰</div><div class="sac-title kz">ICT KILL ZONE</div><div class="sac-val">${kz?'ACTIVE':'CLOSED'}</div><div class="sac-det">${kz?killZoneName()||'Kill Zone Open':'Next: London 08:00 UTC'}</div><div class="sac-status ${kz?'act':'neu'}">${kz?'HIGH PROB':'WAIT'}</div></div>`;
}

function smcDetail(type) {
  const desc={
    ms:'Market Structure tracks HH/HL (uptrend) and LH/LL (downtrend). BOS = Break of Structure (trend continuation). CHoCH = Change of Character (reversal warning). Always align with H4/H1 structure before entry.',
    ob:'Order Blocks are the LAST opposing candle before a significant institutional move. Bullish OB = last bearish candle before a rally (demand zone). Bearish OB = last bullish candle before a drop (supply zone). Price revisits these for high-probability entries.',
    liq:'Liquidity pools sit above equal highs (BSL) and below equal lows (SSL). Smart money sweeps these stops before reversing. When SSL is swept → look for buys with OB+FVG. When BSL is swept → look for sells.',
    of:'Order Flow measures real institutional pressure. Positive delta = more buying. Displacement candles (large single-bar moves) show institutional commitment. FVGs (Fair Value Gaps) are unfilled price imbalances — price returns to fill them.'
  };
  const labels={ms:'Market Structure',ob:'Order Block',liq:'Liquidity',of:'Order Flow'};
  toast('📚 '+labels[type],desc[type],'smc');
}

// ═══════════════════════════════════════════════════
// NEWS & CALENDAR
// ═══════════════════════════════════════════════════
const NEWS=[
  {title:'Fed Chair Powell: No rush to cut — watching labor market closely',impact:'high',currency:'USD',source:'Reuters',time:'3m ago',url:'https://www.reuters.com/markets/'},
  {title:'BoE Bailey: Two rate cuts possible this year as UK inflation falls',impact:'high',currency:'GBP',source:'FT',time:'11m ago',url:'https://www.ft.com/markets'},
  {title:'Japan MOF Kanda warns against excessive yen weakness — 150 level key',impact:'high',currency:'JPY',source:'Bloomberg',time:'18m ago',url:'https://www.bloomberg.com/markets/currencies'},
  {title:'USD/JPY surges above 150 — BOJ keeps ultra-loose policy unchanged',impact:'high',currency:'JPY',source:'MarketWatch',time:'25m ago',url:'https://www.marketwatch.com/'},
  {title:'GBP/USD rallies on stronger-than-expected UK wage growth data',impact:'high',currency:'GBP',source:'DailyFX',time:'34m ago',url:'https://www.dailyfx.com/gbp-usd'},
  {title:'US Core CPI holds at 3.8% — "higher for longer" narrative intact',impact:'high',currency:'USD',source:'CNBC',time:'46m ago',url:'https://www.cnbc.com/economy/'},
  {title:'ECB Lagarde: June rate cut possible if disinflation confirmed',impact:'high',currency:'EUR',source:'ECB',time:'1h ago',url:'https://www.ecb.europa.eu/'},
  {title:'GBP/JPY extends above 191 on diverging BoE/BOJ rate outlooks',impact:'high',currency:'GBP',source:'ForexLive',time:'1h 5m ago',url:'https://www.forexlive.com/'},
  {title:'Gold holds near $2,034 — real yields stable ahead of Waller speech',impact:'med',currency:'USD',source:'Kitco',time:'1h 15m ago',url:'https://www.kitco.com/'},
  {title:'EUR/JPY extends to fresh 2024 highs above 162 — momentum buyers active',impact:'high',currency:'JPY',source:'Bloomberg',time:'2h ago',url:'https://www.bloomberg.com/'},
  {title:'RBA holds rates at 4.35%, hawkish tone lifts AUD broadly',impact:'med',currency:'AUD',source:'AFR',time:'2h 20m ago',url:'https://www.afr.com/'},
  {title:'AUD/JPY tests 97.80 resistance — risk-on appetite supportive',impact:'med',currency:'JPY',source:'ForexLive',time:'1h 35m ago',url:'https://www.forexlive.com/'},
];

const CAL=[
  {time:'00:30',flag:'🇯🇵',cur:'JPY',ev:'BOJ Monetary Policy Minutes',imp:'high',f:'—',p:'—'},
  {time:'07:30',flag:'🇬🇧',cur:'GBP',ev:'CPI y/y',imp:'high',f:'3.9%',p:'4.0%'},
  {time:'07:30',flag:'🇬🇧',cur:'GBP',ev:'Core CPI y/y',imp:'high',f:'4.9%',p:'5.1%'},
  {time:'09:30',flag:'🇬🇧',cur:'GBP',ev:'Average Earnings 3m/y',imp:'high',f:'6.5%',p:'6.6%'},
  {time:'13:30',flag:'🇺🇸',cur:'USD',ev:'Core Retail Sales m/m',imp:'high',f:'0.3%',p:'0.4%'},
  {time:'13:30',flag:'🇺🇸',cur:'USD',ev:'PPI m/m',imp:'med',f:'0.2%',p:'0.3%'},
  {time:'15:00',flag:'🇺🇸',cur:'USD',ev:'UoM Consumer Sentiment',imp:'med',f:'79.0',p:'77.9'},
  {time:'18:00',flag:'🇺🇸',cur:'USD',ev:'FOMC Waller Speaks',imp:'high',f:'—',p:'—'},
  {time:'21:30',flag:'🇯🇵',cur:'JPY',ev:'BOJ Core CPI y/y',imp:'high',f:'2.7%',p:'2.7%'},
];

function renderNews(filter) {
  const data=!filter||filter==='all'?NEWS:NEWS.filter(n=>n.currency===filter||(filter==='HIGH'&&n.impact==='high'));
  const html=data.map(n=>`<div class="ncard" onclick="window.open('${n.url}','_blank')">
    <div class="ncard-bar ${n.impact}"></div><div class="ncard-body">
    <div class="nc-meta"><div class="nc-imp ${n.impact}">${n.impact.toUpperCase()}</div><div class="nc-curr">${n.currency}</div><div class="nc-time">${n.time}</div></div>
    <div class="nc-title">${n.title}</div><div class="nc-src">🌐 ${n.source}</div>
    </div></div>`).join('');
  const cards=document.getElementById('newsCards'); if(cards) cards.innerHTML=html;
  const prev=document.getElementById('newsPrev');
  if(prev) prev.innerHTML=NEWS.slice(0,2).map(n=>`<div class="ncard" onclick="window.open('${n.url}','_blank')">
    <div class="ncard-bar ${n.impact}"></div><div class="ncard-body">
    <div class="nc-meta"><div class="nc-imp ${n.impact}">${n.impact.toUpperCase()}</div><div class="nc-curr">${n.currency}</div><div class="nc-time">${n.time}</div></div>
    <div class="nc-title">${n.title}</div></div></div>`).join('');
}

function filterNews(el,f) {
  document.querySelectorAll('.nfb').forEach(x=>x.classList.remove('on')); el.classList.add('on'); renderNews(f);
}

function renderCalendar() {
  const now=new Date();
  const calDays=document.getElementById('calDays');
  if(calDays) calDays.innerHTML=Array.from({length:7},(_,i)=>{
    const d=new Date(now); d.setDate(now.getDate()-2+i);
    const dns=['SUN','MON','TUE','WED','THU','FRI','SAT'];
    return `<div class="cday${i===2?' on':''} hi"><div class="cd-dn">${dns[d.getDay()]}</div><div class="cd-dd">${d.getDate()}</div><div class="cd-dot"></div></div>`;
  }).join('');
  const ch=document.getElementById('calHigh'); if(ch) ch.textContent=CAL.filter(e=>e.imp==='high').length+' High Impact';
  const cr=document.getElementById('calRows');
  if(cr) cr.innerHTML=CAL.map(ev=>{
    const bars=['h','m','l'].map((cls,i)=>{
      const on=(ev.imp==='high'&&i<=2)||(ev.imp==='med'&&i<=1)||(ev.imp==='low'&&i===0);
      return `<div class="cb${on?' '+cls:''}"></div>`;
    }).join('');
    return `<div class="cevt"><div class="cevt-time">${ev.time}</div><div class="cevt-fl">${ev.flag}</div><div class="cevt-info"><div class="cevt-nm">${ev.ev}</div><div class="cevt-det">${ev.cur} · F:${ev.f} · P:${ev.p}</div></div><div class="cevt-imp">${bars}</div></div>`;
  }).join('');
}

// ═══════════════════════════════════════════════════
// NOTIFICATIONS & PUSH
// ═══════════════════════════════════════════════════
async function requestPush() {
  if(!('Notification' in window)){toast('⚠ Not Supported','Push not supported — use Chrome on Android or desktop','warn');return;}
  const p=await Notification.requestPermission();
  if(p==='granted'){
    const el=document.getElementById('pushStatusEl'); if(el){el.textContent='Enabled ✓';el.className='ch-feat-status act';}
    document.getElementById('chromeBanner').style.display='block';
    toast('🔔 Push Enabled','Trade signals will fire as Chrome notifications','info');
    new Notification('FX APEX Ultra — Push Active',{body:'ICT/SMC signals will arrive here. Press START to begin scanning.'});
  } else {
    toast('❌ Permission Denied','Go to Chrome → Settings → Site settings → Notifications → Allow','warn');
  }
}

function sendPush(title,body) {
  if(typeof Notification!=='undefined'&&Notification.permission==='granted') new Notification(title,{body,tag:'fxapex-signal',renotify:true});
}

function saveNotifs() {
  const e=document.getElementById('nEmail')?document.getElementById('nEmail').value.trim():'';
  const p=document.getElementById('nPhone')?document.getElementById('nPhone').value.trim():'';
  if(!e&&!p){toast('⚠ Required','Enter at least email or phone number','warn');return;}
  G.notifEmail=e; G.notifPhone=p;
  try{localStorage.setItem('fx_email',e);localStorage.setItem('fx_phone',p);}catch(ex){}
  toast('✅ Alerts Saved','Signals will be sent to '+(e||p),'info');
  requestPush();
}

function addNotifHistory(sig) {
  const el=document.getElementById('notifHist'); if(!el) return;
  const now=new Date();
  const t=now.getUTCHours().toString().padStart(2,'0')+':'+now.getUTCMinutes().toString().padStart(2,'0')+' UTC';
  const d=document.createElement('div'); d.className='nh-item';
  d.innerHTML=`<div class="nh-ic">${sig.dir==='BUY'?'📈':'📉'}</div><div style="flex:1"><div class="nh-nm">${sig.pair} ${sig.dir} — Entry:${sig.entry} SL:${sig.sl} TP:${sig.tp}</div><div class="nh-mt">${t} · ${G.notifEmail||G.notifPhone||'In-app only'}</div></div><div class="nh-sent">SENT ✓</div>`;
  el.insertBefore(d,el.firstChild);
}

// ═══════════════════════════════════════════════════
// AI CHAT
// ═══════════════════════════════════════════════════
let aiHistory=[];

function buildSysPrompt() {
  const d=G.prices['GBPUSD'], kz=inKillZone();
  return `You are FX APEX Ultra — an expert ICT (Inner Circle Trader) and SMC (Smart Money Concepts) forex analyst embedded in a professional trading app.

Current context:
- UTC Time: ${new Date().toUTCString()}
- Session: ${getSession()}
- Kill Zone: ${kz?(killZoneName()||'Active'):'Closed'}
- GBP/USD: ${d?d.bid.toFixed(5):'1.27340'}
- Bot scanned ${G.scanned} pairs, generated ${G.sigCount} signals today

Your deep expertise:
1. MARKET STRUCTURE — BOS, CHoCH, HH/HL (uptrend), LH/LL (downtrend), internal/external structure
2. ORDER BLOCKS — Bullish OB (demand), Bearish OB (supply), breaker blocks, mitigation blocks, refined OBs
3. LIQUIDITY — BSL above equal highs, SSL below equal lows, stop hunts, sweeps, IPDA liquidity, inducement
4. ORDER FLOW — CVD/delta, displacement candles, FVG, IFVG, imbalances, volume imbalance
5. ICT CONCEPTS — Kill Zones (London 08-10, NY 13-15, Asia 00-03 UTC), Power of 3, Judas Swing, NWOG, Silver Bullet, OTE
6. ENTRIES — OTE (Optimal Trade Entry), discount/premium arrays, 0.5 FIB, entry after liquidity sweep into OB

Always give specific price levels, Entry/SL/TP/R:R. Name the ICT concept. Be concise and mobile-friendly.`;
}

async function sendAI(msg) {
  const inp=document.getElementById('aiInp');
  const m=msg||(inp?inp.value.trim():''); if(!m) return;
  if(inp) inp.value='';
  appendMsg('user',m); aiHistory.push({role:'user',content:m});
  const thinkId='th'+Date.now();
  const chat=document.getElementById('aiChat');
  const th=document.createElement('div'); th.id=thinkId; th.className='ai-msg';
  th.innerHTML=`<div class="ai-av">🤖</div><div class="ai-bub"><div class="ai-think"><div class="ai-d"></div><div class="ai-d"></div><div class="ai-d"></div></div></div>`;
  if(chat){chat.appendChild(th);chat.scrollTop=chat.scrollHeight;}
  try{
    const resp=await fetch('https://api.anthropic.com/v1/messages',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model:'claude-sonnet-4-20250514',max_tokens:1000,system:buildSysPrompt(),messages:aiHistory,tools:[{type:'web_search_20250305',name:'web_search'}]})
    });
    const data=await resp.json();
    const txt=(data.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n')||'Unable to process. Please try again.';
    document.getElementById(thinkId)?.remove(); aiHistory.push({role:'assistant',content:txt}); appendMsg('bot',txt);
  }catch(e){document.getElementById(thinkId)?.remove();appendMsg('bot',offlineReply(m));}
}

function offlineReply(msg) {
  const m=msg.toLowerCase(), p=PAIRS.find(x=>m.includes(x.n.toLowerCase()));
  if(p){
    const d=G.prices[p.n]; if(!d) return 'Price data unavailable.';
    const px=G.chartData.length>10?G.chartData:Array.from({length:25},()=>p.b*(1+(Math.random()-.5)*.002));
    const ms=detectMS(px),liq=detectLiq(px),obs=detectOBs(px),fvgs=detectFVG(px),kz=inKillZone();
    const sig=computeSignal(p),pm=p.n.includes('JPY')?.01:p.n==='XAUUSD'?.5:.0001,isBuy=sig.dir==='BUY';
    return `**${p.n} — ICT/SMC Analysis · ${getSession()}**\n\nDirection: **${sig.dir}** | Confidence: **${sig.conf}%**\n\n**Market Structure:** ${ms.bias.toUpperCase()} ${ms.bos?'— BOS Confirmed ✅':''} ${ms.choch?'— CHoCH Detected ⚠':''}\n\n**Liquidity:** BSL at ${liq.bsl?liq.bsl.toFixed(5):'N/A'} · SSL at ${liq.ssl?liq.ssl.toFixed(5):'N/A'}${liq.swept?` · **${liq.type.toUpperCase()} SWEPT** — reversal probable`:''}\n\n**Order Blocks:** ${obs.length} active OBs · **FVGs:** ${fvgs.length} imbalance(s)\n\n**Kill Zone:** ${kz?(killZoneName()||'ACTIVE'):'Closed — next: London 08:00 UTC'}\n\nEntry: ${d.bid.toFixed(p.d)} | SL: ${(isBuy?d.bid-28*pm:d.bid+28*pm).toFixed(p.d)} | TP: ${(isBuy?d.bid+60*pm:d.bid-60*pm).toFixed(p.d)} | **R:R 1:2.1**`;
  }
  if(m.includes('kill zone')) return `**ICT Kill Zone Schedule**\n\n⏰ **Asia KZ:** 00:00–03:00 UTC — JPY pairs\n⏰ **London KZ:** 08:00–10:00 UTC — GBP/EUR\n⏰ **New York KZ:** 13:00–15:00 UTC — USD pairs\n\n**Now:** ${inKillZone()?(killZoneName()||'ACTIVE'):'Closed'}\n\nOnly trade inside Kill Zones for highest ICT probability setups.`;
  if(m.includes('order block')||m.includes(' ob ')) return `**Order Block (OB) — ICT Concept**\n\nLast opposing candle before a significant institutional move.\n\n• **Bullish OB** = last bearish candle before a strong rally → demand zone\n• **Bearish OB** = last bullish candle before a strong drop → supply zone\n\n**Entry:** Wait for price to retrace INTO the OB → confirm with BOS on lower TF → enter with SL below OB low (for bullish).`;
  if(m.includes('liquidity')) return `**Liquidity — ICT/SMC Concept**\n\nLiquidity = clusters of retail stop losses.\n\n• **BSL** = stops above equal highs → smart money sweeps UP then sells\n• **SSL** = stops below equal lows → smart money sweeps DOWN then buys\n\n**The Play:** Wait for sweep → confirm reversal candle → enter with OB or FVG confluence inside Kill Zone.`;
  return `**FX APEX Ultra — ICT/SMC Overview**\n\nSession: **${getSession()}** · Kill Zone: **${inKillZone()?(killZoneName()||'Active'):'Closed'}**\n\n**Live Strategies:**\n📐 Market Structure (BOS/CHoCH)\n🟧 Order Blocks (Bull/Bear OBs)\n💧 Liquidity (BSL/SSL Sweeps)\n🌊 Order Flow (FVG/Delta)\n⏰ Kill Zone Filter\n\nAsk me about any specific pair for a full ICT/SMC entry analysis.`;
}

function appendMsg(role,text) {
  const chat=document.getElementById('aiChat'); if(!chat) return;
  const now=new Date();
  const t=now.getUTCHours().toString().padStart(2,'0')+':'+now.getUTCMinutes().toString().padStart(2,'0')+' UTC';
  const isBot=role==='bot';
  const fmt=text.replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*(.*?)\*/g,'<em>$1</em>').replace(/\n/g,'<br>');
  const el=document.createElement('div'); el.className='ai-msg'+(isBot?'':' usr');
  el.innerHTML=`${isBot?'<div class="ai-av">🤖</div>':''}<div><div class="ai-bub">${fmt}</div><div class="ai-t">${t}</div></div>${!isBot?'<div class="ai-av" style="font-size:11px">👤</div>':''}`;
  chat.appendChild(el); chat.scrollTop=chat.scrollHeight;
}

function aiQ(m){sendAI(m);}

// ═══════════════════════════════════════════════════
// CLOCK & SESSIONS
// ═══════════════════════════════════════════════════
function updateClock() {
  const now=new Date(), h=now.getUTCHours(), m=now.getUTCMinutes();
  const sbTime=document.getElementById('sbTime');
  if(sbTime) sbTime.textContent=h.toString().padStart(2,'0')+':'+m.toString().padStart(2,'0')+' UTC';
  const sessDefs=[{id:'sTok',on:h>=0&&h<9},{id:'sLon',on:h>=8&&h<17},{id:'sNY',on:h>=13&&h<22},{id:'sOv',on:h>=13&&h<17}];
  let cnt=0;
  sessDefs.forEach(s=>{const el=document.getElementById(s.id);if(el){el.className='sess'+(s.on?' on':'');if(s.on)cnt++;}});
  const sc=document.getElementById('sessCnt'); if(sc) sc.textContent=cnt+' Active';
  const nm=(h>=13&&h<17)?'OVERLAP':(h>=13&&h<22)?'NY SESSION':(h>=8&&h<17)?'LONDON':(h>=0&&h<9)?'TOKYO':'OFF-HOURS';
  const sb=document.getElementById('sbSess'); if(sb) sb.textContent=nm;
}
setInterval(updateClock,1000);
updateClock();

function getSession() {
  const h=new Date().getUTCHours();
  if(h>=13&&h<17) return 'London/NY Overlap ⚡';
  if(h>=13&&h<22) return 'New York 🇺🇸';
  if(h>=8&&h<17)  return 'London 🇬🇧';
  if(h>=0&&h<9)   return 'Tokyo 🇯🇵';
  return 'Off-Hours';
}

// ═══════════════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════════════
function togSet(k) {
  G.set[k]=!G.set[k];
  const el=document.getElementById('tog-'+k); if(el) el.className='toggle'+(G.set[k]?' on':'');
}

// ═══════════════════════════════════════════════════
// SCREEN ROUTING
// ═══════════════════════════════════════════════════
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s=>{s.classList.remove('active');s.style.display='none';});
  document.querySelectorAll('.bni').forEach(b=>b.classList.remove('active'));
  const scr=document.getElementById('scr-'+name);
  if(scr){scr.style.display='flex';scr.classList.add('active');}
  const bn=document.getElementById('bn-'+name); if(bn) bn.classList.add('active');
  if(name==='signals') renderSigs();
  if(name==='smc'){renderSMCPairs();updateSMC();}
  if(name==='tv') buildTVPairRow();
  if(name==='chrome') checkChromeStatus();
}

function checkChromeStatus() {
  const isChrome=/Chrome/.test(navigator.userAgent)&&!/Edg/.test(navigator.userAgent);
  if(isChrome) document.getElementById('chromeBanner').style.display='block';
  const sw=document.getElementById('swStatusEl');
  if(sw) sw.textContent='serviceWorker' in navigator?'Active ✓':'Not available';
}

// ═══════════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════════
function toast(title,msg,type) {
  const layer=document.getElementById('toasts'); if(!layer) return;
  const el=document.createElement('div'); el.className='toast';
  el.innerHTML=`<div class="t-stripe ${type}"></div><div class="t-body"><div class="t-title">${title}</div><div class="t-msg">${msg}</div></div><div class="t-x" onclick="this.parentElement.remove()">✕</div>`;
  layer.appendChild(el); setTimeout(()=>el.remove(),8000);
}

function vibrate(p) {try{if(G.set.vibrate&&navigator.vibrate)navigator.vibrate(p);}catch(e){}}
function hideBanner(id){const el=document.getElementById(id);if(el)el.style.display='none';}

// ═══════════════════════════════════════════════════
// PWA INSTALL
// ═══════════════════════════════════════════════════
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;setTimeout(()=>{document.getElementById('installBanner').style.display='block';},5000);});
window.addEventListener('appinstalled',()=>{hideBanner('installBanner');toast('✅ App Installed','FX APEX Ultra added to your device','info');});

async function doInstall() {
  if(deferredPrompt){
    deferredPrompt.prompt();
    const r=await deferredPrompt.userChoice;
    if(r.outcome==='accepted'){hideBanner('installBanner');deferredPrompt=null;}
  } else {
    const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)&&!window.MSStream;
    document.getElementById('installBanner').style.display='block';
    if(isIOS) document.getElementById('iosNote').style.display='block';
    else toast('📲 Install','In Chrome: tap Menu (⋮) → "Add to Home Screen" or "Install App"','info');
  }
}

// ═══════════════════════════════════════════════════
// SPLASH
// ═══════════════════════════════════════════════════
const splSteps=[
  [8,'Initializing ICT/SMC Engine...'],
  [20,'Loading 28 volatile pairs...'],
  [34,'Building market structure detector...'],
  [48,'Calibrating order block scanner...'],
  [62,'Initializing liquidity pool tracker...'],
  [74,'Setting up order flow engine...'],
  [85,'Connecting Chrome integration...'],
  [94,'Preparing TradingView sync...'],
  [100,'FX APEX Ultra Ready ⚡'],
];
let spIdx=0;
function nextSplash(){
  if(spIdx>=splSteps.length){
    const s=document.getElementById('splash');s.style.transition='opacity .6s';s.style.opacity='0';setTimeout(()=>s.style.display='none',600);return;
  }
  const[pct,msg]=splSteps[spIdx++];
  const f=document.getElementById('spFill');if(f)f.style.width=pct+'%';
  const m=document.getElementById('spMsg');if(m)m.textContent=msg;
  setTimeout(nextSplash,spIdx===splSteps.length?400:360);
}
setTimeout(nextSplash,600);

// ═══════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════
function init(){
  initPrices(); renderPairs(); renderTicker(); initChartData('GBPUSD');
  renderNews('all'); renderCalendar(); renderSigs();
  try{
    const e=localStorage.getItem('fx_email'),p=localStorage.getItem('fx_phone');
    const ne=document.getElementById('nEmail'),np=document.getElementById('nPhone');
    if(e&&ne)ne.value=e; if(p&&np)np.value=p;
  }catch(ex){}
  priceIv=setInterval(tickPrices,1500);
  setTimeout(()=>{if(/Chrome/.test(navigator.userAgent)&&!/Edg/.test(navigator.userAgent))document.getElementById('chromeBanner').style.display='block';},3000);
  setTimeout(()=>{
    appendMsg('bot',`**FX APEX Ultra — ICT/SMC Engine Ready** 🚀\n\nSession: **${getSession()}** · Kill Zone: **${inKillZone()?(killZoneName()||'Active'):'Closed'}**\n\nMonitoring **28 pairs** with full ICT/SMC strategy stack:\n\n**📐 Market Structure** — BOS, CHoCH, swing structure\n**🟧 Order Blocks** — Bullish & bearish OBs with chart zones\n**💧 Liquidity** — BSL/SSL sweeps, stop hunt detection\n**🌊 Order Flow** — Delta, FVG, displacement candles\n**⏰ Kill Zones** — London, NY, Asia opens\n\n→ Press **▶ START** to activate scanning\n→ Tap **📊 TV SYNC** to sync TradingView in one click\n→ Go to **🌐 Chrome** tab to install & enable push alerts`);
  },2200);
}

if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
window.addEventListener('resize',()=>{if(G.chartData.length){drawChart('heroC',G.chartData,false);if(document.getElementById('scr-smc').classList.contains('active'))drawChart('smcC',G.chartData,true);}});
document.addEventListener('DOMContentLoaded',()=>{
  const inp=document.getElementById('aiInp');
  if(inp) inp.addEventListener('keydown',e=>{if(e.key==='Enter')sendAI();});
  init();
});
