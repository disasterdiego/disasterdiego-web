// Clasificación de premios · Doritos × F1 «Crunch & Launch».
// Bloque interactivo: pasa el ratón (o toca) un premio y sale girando 360°; si no se toca nada, avanza solo.
// Uso: premios(elemento, 'assets/doritos/09_premios/'). Carga su propia hoja de estilos de esa carpeta.
export function premios(root, base = 'assets/doritos/09_premios/') {
if (!document.querySelector(`link[data-premios-css]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'premios.css'; l.dataset.premiosCss = ''; document.head.append(l); }
const P=[
['entrada_mad','Entrada','GP de Madrid',[['Ticket 2026',300],['Madrid',655],['Código de acceso',560]]],
['entrada_bcn','Entrada','GP de Barcelona',[['Ticket 2026',330],['Barcelona',640],['Código de acceso',560]]],
['tarjetas','Tarjetas','500 · 1.000 · 5.000 €',[['500 €',250],['1.000 €',400],['5.000 €',730]]],
['sudadera','Sudadera','Formula 1',[['Capucha',120],['Logo F1, frontal',330],['Bolsillo',720]]],
['polo','Polo','Formula 1',[['Cuello polo',130,660],['Botonadura',230],['Abertura lateral',880]]],
['camiseta','Camiseta','Formula 1',[['Cuello',105],['Logo F1, pecho',260],['Bajo',900]]],
['gorra','Gorra','Formula 1',[['Botón',291,681],['Formula 1, frontal',523,500],['Visera',718,600]]],
['lanyard1','Lanyard','Paddock',[['Cinta lisa',120],['Cierre',700],['Mosquetón',930]]],
['lanyard2','Lanyard','Formula 1',[['Cinta con logo F1',120],['Cierre',690],['Mosquetón',930]]]];
const q=(s,e=root)=>e.querySelector(s),wave=k=>{let o='',s=k*37+11;for(let i=0;i<30;i++){s=(s*9301+49297)%233280;const u=i/29,h=(.18+.82*Math.sin(Math.PI*u)**.8*(s/233280));o+=`<i style="--h:${h.toFixed(2)};--d:${(-(s%97)/97).toFixed(2)}s"></i>`}return o};
let tk='';for(let i=0;i<=60;i++)tk+=`M${120+i*1010/60} 1262v${i%10?7:16}`;
const rl=s=>{let d='',t='';for(let i=0;i<=36;i++){const y=243+864*i/36,x=18+14*(1-((y-675)/432)**2),X=s?1200-x:x;d+=(i?'L':'M')+X+' '+y;t+=`M${s?X-10:X+10} ${y}h${(s?-1:1)*(i%6?6:15)}`}return `<path d="${d}" opacity=".42"/><path d="${t}" opacity=".5"/>`};
root.classList.add('clas');
root.innerHTML=`<div class="c-map"></div><div class="c-pul"></div>
<div class="c-st"><div class="c-mesh"></div><div class="c-v">${P.map(p=>`<video muted loop playsinline preload="none" poster="" data-s="${base+p[0]}.mp4" aria-hidden="true"></video>`).join('')}</div><div class="c-scan"></div>
<svg viewBox="0 0 1200 1350" aria-hidden="true"><g fill="none" stroke="#FF7A3A" stroke-width="1.8">${rl(0)}<path d="${tk}" opacity=".45"/><path d="M120 1262H1130M120 1250v24M1130 1250v24" opacity=".8"/></g><g class="c-call"></g><path class="c-m" d="M0 1240l10 -17h-20z" fill="#FF6A13"/><text class="c-g" y="1212" font-size="21" text-anchor="middle">0°</text></svg>
<p class="c-tit" aria-live="polite"></p></div>
<div class="c-l"><p class="c-h"><span>Clasificación</span><span>9 premios</span></p>${P.map((p,i)=>`<button type="button" class="c-r" aria-pressed="false"><b>P${i+1}</b><span class="c-t"><img src="${base+p[0]}.webp" alt=""><svg viewBox="0 0 60 50"><path d="M50 2L27 25L50 48M27 2L4 25L27 48" fill="none" stroke="#140600" stroke-width="8"/></svg></span><span class="c-n">${p[1]}<small>${p[2]}</small></span><span class="c-w" aria-hidden="true">${wave(i+1)}</span></button>`).join('')}</div>`;
const V=[...root.querySelectorAll('video')],R=[...root.querySelectorAll('.c-r')],red=matchMedia('(prefers-reduced-motion:reduce)').matches;
let n=-1,vis=false,tm,hold=0;
const load=v=>{if(v.dataset.s){v.src=v.dataset.s;v.preload='auto';delete v.dataset.s}};
const call=c=>c.map(([t,y,x=640],i)=>{const Y=90+y*1.2,w=t.length*17.4+18,[ex,ey,hx,tx]=[[870,Math.max(96,Y-110),870+w,878],[84+Math.max(w,200),Math.max(150,Y-150),84,84],[925,Math.min(1180,Y+110),925+w,933]][i];return `<circle cx="${x}" cy="${Y}" r="5" fill="#FF6A13"/><path pathLength="1" d="M${x} ${Y}L${ex} ${ey}H${hx}" fill="none" stroke="#FF7A3A" stroke-width="1.8"/><text x="${tx}" y="${ey-14}" font-size="20">${t.toUpperCase()}</text>`}).join('');
const re=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
function set(k){if(k===n)return;const o=n;n=k;R.forEach((r,i)=>r.setAttribute('aria-pressed',i===k));V.forEach((v,i)=>{v.className=i===k?'on':i===o?'off':'';if(i!==k)setTimeout(()=>{if(n!==i)v.pause()},420)});const v=V[k];load(v);try{v.currentTime=0}catch(e){}if(vis&&!red)v.play().catch(()=>{});
 q('.c-call').innerHTML=call(P[k][3]);q('.c-tit').innerHTML=`<b>P${k+1}</b> ${P[k][1]} <small>${P[k][2]}</small>`;re(q('.c-call'),'go');re(q('.c-scan'),'go');re(q('.c-pul'),'go')}
const auto=()=>{clearTimeout(tm);if(!red)tm=setTimeout(()=>{if(vis&&!hold)set((n+1)%9);auto()},V[n]?.duration?V[n].duration*1000:8000)};
R.forEach((r,i)=>{r.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hold=1;set(i)}});r.addEventListener('focus',()=>{if(r.matches(':focus-visible')){hold=1;set(i)}});r.addEventListener('click',()=>{set(i);auto()})});
q('.c-l').addEventListener('pointerleave',()=>{hold=0;auto()});q('.c-l').addEventListener('focusout',()=>{hold=0;auto()});
(function tick(){if(vis){const v=V[n],t=v&&v.duration?v.currentTime/v.duration:0,x=120+1010*t;q('.c-m').setAttribute('transform',`translate(${x} 0)`);const g=q('.c-g');g.setAttribute('x',Math.min(1100,Math.max(150,x)));g.textContent=Math.round(t*360)+'°';const d=Math.min(t,1-t)*360;q('.c-call').style.opacity=Math.max(0,Math.min(1,(78-d)/22))}requestAnimationFrame(tick)})();
new IntersectionObserver(([e])=>{vis=e.isIntersecting;if(vis){if(n<0)set(3);else if(!red)V[n].play().catch(()=>{});V.forEach((v,i)=>setTimeout(()=>load(v),600+i*350));auto()}else{clearTimeout(tm);V.forEach(v=>v.pause())}},{threshold:.15}).observe(root);
root._set=set}
