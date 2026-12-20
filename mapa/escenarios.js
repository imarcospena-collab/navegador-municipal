/* Muro de escenarios: interfaz. La lógica está en escenario-motor.js. */
{
const E=Escenario,$=id=>document.getElementById(id),root=document.documentElement;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* colores oficiales, los mismos de la pared; blanco del PRD con trama para que se distinga */
const COL={PRM:'#014a9d',PLD:'#7c1b7d',FP:'#009f45',PRSC:'#e0000d',PRD:'#ffffff',OTROS:'#5d6b72',PP:'#0b3a7e',PLR:'#019745','FP+PLD':'#009f45'},STR={'FP+PLD':['#009f45','#7c1b7d'],PRD:['#ffffff','#8fa6bd'],PP:['#0b3a7e','#219731'],PLR:['#019745','#fdec01']};
const col=p=>COL[p]||COL.OTROS,css=p=>STR[p]?`repeating-linear-gradient(135deg,${STR[p][0]} 0 5px,${STR[p][1]} 5px 9px)`:col(p),pid=p=>'s'+p.replace(/\W/g,''),fill=p=>STR[p]?`url(#${pid(p)})`:col(p);
const OP=[.2,.4,.7,1],RN=['En disputa','Se inclina','Probable','Seguro'],nm=p=>p==='OTROS'?'Otro':p;
const LV={sen:{n:'Senado',one:'senaduría',many:'senadurías',maj:17},alc:{n:'Alcaldías',one:'alcaldía',many:'alcaldías'},pres:{n:'Presidencial'}};
const SHORT={'Hermanas Mirabal':'H. Mirabal','María Trinidad Sánchez':'M. T. Sánchez','Monseñor Nouel':'Mons. Nouel','San José de Ocoa':'Ocoa','San Pedro de Macorís':'San Pedro','Santiago Rodríguez':'Stgo. Rodríguez','Sánchez Ramírez':'S. Ramírez'};
const PUB='https://imarcospena-collab.github.io/navegador-municipal/mapa/escenarios.html',DN='Distrito Nacional';
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const f1=x=>(x*100).toFixed(1),pts=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(1);
let M,MUN,PRV,REG={},lv='sen',ST={},sel=null,brush='PRM',conf=3,stepP=1,whole=false,past=[],next=[],K=1;
const st=()=>ST[lv],geo=()=>lv==='alc'?MUN:PRV,name=id=>id.split('|')[0];
const snap=()=>JSON.stringify({lv,s:ST[lv]});
function act(fn){const a=snap();fn();if(snap()!==a){past.push(a);if(past.length>200)past.shift();next=[]}all()}
function go(from,to){if(!from.length)return;to.push(snap());const z=JSON.parse(from.pop());lv=z.lv;ST[lv]=z.s;if(sel&&!ids().includes(sel))sel=null;draw();all()}
const ids=()=>lv==='alc'?MUN.map(f=>f.properties.id):lv==='pres'?M.presIds(st()):PRV.map(f=>f.properties.id);
const save=()=>ls('rd-esc-now',JSON.stringify({lv,c:Object.fromEntries(Object.keys(ST).map(l=>[l,M.pack(l,ST[l])]))}));
const lib=()=>{try{const a=JSON.parse(ls('rd-esc-lib')||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.c==='string'):[]}catch(e){return []}};

/* ---------- estado de una demarcación ---------- */
function look(id){ /* {p, r, op, und} para pintar */
  if(lv==='pres'){const u=M.presUnit(id,st());if(!u)return {und:1};const l=E.lead(u.sh),r=E.rate(l.mar);return {p:l.p,r,op:OP[r],l,u}}
  const x=M.race(lv,id,st());return x.r?{p:x.p,r:x.r,op:OP[x.r],x}:{und:1,x}}
function paint(id){ /* tocar el mapa */
  $('tip').hidden=true;
  if(!brush){sel=id;all();return}
  act(()=>{sel=id;const s=st();
    if(lv==='pres'){if(brush==='UND')return;const o=s.o[id]=s.o[id]||{},v=Math.max(-60,Math.min(60,(o[brush]||0)+stepP));o[brush]=v;return}
    const set=lv==='alc'&&whole?ids().filter(i=>i.split('|')[1]===id.split('|')[1]):[id],want=brush==='UND'?[null,0]:[brush,conf];
    const same=set.every(i=>{const x=M.race(lv,i,s);return x.hand&&x.r===want[1]&&(x.r===0||x.p===E.eff(want[0],s.uni))});
    for(const i of set){if(same)delete s.o[i];else s.o[i]=want.slice()}})}

/* ---------- mapa ---------- */
const fig=$('fig'),svg=d3.select('#fig svg'),proj=d3.geoMercator(),path=d3.geoPath(proj);
svg.append('defs').html(Object.entries(STR).map(([k,[a,b]])=>`<pattern id="${pid(k)}" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(45)"><rect width="10" height="10" fill="${a}"/><rect width="4" height="10" fill="${b}"/></pattern>`).join(''));
const g=svg.append('g'),gU=g.append('g'),gO=g.append('g'),gP=g.append('g'),gS=g.append('g'),gL=svg.append('g'),gC=svg.append('g');let T=d3.zoomIdentity;
const zoom=d3.zoom().scaleExtent([1,30]).on('zoom',e=>{T=e.transform;K=T.k;g.attr('transform',T);labels()});svg.call(zoom).on('dblclick.zoom',null);
function callouts(){if(lv==='alc')return [];const [x,y]=proj([-69.9,18.46]),W=fig.clientWidth,s=W<820?.8:1,c=[{id:DN,t:'DN',x:x+30*s,y:y+46*s,fx:x,fy:y}];if(lv==='pres'&&M.presIds(st()).includes(E.EXT))c.push({id:E.EXT,t:'Exterior',x:x+30*s,y:y+104*s});return c.map(o=>({...o,w:112*s,h:50*s}))}
function draw(){if(!M)return;const W=fig.clientWidth,H=fig.clientHeight;if(!W||!H)return;
  proj.fitExtent([[16,62],[W-16,H-(W<820?130:84)]],{type:'FeatureCollection',features:PRV});const F=geo();
  gU.selectAll('path').data(F,d=>d.properties.id).join(e=>e.append('path').attr('class','u').attr('tabindex',0).attr('role','button').on('click',(e,d)=>paint(d.properties.id)).on('keydown',(e,d)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();paint(d.properties.id)}}).on('mousemove',(e,d)=>tip(e,d.properties.id)).on('mouseleave',()=>$('tip').hidden=true)).attr('d',path);
  gO.selectAll('path').data(F,d=>d.properties.id).join('path').attr('class','ov').attr('d',path);
  gP.selectAll('path').data(lv==='alc'?PRV:[]).join('path').attr('class','pv').attr('d',path);recolor()}
function recolor(){const c={};for(const f of geo())c[f.properties.id]=look(f.properties.id);
  gU.selectAll('path').attr('fill',d=>c[d.properties.id].und?'var(--und)':'#fff').attr('aria-label',d=>name(d.properties.id)+': '+say(c[d.properties.id]));
  gO.selectAll('path').attr('fill',d=>{const z=c[d.properties.id];return z.und?'var(--und)':STR[z.p]?fill(z.p):d3.interpolateRgb('#fff',col(z.p))(z.op)}).attr('fill-opacity',d=>{const z=c[d.properties.id];return z.und||!STR[z.p]?1:z.op}); /* color ya mezclado: La Victoria va encima de SDN y no debe transparentarse */
  const s=geo().find(f=>f.properties.id===sel);gS.selectAll('path').data(s?[s]:[]).join('path').attr('class','sel').attr('d',path);labels(c)}
const say=z=>z.und?'en disputa':lv==='pres'?z.l.arr.slice(0,3).map(a=>nm(a[0])+' '+f1(a[1])+'%').join(' · '):`${nm(z.p)}, ${RN[z.r].toLowerCase()}`;
const big=f=>{if(f.geometry.type!=='MultiPolygon')return f;let b=null,m=0;for(const c of f.geometry.coordinates){const q={type:'Polygon',coordinates:c},a=path.area(q);if(a>m){m=a;b=q}}return b};
function labels(c){const on=lv!=='alc'&&fig.clientWidth>700;const F=on?PRV.filter(f=>f.properties.id!==DN||K>3):[];
  const dk=z=>!z.und&&z.r===3&&z.p!=='PRD',L=gL.selectAll('text').data(F,d=>d.properties.id).join('text').attr('class','lb');
  L.each(function(d){const id=d.properties.id,z=(c&&c[id])||look(id),p=T.apply(path.centroid(big(d))),w=dk(z),t=d3.select(this).attr('x',p[0]).attr('y',p[1]).attr('fill',w?'#fff':'#13242e').attr('stroke',w?col(z.p):'#ffffffb0');
    const n=SHORT[id]||id;t.html(lv==='pres'&&z.l?`<tspan x="${p[0]}" dy="-.1em">${esc(n)}</tspan><tspan x="${p[0]}" dy="1.05em">${f1(z.l.arr[0][1])}</tspan>`:`<tspan x="${p[0]}" dy=".35em">${esc(n)}</tspan>`)});
  gC.selectAll('g').data(callouts(),d=>d.id).join(e=>{const q=e.append('g').attr('class','co').attr('tabindex',0).attr('role','button').on('click',(e,d)=>paint(d.id)).on('keydown',(e,d)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();paint(d.id)}}).on('mousemove',(e,d)=>tip(e,d.id)).on('mouseleave',()=>$('tip').hidden=true);q.append('line');q.append('rect').attr('class','a').attr('rx',8);q.append('rect').attr('class','b').attr('rx',8);q.append('text').attr('class','lb');return q}).each(function(d){const z=look(d.id),q=d3.select(this),w=dk(z),fp=d.fx!=null?T.apply([d.fx,d.fy]):null;q.attr('aria-label',d.id+': '+say(z));
    q.select('line').attr('x1',d.x+14).attr('y1',d.y).attr('x2',fp?fp[0]:d.x+14).attr('y2',fp?fp[1]:d.y).attr('visibility',fp&&K===1?null:'hidden');
    q.selectAll('rect').attr('x',d.x).attr('y',d.y).attr('width',d.w).attr('height',d.h);q.select('.a').attr('fill',z.und?'var(--und)':'#fff');q.select('.b').attr('fill',z.und?'none':fill(z.p)).attr('fill-opacity',z.op||0).style('stroke',sel===d.id?'var(--pick)':null).style('stroke-width',sel===d.id?4:1).style('stroke-opacity',sel===d.id?1:null);
    q.select('text').attr('x',d.x+d.w/2).attr('y',d.y+d.h/2+5).attr('fill',w?'#fff':'#13242e').attr('stroke',w?col(z.p):'#ffffffb0').text(d.t+(lv==='pres'&&z.l?' '+f1(z.l.arr[0][1]):''))})}
function tip(e,id){const t=$('tip'),b=fig.getBoundingClientRect();t.innerHTML=`<b>${esc(name(id))}</b><br>${esc(say(look(id)))}`;t.hidden=false;t.style.left=Math.min(e.clientX-b.left+14,b.width-t.offsetWidth-8)+'px';t.style.top=Math.max(8,e.clientY-b.top-t.offsetHeight-10)+'px'}
function fly(box){if(!box){svg.call(zoom.transform,d3.zoomIdentity);return}const a=proj([box[0],box[3]]),b=proj([box[2],box[1]]),W=fig.clientWidth,H=fig.clientHeight,k=Math.min(30,.8*Math.min(W/(b[0]-a[0]),(H-140)/(b[1]-a[1])));svg.call(zoom.transform,d3.zoomIdentity.translate(W/2-k*(a[0]+b[0])/2,H/2-20-k*(a[1]+b[1])/2).scale(k))}
$('zoom').innerHTML='<button data-z="">Todo el país</button><button data-z="-70.2,18.36,-69.6,18.72">Gran Santo Domingo</button><button data-z="-71.0,19.2,-70.4,19.7">Santiago</button>';
$('zoom').onclick=e=>{const b=e.target.closest('button');if(b)fly(b.dataset.z?b.dataset.z.split(',').map(Number):null)};

/* ---------- marcador ---------- */
const badge=(p,sub)=>`<i style="background:${css(p)};${p==='PRD'?'color:#13242e':STR[p]?'text-shadow:0 1px 3px #000a':''}">${esc(sub||nm(p))}</i>`;
function totals(){const s=st(),L=LV[lv];let h='';
  if(lv==='pres'){const n=M.nat(s),a=n.arr.filter(x=>x[0]!=='OTROS'),[A,B]=a,o=n.arr.filter(x=>x!==A&&x!==B),cd=p=>s.c[p]||p;
    const sg=(p,v)=>`<span style="flex:${v} 0 0"><i style="background:${css(p)}"></i></span>`;
    h=`<div class="big">${badge(A[0],cd(A[0]))}<b>${f1(A[1])}</b></div><div class="bar"><div class="trk">${sg(A[0],A[1])}${o.map(x=>sg(x[0],x[1])).join('')}${B?sg(B[0],B[1]):''}</div><div class="mid"><span>50% + 1 voto</span></div></div><div class="big">${B?`<b>${f1(B[1])}</b>${badge(B[0],cd(B[0]))}`:''}</div>
    <div class="chips"><span class="chip"><b>${A[1]>.5?'Pasa del 50%: no habría segunda vuelta':`Segunda vuelta: ${esc(cd(A[0]))} y ${esc(B?cd(B[0]):'')}`}</b></span>${o.map(x=>`<span class="chip"><span class="sw" style="background:${css(x[0])}"></span>${esc(x[0]==='OTROS'?'Otros':cd(x[0]))} ${f1(x[1])}%</span>`).join('')}${legend()}</div>`}
  else{const c=M.count(lv,s),[A,B]=[c.order[0],c.order[1]],mid=c.order.slice(2),cells=[];
    const put=(p,rs)=>rs.forEach(r=>{for(let i=0;i<c.n[p][r];i++)cells.push([p,r])});if(A)put(A,[3,2,1]);mid.forEach(p=>put(p,[3,2,1]));for(let i=0;i<c.und;i++)cells.push(null);if(B)put(B,[1,2,3]);
    let seg;if(lv==='sen')seg=cells.map(x=>[x,1]);else{seg=[];for(const x of cells){const l=seg[seg.length-1];if(l&&String(l[0])===String(x))l[1]++;else seg.push([x,1])}}
    const side=p=>p?`<b>${c.n[p][0]}</b>`:'<b>0</b>',solid=p=>p?`<small>${c.n[p][3]} segura${c.n[p][3]===1?'':'s'}</small>`:'';
    h=`<div class="big">${A?`<div>${badge(A)}${solid(A)}</div>`:''}${side(A)}</div><div class="bar"><div class="trk">${seg.map(([x,n])=>x?`<span style="flex:${n} 0 0" title="${esc(nm(x[0]))}, ${RN[x[1]].toLowerCase()}"><i style="background:${css(x[0])};opacity:${OP[x[1]]}"></i></span>`:`<span style="flex:${n} 0 0;background:var(--und)" title="En disputa"></span>`).join('')}</div>${L.maj?`<div class="mid"><span>${L.maj} para la mayoría</span></div>`:''}</div><div class="big">${side(B)}${B?`<div>${badge(B)}${solid(B)}</div>`:''}</div>
    <div class="chips"><span class="chip"><span class="sw" style="background:var(--und)"></span>En disputa ${c.und}</span>${mid.map(p=>`<span class="chip"><span class="sw" style="background:${css(p)}"></span>${esc(nm(p))} ${c.n[p][0]}</span>`).join('')}${legend()}</div>`}
  $('tot').innerHTML=h}
const legend=()=>`<span class="chip note" style="margin-left:auto">${(lv==='pres'?[['Menos de 5 pts',0],['5–10',1],['10–20',2],['20 o más',3]]:[['Se inclina',1],['Probable',2],['Seguro',3]]).map(([t,r])=>`<span class="sw" style="background:color-mix(in srgb,${COL.PRM} ${OP[r]*100}%,#fff)"></span>${t}`).join(' ')}</span>`;

/* ---------- pincel ---------- */
function brushes(){const s=st(),P=E.BRUSH[lv].filter(p=>!(s.uni&&p==='PLD')).map(p=>E.eff(p,s.uni));if(brush&&brush!=='UND')brush=E.eff(brush,s.uni);if(brush&&!P.includes(brush)&&!(brush==='UND'&&lv!=='pres'))brush=P[0];
  const b=(v,t,c)=>`<button type="button" data-b="${v}" aria-pressed="${(brush||'')===v}">${c?`<span class="sw" style="background:${c}"></span>`:''}${esc(t)}</button>`;
  $('brush').innerHTML=`<div role="group" aria-label="Partido">${b('','Solo ver')}${P.map(p=>b(p,nm(p)==='Otro'&&lv==='pres'?'Otros':nm(p),css(p))).join('')}${lv!=='pres'?b('UND','En disputa','var(--und)'):''}</div>`+
   (lv==='pres'?`<div role="group" aria-label="Puntos por toque" ${brush?'':'hidden'}>${[1,2,5,-1].map(n=>`<button type="button" data-s="${n}" aria-pressed="${stepP===n}">${n>0?'+':'−'}${Math.abs(n)} pt${Math.abs(n)>1?'s':''}</button>`).join('')}</div>`
   :`<div role="group" aria-label="Seguridad" ${brush&&brush!=='UND'?'':'hidden'}>${[3,2,1].map(r=>`<button type="button" data-r="${r}" aria-pressed="${conf===r}">${RN[r]}</button>`).join('')}</div>`)+
   (lv==='alc'?`<div ${brush?'':'hidden'}><label><input type="checkbox" id="whole" ${whole?'checked':''}>Provincia entera</label></div>`:'')}
const how=()=>lv==='pres'?'Elige un partido debajo del mapa y toca una provincia para sumarle puntos.':`Elige un partido debajo del mapa y toca ${lv==='sen'?'una provincia':'un municipio'}. Si lo repites, vuelve al punto de partida.`;
$('brush').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.b!=null)brush=d.b||null;if(d.r)conf=+d.r;if(d.s)stepP=+d.s;brushes()};
$('brush').onchange=e=>{if(e.target.id==='whole')whole=e.target.checked};

/* ---------- panel ---------- */
function unitBox(){if(!sel)return '';const s=st(),id=sel,z=look(id);let h=`<div class="unit"><h2>${esc(name(id))}</h2><p>${lv==='alc'?esc(id.split('|')[1])+' · ':''}${esc(say(z))}</p>`;
  if(lv==='pres'){h+=E.BRUSH.pres.filter(p=>!(s.uni&&p==='PLD')).map(p=>E.eff(p,s.uni)).map(p=>`<div class="row"><span class="sw" style="background:${css(p)}"></span><b>${esc(p==='OTROS'?'Otros':p)}</b><span class="step"><button type="button" data-st="${p}" data-v="-1" aria-label="Quitar un punto a ${p}">−</button><b>${f1(z.u.sh[p]||0)}%</b><button type="button" data-st="${p}" data-v="1" aria-label="Sumar un punto a ${p}">+</button></span></div>`).join('')+`<p class="note">Pesa ${f1(z.u.w/M.nat(s).w)}% de los votos del país.</p>`}
  else{const P=E.BRUSH[lv].filter(p=>!(s.uni&&p==='PLD')).map(p=>E.eff(p,s.uni)),x=z.x;h+=`<div class="g">${P.map(p=>`<button type="button" data-up="${p}" aria-pressed="${x.p===p}">${esc(nm(p))}</button>`).join('')}</div><div class="g">${[3,2,1].map(r=>`<button type="button" data-ur="${r}" aria-pressed="${x.r===r}" ${x.p?'':'disabled'}>${RN[r]}</button>`).join('')}</div><button type="button" data-ur="0" aria-pressed="${!x.r}" style="width:100%">En disputa</button>`}
  const yrs=['2024','2020','2016'].map(y=>{if(lv==='pres'){const r=M.presUnit(id,{...E.fresh('pres'),b:y.slice(2)},null);return r?[y,E.lead(r.sh)]:null}const l=M.past(lv,y,id,false);return l?[y,l]:null}).filter(Boolean);
  h+=yrs.length?`<h3 style="margin-top:12px">Resultados anteriores</h3>`+yrs.map(([y,l])=>`<div class="row"><span class="sw" style="background:${css(l.p)}"></span><span><b>${y}</b> ${esc(nm(l.p))} ${f1(l.s)}%</span><span class="num note">ventaja ${f1(l.mar)}</span></div>`).join(''):'<p class="note">Municipio nuevo: no ha elegido alcalde. Empieza en disputa.</p>';
  if(s.o[id])h+=`<p><button type="button" data-clr>Quitar mi cambio</button></p>`;return h+'</div>'}
function paths(){const s=st();let h='';
  if(lv==='pres'){const n=M.nat(s);h='<h3>Camino al 50%</h3>'+n.arr.filter(x=>x[0]!=='OTROS').slice(0,2).map(([p])=>{const x=M.need(s,p);return `<p><b>${esc(s.c[p]||p)}</b> ${x>0?(x>=59?'no llega ni con 60 puntos más.':`necesita ${x.toFixed(1)} puntos más, iguales en todo el país, para llegar al 50%.`):`puede perder ${(-x).toFixed(1)} puntos en todo el país antes de bajar del 50%.`}</p>`}).join('');return h}
  if(lv==='sen'){const c=M.count(lv,s),top=c.order.slice(0,2);h='<h3>Camino a los 17</h3>';if(!top.length)return h+'<p class="note">Asigna provincias para ver el camino de cada partido.</p>';
    return h+top.map(p=>{const n=c.n[p][0],f=17-n;return `<p><b>${esc(nm(p))}</b> ${f<=0?`tiene ${n}${n>17?`: puede perder ${n-17} y conservar la mayoría`:': la mayoría justa'}.`:f<=c.und?`necesita ${f} de las ${c.und} en disputa.`:`no llega solo con las ${c.und} en disputa; tendría que ganarle ${f-c.und} a otro partido.`}</p>`}).join('')}return ''}
function list(){const s=st(),btn=(id,r)=>`<li><button type="button" data-id="${esc(id)}">${esc(name(id))}</button><span class="num" style="font-size:15px">${r}</span></li>`;
  if(lv==='pres'){const o=Object.entries(s.o).filter(([,d])=>Object.values(d).some(Boolean));return o.length?`<h3>Provincias que moviste (${o.length})</h3><ul>${o.map(([id,d])=>btn(id,Object.entries(d).filter(x=>x[1]).map(([p,v])=>esc(nm(p))+' '+pts(v)).join(' · '))).join('')}</ul>`:''}
  const c=M.count(lv,s),w=M.was(lv,s.uni),tr=Object.values(REG).reduce((a,b)=>a+b,0),e={};if(lv==='alc')for(const id of ids()){const x=M.race(lv,id,s);if(x.r)e[x.p]=(e[x.p]||0)+(REG[id]||0)}
  const ks=[...new Set([...c.order,...Object.keys(w)])].sort((a,b)=>((c.n[b]||[0])[0]-(c.n[a]||[0])[0])||((w[b]||0)-(w[a]||0)));
  let h=`<h3>Suma frente a 2024</h3>`+ks.map(p=>{const n=(c.n[p]||[0])[0],d=n-(w[p]||0);return `<div class="row ${lv==='alc'?'t':''}"><span class="sw" style="background:${css(p)}"></span><b>${esc(nm(p))}</b><b class="num">${n}${lv==='sen'?` <span class="${d>0?'up':d<0?'dn':'note'}">${d>0?'+'+d:d<0?'−'+-d:'='}</span>`:''}</b>${lv==='alc'?`<span class="num ${d>0?'up':d<0?'dn':'note'}">${d>0?'+'+d:d<0?'−'+-d:'='}</span><span class="num note">${f1((e[p]||0)/tr)}%</span>`:''}</div>`}).join('')+(lv==='alc'?'<p class="note">La última columna es el peso de esas alcaldías en los inscritos de 2024.</p>':'');
  const f=M.flips(lv,s);h+=`<h3>Cambian de partido (${f.length})</h3>`+(f.length?`<ul>${f.slice(0,60).map(x=>btn(x.id,`${esc(nm(x.from))} → ${esc(nm(x.to))}`)).join('')}</ul>${f.length>60?`<p class="note">y ${f.length-60} más.</p>`:''}`:'<p class="note">Ninguna asignada a otro partido que el de 2024.</p>');
  h+=`<h3>En disputa (${c.und})</h3>`+(c.und?`<ul>${c.undIds.slice(0,60).map(id=>{const x=M.base(lv,id,s);return btn(id,x.tilt&&!s.o[id]?`${esc(nm(x.tilt))} +${f1(x.mar)}`:'')}).join('')}</ul>${c.und>60?`<p class="note">y ${c.und-60} más.</p>`:''}`:'<p class="note">Ninguna.</p>');return h}
function pane(){const s=st(),P=$('pane'),top=P.scrollTop,B=lv==='pres'?E.BASES.pres:E.BASES.race,can=E.swingable(lv,s.b);
  P.innerHTML=`<div id="ubox">${unitBox()}</div>
  ${sel?'':`<p class="note" style="margin:0 0 14px">${how()}</p>`}<h3 style="margin-top:${sel?20:0}px"><label for="base">Punto de partida</label></h3><select id="base">${B.map(([v,t])=>`<option value="${v}" ${s.b===v?'selected':''}>${t}</option>`).join('')}</select>
  ${lv!=='pres'&&s.b==='m24'?'<p class="note">Ventaja de 20 puntos o más: seguro. De 10 a 20: probable. De 5 a 10: se inclina. Menos de 5: en disputa.</p>':''}${lv==='pres'?`<p class="note">${s.b==='24'?'Incluye el voto del exterior.':'Sin el voto del exterior.'} Cada provincia pesa según sus votos de ese año.</p>`:''}
  ${can?`<h3>Mover todo el país</h3>${E.MAIN.map(p=>`<div class="row s"><span class="sw" style="background:${css(p)}"></span><b>${p}</b><input type="range" id="sw-${p}" data-sw="${p}" min="-${E.MAXD}" max="${E.MAXD}" step="0.5" value="${s.d[p]||0}" aria-label="Puntos de ${p}" style="accent-color:${col(p)}"><span class="num" id="sv-${p}">${pts(s.d[p]||0)}</span></div>`).join('')}<p class="note">Puntos iguales en todas partes, sobre ese resultado. Lo que cambies a mano se mantiene.</p>`:''}
  <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="uni" ${s.uni?'checked':''}>FP y PLD van juntos</label>
  ${lv==='pres'?`<h3>Candidaturas</h3>${E.MAIN.map(p=>`<div class="row s" style="grid-template-columns:18px 50px minmax(0,1fr)"><span class="sw" style="background:${css(p)}"></span><label for="cd-${p}"><b>${p}</b></label><input id="cd-${p}" data-cd="${p}" maxlength="30" value="${esc(s.c[p]||'')}" placeholder="Nombre (opcional)"></div>`).join('')}`:''}
  <div id="live">${paths()+list()}</div>
  <h3>Mis escenarios</h3><input id="nm" maxlength="60" value="${esc(s.n)}" placeholder="Nombre de este escenario" aria-label="Nombre de este escenario"><p><button type="button" id="keep">Guardar</button></p><ul id="lib">${lib().map((x,i)=>`<li><button type="button" data-open="${i}">${esc(x.n||'Sin nombre')} <span class="note">· ${esc((LV[x.l]||{}).n||'')}</span></button><button type="button" data-del="${i}" style="flex:none;min-width:44px;color:var(--mute)" aria-label="Borrar ${esc(x.n||'escenario')}">Borrar</button></li>`).join('')||'<li class="note" style="border:0">Se guardan en este navegador.</li>'}</ul>
  <p class="note" style="margin-top:16px">Resultados de 2016, 2020 y 2024: JCE. Los escenarios son hipótesis propias, no encuestas ni proyecciones.</p>`;P.scrollTop=top}
const soft=()=>{recolor();totals();$('live').innerHTML=paths()+list();$('ubox').innerHTML=unitBox();$('ttl').textContent=st().n||'Muro de escenarios';save()};
function all(){if(!M)return;$('lv').innerHTML=Object.entries(LV).map(([k,v])=>`<button type="button" data-l="${k}" aria-pressed="${lv===k}">${v.n}</button>`).join('');$('undo').disabled=!past.length;$('redo').disabled=!next.length;brushes();totals();pane();recolor();$('ttl').textContent=st().n||'Muro de escenarios';save()}
let hold=null;const P=$('pane');
P.addEventListener('input',e=>{const d=e.target.dataset;if(!d.sw&&!d.cd&&e.target.id!=='nm')return;if(hold===null)hold=snap();const s=st();
  if(d.sw){s.d[d.sw]=+e.target.value;$('sv-'+d.sw).textContent=pts(s.d[d.sw])}else if(d.cd)s.c[d.cd]=e.target.value;else s.n=e.target.value;soft()});
P.addEventListener('change',e=>{const t=e.target;if(hold!==null){if(hold!==snap()){past.push(hold);next=[]}hold=null;$('undo').disabled=!past.length;$('redo').disabled=!next.length}
  if(t.id==='base')act(()=>{const s=st();s.b=t.value;s.o={};if(!E.swingable(lv,s.b))s.d={};if(sel&&!ids().includes(sel)&&sel!==E.EXT)sel=null;if(sel===E.EXT&&s.b!=='24')sel=null});
  if(t.id==='uni')act(()=>{st().uni=t.checked})});
P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,s=st();
  if(d.id){sel=d.id;all();P.scrollTop=0;return}
  if(d.up)act(()=>{const x=M.race(lv,sel,s);s.o[sel]=[d.up,x.r||3]});
  else if(d.ur!=null)act(()=>{const x=M.race(lv,sel,s);s.o[sel]=+d.ur?[x.p,+d.ur]:[null,0]});
  else if(d.st)act(()=>{const o=s.o[sel]=s.o[sel]||{};o[d.st]=Math.max(-60,Math.min(60,(o[d.st]||0)+ +d.v))});
  else if(d.clr!=null)act(()=>{delete s.o[sel]});
  else if(b.id==='keep'){const a=lib(),n=s.n||`${LV[lv].n} · ${new Date().toLocaleDateString('es-DO',{day:'numeric',month:'short'})}`;s.n=n;const c=M.pack(lv,s),i=a.findIndex(x=>x.n===n&&x.l===lv);if(i>=0)a[i]={n,l:lv,c};else a.unshift({n,l:lv,c});ls('rd-esc-lib',JSON.stringify(a.slice(0,60)));all()}
  else if(d.open){const u=M.unpack(lib()[+d.open].c);if(u){if(u.lv!==lv){lv=u.lv;sel=null;past=[];next=[];ST[lv]=u.st;draw();all()}else act(()=>{ST[lv]=u.st})}}
  else if(d.del){const a=lib();a.splice(+d.del,1);ls('rd-esc-lib',JSON.stringify(a));all()}});

/* ---------- barra superior ---------- */
$('lv').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.l===lv)return;lv=b.dataset.l;sel=null;past=[];next=[];svg.call(zoom.transform,d3.zoomIdentity);draw();all()};
$('undo').onclick=()=>go(past,next);$('redo').onclick=()=>go(next,past);$('reset').onclick=()=>{act(()=>{ST[lv]=E.fresh(lv)});fly()};
const inner=parent!==window;$('back').onclick=()=>{if(inner)parent.postMessage('rd-esc:cerrar','*');else location.href='index.html'};
const air=on=>{root.classList.toggle('air',on);$('air').setAttribute('aria-pressed',on);$('air').textContent=on?'Salir de presentar':'Presentar'};$('air').onclick=()=>air(!root.classList.contains('air'));
addEventListener('keydown',e=>{if($('dlg').open||/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!=='range'&&e.target.type!=='checkbox')return;const k=e.key.toLowerCase();if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();e.shiftKey?go(next,past):go(past,next)}else if(e.metaKey||e.ctrlKey||e.altKey)return;else if(k==='e')air(!root.classList.contains('air'));else if(k==='escape'){if(root.classList.contains('air'))air(false);else{sel=null;all()}}});
/* tema de la pared cuando se abre dentro de ella */
addEventListener('message',e=>{if(inner&&e.source===parent&&typeof e.data==='string'&&/^rd-esc:tema:(dark|light|)$/.test(e.data)){const t=e.data.slice(12);t?root.setAttribute('data-theme',t):root.removeAttribute('data-theme')}});if(inner)parent.postMessage('rd-esc:listo','*');
const dlg=$('dlg');dlg.onclick=e=>{if(e.target===dlg||e.target.closest('[data-x]'))dlg.close()};
$('share').onclick=()=>{const url=PUB+'#s='+M.pack(lv,st());dlg.innerHTML=`<h2 id="dlgt">Compartir este escenario</h2><p>El enlace abre este mismo mapa. Quien lo reciba puede cambiarlo sin tocar el tuyo.</p><input id="lnk" readonly value="${esc(url)}" aria-label="Enlace"><div class="dl"><button type="button" id="cp">Copiar enlace</button><button type="button" data-x>Cerrar</button></div>`;dlg.showModal();$('lnk').select();$('cp').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('cp').textContent='Copiado'}catch(e){$('lnk').select();$('cp').textContent='Cópialo del recuadro'}}};
$('img').onclick=async()=>{const c=await picture(),u=c.toDataURL('image/png'),dl=/github\.io$|^localhost$/.test(location.hostname)||location.protocol==='file:';dlg.innerHTML=`<h2 id="dlgt">Imagen del escenario</h2><p>${dl?'':'Para guardarla, haz clic derecho o mantén el dedo sobre la imagen.'}</p><img alt="Mapa del escenario" src="${u}"><div class="dl">${dl?`<a class="btn" download="escenario-${lv}.png" href="${u}">Descargar PNG</a>`:''}<button type="button" data-x>Cerrar</button></div>`;dlg.showModal()};
async function picture(){const F='Barlow Semi Condensed';try{await Promise.all(['700 80px','600 40px','500 26px'].map(x=>document.fonts.load(x+' "'+F+'"')))}catch(e){}
  const W=1600,H=1200,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),s=st(),ink='#13242e',UND='#b3a78c';x.fillStyle='#fbfbf2';x.fillRect(0,0,W,H);
  const tx=(t,X,Y,f,col,al)=>{x.font=f+' "'+F+'", sans-serif';x.fillStyle=col||ink;x.textAlign=al||'left';x.fillText(t,X,Y,W-100)};
  const hue=p=>{if(!STR[p])return col(p);const q=document.createElement('canvas');q.width=q.height=12;const z=q.getContext('2d');z.fillStyle=STR[p][0];z.fillRect(0,0,12,12);z.fillStyle=STR[p][1];z.beginPath();z.moveTo(0,6);z.lineTo(6,0);z.lineTo(12,0);z.lineTo(0,12);z.fill();z.beginPath();z.moveTo(12,6);z.lineTo(12,12);z.lineTo(6,12);z.fill();return x.createPattern(q,'repeat')};
  tx(s.n||LV[lv].n+' · escenario',50,72,'600 50px');tx((s.n?LV[lv].n+' · ':'')+'Escenario hipotético · no es encuesta ni proyección',50,112,'600 27px','#d6127e');
  const seg=[];let l,r;if(lv==='pres'){const n=M.nat(s),a=n.arr.filter(z=>z[0]!=='OTROS');l=a[0];r=a[1];seg.push([l[0],3,l[1]]);n.arr.filter(z=>z!==l&&z!==r).forEach(z=>seg.push([z[0],3,z[1]]));if(r)seg.push([r[0],3,r[1]]);l=[s.c[l[0]]||l[0],f1(l[1])+'%'];r=r&&[s.c[r[0]]||r[0],f1(r[1])+'%']}
  else{const n=M.count(lv,s),o=n.order,p=(q,a)=>a.forEach(k=>n.n[q][k]&&seg.push([q,k,n.n[q][k]/n.N]));if(o[0])p(o[0],[3,2,1]);o.slice(2).forEach(q=>p(q,[3,2,1]));if(n.und)seg.push([null,0,n.und/n.N]);if(o[1])p(o[1],[1,2,3]);l=o[0]&&[nm(o[0]),n.n[o[0]][0]];r=o[1]&&[nm(o[1]),n.n[o[1]][0]];tx('En disputa '+n.und,W/2,252,'500 28px',ink,'center')}
  if(l)tx(l[0]+'  '+l[1],50,176,'700 50px');if(r)tx(r[1]+'  '+r[0],W-50,176,'700 50px',ink,'right');let X=50;for(const [p,k,w] of seg){const q=w*(W-100);x.fillStyle=p?'#fff':UND;x.fillRect(X,190,q,32);if(p){x.globalAlpha=OP[k];x.fillStyle=hue(p);x.fillRect(X,190,q-1,32);x.globalAlpha=1}X+=q}
  if(lv!=='alc'){x.fillStyle=ink;x.fillRect(W/2-2,182,4,48);tx(lv==='sen'?'17 para la mayoría':'50% + 1 voto',W/2,172,'600 26px',ink,'center')}
  const pj=d3.geoMercator().fitExtent([[60,280],[W-60,H-70]],{type:'FeatureCollection',features:PRV}),pt=d3.geoPath(pj);
  for(const f of geo()){const z=look(f.properties.id),d=new Path2D(pt(f));x.fillStyle=z.und?UND:'#fff';x.fill(d);if(!z.und){x.globalAlpha=z.op;x.fillStyle=hue(z.p);x.fill(d);x.globalAlpha=1}x.strokeStyle='#fff';x.lineWidth=1.2;x.stroke(d)}
  if(lv==='alc'){x.strokeStyle='#13242e99';x.lineWidth=1.6;for(const f of PRV)x.stroke(new Path2D(pt(f)))}
  else{for(const f of PRV){const id=f.properties.id;if(id===DN)continue;const z=look(id),w=!z.und&&z.r===3&&z.p!=='PRD',[a,b]=pt.centroid(big(f)),t=SHORT[id]||id;x.font='600 20px "'+F+'", sans-serif';x.textAlign='center';x.lineJoin='round';x.lineWidth=4;x.strokeStyle=w?col(z.p):'#ffffffb0';x.fillStyle=w?'#fff':ink;const T2=lv==='pres'&&z.l?[t,f1(z.l.arr[0][1])+'%']:[t];T2.forEach((v,i)=>{const y=b+7+(i-(T2.length-1)/2)*22;x.strokeText(v,a,y);x.fillText(v,a,y)})}
  callouts().forEach((q,i)=>{const z=look(q.id),[a,b]=pj([-69.9,18.46]),Y=b+50+i*66,Xx=a+40;x.fillStyle=z.und?UND:'#fff';x.fillRect(Xx,Y,150,54);if(!z.und){x.globalAlpha=z.op;x.fillStyle=hue(z.p);x.fillRect(Xx,Y,150,54);x.globalAlpha=1}if(!i){x.strokeStyle=ink;x.lineWidth=1.5;x.beginPath();x.moveTo(a,b);x.lineTo(Xx+16,Y);x.stroke()}tx(q.t,Xx+75,Y+36,'600 26px',!z.und&&z.r===3&&z.p!=='PRD'?'#fff':ink,'center')})}
  tx('Base: resultados de la JCE · '+PUB.replace('https://',''),50,H-26,'500 23px','#56666e');return c}

/* ---------- carga ---------- */
Promise.all(['municipios.geojson','provincias.geojson','resultados.json','extra.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()}))).then(([m,p,r,x])=>{
  const by=(a,b)=>a.properties.id<b.properties.id?-1:1,I=F=>F.map(f=>f.properties.id);PRV=p.features.sort(by);MUN=m.features.sort(by);const pi=I(PRV),mi=I(MUN);
  MUN=[...MUN.filter(f=>!f.properties.new28),...MUN.filter(f=>f.properties.new28)]; /* el municipio nuevo se dibuja encima */
  M=E.make({sen:{ids:pi,recs:r.data.senador},alc:{ids:mi,recs:r.data.alcalde},pres:{ids:[...pi,E.EXT],recs:E.presByProv(x.pres)}});
  for(const id of mi)REG[id]=((r.data.alcalde['2024']||{})[id]||{}).reg||0;for(const l in LV)ST[l]=E.fresh(l);
  try{const z=JSON.parse(ls('rd-esc-now')||'null');if(z){for(const l in LV){const u=z.c&&z.c[l]&&M.unpack(z.c[l]);if(u&&u.lv===l)ST[l]=u.st}if(LV[z.lv])lv=z.lv}}catch(e){}
  const link=()=>{const h=location.hash;if(h.startsWith('#s=')){const u=M.unpack(h.slice(3));if(u){lv=u.lv;ST[lv]=u.st;past=[];next=[];sel=null}}else if(LV[h.slice(1)])lv=h.slice(1)};link();addEventListener('hashchange',()=>{link();draw();all()});
  all();draw();new ResizeObserver(()=>draw()).observe(fig);
}).catch(e=>{$('pane').innerHTML='<p>No se pudieron cargar los resultados. Recarga la página para intentarlo otra vez.</p>';console.error(e)});
}
