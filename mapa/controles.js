/* Controles táctiles al aire + «Mis carreras».
   Al aire: cinco botones grandes junto a la cinta (Elección, Vista, Zona, Carreras, Dibujar). Tecla B: ocultarlos o mostrarlos. Tecla M: solo el mapa; quita todo lo que tapa el mapa; tocar un lugar abre su tarjeta. Flechas: carrera anterior o siguiente.
   Fuera del aire: caja «Mis carreras» en el panel, para preparar la lista antes del programa. Se guarda en este navegador. */
(()=>{
const W=window.__wall,$=i=>document.getElementById(i),root=document.documentElement,esc=W.esc,KEY='rd-wall-races';
const LN={pres:'Presidencial',sen:'Senado',dip:'Diputados',alc:'Alcaldía',dir:'Distrito municipal',reg:'Regidores'};
let MY=[];try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))MY=a.filter(x=>x&&LN[x.lv]&&typeof x.id==='string')}catch(e){}
let prev=null;const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(MY))}catch(e){}};
const has=(lv,id)=>MY.some(x=>x.lv===lv&&x.id===id),set=a=>{prev=MY;MY=a;save();render()};
const nm=id=>String((W.nameOf(id)||{}).name||id).replace(/\|.*/,''),pv=id=>(W.nameOf(id)||{}).prov||'',onAir=()=>root.classList.contains('bx');
const css=document.createElement('style');css.textContent=`
#td,#ts{display:none;font-family:Barlow Semi Condensed,Barlow,sans-serif;touch-action:manipulation}
html.studio.bx:not(.tdoff) #td{display:flex;flex-direction:column;gap:8px;position:fixed;z-index:63;right:36px;bottom:40px;width:644px;height:124px}
html.studio.bx #bx-k{display:none}html.studio.bx.tdoff #bx-k{display:block}
#td .r{display:flex;gap:8px;flex:1;min-height:0}
#td button,#ts button{font:600 19px Barlow Semi Condensed,Barlow,sans-serif;color:#fff;background:rgba(8,18,28,.86);border:1px solid #ffffff2b;border-radius:10px;cursor:pointer;min-height:56px}
#td .r>button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:0 4px}
#td svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#td.two svg{display:none}#td button:active,#ts button:active{background:#1d3a4c}
#td button[aria-pressed=true],#td button[aria-expanded=true],#ts button[aria-pressed=true]{background:#e6157a;border-color:#e6157a}
#td .stp>button{flex:0 0 84px;font-size:30px}#td .stp>button.x{flex-basis:64px;font-size:24px}
#td .now{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;background:#f4f6f8;color:#0b2a4a;border-radius:10px;padding:0 16px;line-height:1.1}
#td .now b{font-size:23px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#td .now span{font-size:16px;color:#4b5a69;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#td .co{flex:0 0 72px!important}#td .co i{width:34px;height:34px;border-radius:50%;border:3px solid #fff}
html.studio.bx #ts.on{display:block;position:fixed;z-index:72;right:36px;bottom:180px;width:644px;max-height:calc(100vh - 216px);overflow-y:auto;background:#0e1d2af7;border:1px solid #ffffff2b;border-radius:14px;padding:18px;color:#fff;box-shadow:0 18px 50px #000c}
#ts h2{font-size:28px;font-weight:600;margin:0 0 12px;line-height:1.1}#ts p{font-size:18px;color:#c9d3dc;margin:10px 0}
#ts .g{display:grid;grid-template-columns:1fr 1fr;gap:8px}#ts .g button{min-height:68px;font-size:21px;padding:6px 10px}#ts .g+h2,#ts .ls+h2{margin-top:18px}
#ts .ls{display:grid;gap:6px;margin-top:12px}#ts .ls button{display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;min-height:60px;padding:6px 16px;font-size:22px}#ts .ls small{font-size:17px;font-weight:500;color:#c9d3dc;text-align:right}
html.studio.bx.bxleg #legend{display:block!important;position:fixed;left:auto;top:auto;right:704px;bottom:184px;z-index:59}
html.studio.bx.bxctl .snav .lv button,html.studio.bx.bxctl .snav .yrs button{min-height:52px}
html.studio.bx.solo :is(#bx-ind,#bx-low,#bx-nat,#bx-logo,#bx-k,#bx-pp,#presbar,#svbar,#pcbar,#senbar,#congbar,#legend,#td,#ts){display:none!important}
html.studio.bx.solo .fig{width:100vw!important;height:100vh!important}
#mc{margin-top:18px}#mc li{display:grid;grid-template-columns:minmax(0,1fr) 44px 44px 44px;align-items:center;border-bottom:1px solid var(--line)}#mc ul{list-style:none;margin:8px 0;padding:0}
#mc li button{border:0;background:none;color:var(--ink);font:600 17px Barlow Semi Condensed,sans-serif;min-height:48px;cursor:pointer;padding:0}#mc li button:first-child{text-align:left}#mc li button:disabled{opacity:.25}#mc li small{display:block;font-weight:400;color:var(--mute,inherit);opacity:.75}
#mc .bt{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}`;document.head.append(css);
const dock=document.createElement('div');dock.id='td';dock.setAttribute('role','toolbar');dock.setAttribute('aria-label','Controles al aire');
const sheet=document.createElement('div');sheet.id='ts';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Opciones');document.body.append(dock,sheet);

/* ---------- grupos: siempre sobre el último resultado oficial, nunca sobre el conteo ---------- */
const memo={};
function group(kind,lv){if(['reg','dip'].includes(lv))return [];const k=[kind,lv,$('cby').value].join();if(memo[k])return memo[k];
  const y=W.prevYear(lv),y0=W.prevOf(lv,y),out=[];for(const id of W.allIds()){const t=W.tally(W.rec(lv,y,id));if(!t||t.arr.length<2)continue;const m=t.arr[0].s-t.arr[1].s,ld=t.win.lead;
    if(kind==='near'){if(m<.05)out.push({lv,id,m,s:`${ld} por ${(m*100).toFixed(1)} pts`})}
    else{const p=y0&&W.tally(W.rec(lv,y0,id));if(p&&p.win.lead!==ld)out.push({lv,id,m,s:`${p.win.lead} → ${ld}`})}}
  out.sort((a,b)=>a.m-b.m);if(W.allIds().length)memo[k]=out;return out}
const GN=(k,lv)=>k==='near'?`Por menos de 5 pts en ${W.prevYear(lv)}`:`Cambiaron de partido en ${W.prevYear(lv)}`;

/* ---------- recorrer una lista ---------- */
let RUN=null,tab='my',open='';
function go(i){const n=RUN.items.length;RUN.i=(i+n)%n;const it=RUN.items[RUN.i];open='';if(W.S.lv!==it.lv){const b=document.querySelector(`#lv button[data-l="${it.lv}"]`);if(b)b.click()}W.pick(it.id);render()}
function start(title,items,i){RUN={title,items:items.slice(),i};go(i)}

/* ---------- botones al aire ---------- */
const IC={el:'<path d="M4 7h16M4 12h16M4 17h10"/>',vi:'<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>',zo:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',ca:'<path d="M5 21V4M5 4h12l-3 4 3 4H5"/>',di:'<path d="M4 20l4-1L20 7l-3-3L5 16z"/>'};
const VN={win:['Ganador','Votos contados'],mar:['Ganador por margen','Contados, por margen'],dots:'Escaños',last:'Último escaño',arr:'Arrastre del Senado',flip:'Cambios de partido',sflip:'Escaños que cambian',rest:'Por contar',proj:'Proyectados',str:'Fuerza de un partido',swg:'Cambio de votos',part:'Participación',partc:'Cambio en participación'};
const vn=v=>Array.isArray(VN[v])?VN[v][W.S.year==='2028'?1:0]:VN[v]||v;
const bt=(id,t)=>`<button type="button" data-o="${id}" ${id==='di'?'aria-pressed="false"':`aria-expanded="${id==='el'?root.classList.contains('bxctl'):open===id}"`}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[id]}</svg>${t}</button>`;
let lastD='',lastS='';
function render(){
  const S=W.S,draw=$('pen').classList.contains('open');root.classList.toggle('bxleg',onAir()&&!['win','dots'].includes(S.mode));
  if(RUN&&(RUN.items[RUN.i].id!==S.sel||RUN.items[RUN.i].lv!==S.lv))RUN.off=true;else if(RUN)RUN.off=false;
  let h='';if(draw){const on=c=>document.querySelector(`#pen .c[data-c="${c}"]`).getAttribute('aria-pressed');
    h=`<div class="r">${['#ffd400','#d6127e','#ffffff'].map((c,i)=>`<button type="button" class="co" data-pc="${c}" aria-pressed="${on(c)}" aria-label="${['Amarillo','Magenta','Blanco'][i]}"><i style="background:${c}"></i></button>`).join('')}<button type="button" data-p="penundo">Deshacer</button><button type="button" data-p="penclear">Borrar</button><button type="button" data-p="off">Listo</button></div>`}
  else{if(RUN){const it=RUN.items[RUN.i];h+=`<div class="r stp"><button type="button" data-g="-1" aria-label="Carrera anterior">‹</button><div class="now"><b>${esc(nm(it.id))}</b><span>${RUN.off?'En pausa · ':''}${RUN.i+1} de ${RUN.items.length} · ${esc(RUN.title)}</span></div><button type="button" data-g="1" aria-label="Carrera siguiente">›</button><button type="button" class="x" data-g="x" aria-label="Cerrar la lista">×</button></div>`}
    h+=`<div class="r">${bt('el','Elección')+bt('vi','Vista')+bt('zo','Zona')+bt('ca','Carreras')+bt('di','Dibujar')}</div>`}
  dock.classList.toggle('two',!!RUN||draw);if(h!==lastD){dock.innerHTML=h;lastD=h}
  let s='';if(open==='vi'){const o=[...$('mode').options].filter(o=>!o.hidden),sub=(id,t)=>$(id).hidden?'':`<h2 style="margin-top:18px">${t}</h2><div class="g">${[...$(id).options].map(x=>`<button type="button" data-su="${id}" data-v="${esc(x.value)}" aria-pressed="${x.value===$(id).value}">${esc(x.text)}</button>`).join('')}</div>`;
    s=`<h2>Vista del mapa</h2><div class="g">${o.map(x=>`<button type="button" data-m="${x.value}" aria-pressed="${x.value===S.mode}">${esc(vn(x.value))}</button>`).join('')}</div>`+sub('party','Partido')+sub('from','Comparar con');const pb=root.classList.contains('pres28')?['pvv','pvs','pvc']:root.classList.contains('congv')?['pvm']:[];if(pb.length)s+=`<h2 style="margin-top:18px">Paneles</h2><div class="g">${pb.map(i=>`<button type="button" data-pb="${i}" aria-pressed="${$(i).getAttribute('aria-pressed')}">${esc($(i).textContent)}</button>`).join('')}</div>`}
  if(open==='zo')s=`<h2>Zona</h2><div class="g">${[...document.querySelectorAll('.fig .zoom button')].map(b=>`<button type="button" data-zz="${b.dataset.z}">${b.dataset.z==='all'?'Todo el país':esc(b.textContent)}</button>`).join('')}</div>`;
  if(open==='ca'){const lv=S.lv,T={my:MY,near:group('near',lv),flip:group('flip',lv)},L=T[tab]||[];
    s=`<h2>Carreras</h2><div class="g" style="grid-template-columns:1fr 1fr 1fr">${[['my',`Mi lista (${MY.length})`],['near',`${GN('near',lv)} (${T.near.length})`],['flip',`${GN('flip',lv)} (${T.flip.length})`]].map(([k,t])=>`<button type="button" data-t="${k}" aria-pressed="${tab===k}" style="font-size:19px">${t}</button>`).join('')}</div>`+
     (S.sel&&!has(lv,S.sel)?`<div class="ls"><button type="button" data-add>Añadir ${esc(nm(S.sel))} a mi lista</button></div>`:'')+
     (L.length?`<div class="ls">${L.map((x,i)=>`<button type="button" data-i="${i}">${esc(nm(x.id))}<small>${x.s?esc(x.s):LN[x.lv]}</small></button>`).join('')}</div>`:`<p>${tab==='my'?'Tu lista está vacía. Toca una carrera en el mapa y añádela aquí.':['reg','dip'].includes(lv)?'En los niveles con reparto de escaños no hay margen entre dos candidatos. Prueba con alcaldías, distritos o Senado.':'Ninguna en este nivel.'}</p>`)}
  sheet.classList.toggle('on',!!s);if(s!==lastS){const y=sheet.scrollTop;sheet.innerHTML=s;sheet.scrollTop=y;lastS=s}
  box();W.namesSoon()}
const solo=v=>{if(v){open='';if(root.classList.contains('bxctl'))$('bx-k').click();window.__studio.setDraw(false);shut()}root.classList.toggle('solo',v);render()};
const shut=()=>{const x=document.querySelector('#rcard.on .rc-x');if(x)x.click()};
dock.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.pc)document.querySelector(`#pen .c[data-c="${d.pc}"]`).click();
  else if(d.p)d.p==='off'?window.__studio.setDraw(false):$(d.p).click();
  else if(d.g){if(d.g==='x'){RUN=null;shut()}else go(RUN.i+ +d.g);return render()}
  else if(d.o==='di'){open='';window.__studio.setDraw(true)}
  else if(d.o==='el'){open='';$('bx-k').click()}
  else{open=open===d.o?'':d.o;if(d.o==='ca'&&open&&!MY.length&&tab==='my')tab='my';sheet.scrollTop=0}
  render()});
sheet.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,fire=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change'))};
  if(d.m){fire('mode',d.m);if($('party').hidden&&$('from').hidden)open=''}
  else if(d.su){fire(d.su,d.v);open=''}
  else if(d.pb)$(d.pb).click();
  else if(d.zz){open='';shut();setTimeout(()=>{const z=document.querySelector(`.fig .zoom button[data-z="${d.zz}"]`);if(z)z.click()},80)}
  else if(d.t){tab=d.t;sheet.scrollTop=0}
  else if('add' in d)return set([...MY,{lv:W.S.lv,id:W.S.sel}]);
  else if(d.i!=null){const lv=W.S.lv;return start(tab==='my'?'Mi lista':GN(tab,lv),tab==='my'?MY:group(tab,lv),+d.i)}
  render()});
/* tocar fuera cierra el panel */
document.addEventListener('pointerdown',e=>{if(open&&!e.target.closest('#ts,#td')){open='';render()}},true);
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select')||e.metaKey||e.ctrlKey||e.altKey||!onAir())return;
  if(e.key==='b'||e.key==='B'){root.classList.toggle('tdoff');open='';render()}
  else if(e.key==='m'||e.key==='M')solo(!root.classList.contains('solo'));
  else if(e.key==='Escape'&&root.classList.contains('solo'))solo(false);
  else if(e.key==='Escape'&&open){open='';render()}
  else if(RUN&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();go(RUN.i+(e.key==='ArrowRight'?1:-1))}});

/* ---------- fuera del aire: preparar la lista ---------- */
const mc=document.createElement('details');mc.className='box';mc.id='mc';mc.innerHTML='<summary></summary><div></div>';$('pane').after(mc);let lastB='';
function box(){if(onAir())return;const S=W.S,lv=S.lv,sel=S.sel,N=group('near',lv).filter(x=>!has(x.lv,x.id)),F=group('flip',lv).filter(x=>!has(x.lv,x.id));
  const h=`${sel?`<button type="button" class="btn ${has(lv,sel)?'':'pri'}" data-a="tog" style="width:100%">${has(lv,sel)?'Quitar':'Añadir'} ${esc(nm(sel))}</button>`:'<p class="note">Toca una carrera en el mapa para añadirla. Al aire las recorres con el botón «Carreras».</p>'}
   <ul>${MY.map((x,i)=>`<li><button type="button" data-a="see" data-i="${i}">${esc(nm(x.id))}<small>${LN[x.lv]}${pv(x.id)?' · '+esc(pv(x.id)):''}</small></button><button type="button" data-a="up" data-i="${i}" ${i?'':'disabled'} aria-label="Subir ${esc(nm(x.id))}">↑</button><button type="button" data-a="dn" data-i="${i}" ${i<MY.length-1?'':'disabled'} aria-label="Bajar ${esc(nm(x.id))}">↓</button><button type="button" data-a="rm" data-i="${i}" aria-label="Quitar ${esc(nm(x.id))}">×</button></li>`).join('')}</ul>
   <div class="bt">${N.length&&N.length<=40?`<button type="button" class="btn" data-a="near">Añadir ${N.length} ganadas por menos de 5 pts en ${W.prevYear(lv)}</button>`:''}${F.length&&F.length<=40?`<button type="button" class="btn" data-a="flip">Añadir ${F.length} que cambiaron de partido en ${W.prevYear(lv)}</button>`:''}${MY.length?'<button type="button" class="btn" data-a="clr">Vaciar lista</button>':''}${prev?'<button type="button" class="btn" data-a="undo">Deshacer</button>':''}</div>
   <p class="note">La lista se guarda en este navegador.</p>`;
  mc.firstChild.textContent=`Mis carreras (${MY.length})`;if(h!==lastB){mc.lastChild.innerHTML=h;lastB=h}}
mc.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,i=+b.dataset.i,S=W.S,c=MY.slice(),mv=j=>{[c[i],c[j]]=[c[j],c[i]];set(c)};
  if(a==='tog')set(has(S.lv,S.sel)?c.filter(x=>!(x.lv===S.lv&&x.id===S.sel)):[...c,{lv:S.lv,id:S.sel}]);
  else if(a==='up')mv(i-1);else if(a==='dn')mv(i+1);else if(a==='rm'){c.splice(i,1);set(c)}
  else if(a==='near'||a==='flip')set([...c,...group(a,S.lv).filter(x=>!has(x.lv,x.id)).map(({lv,id})=>({lv,id}))]);
  else if(a==='clr')set([]);else if(a==='undo'){MY=prev;prev=null;save();render()}
  else if(a==='see'){const it=MY[i];if(S.lv!==it.lv){const q=document.querySelector(`#lv button[data-l="${it.lv}"]`);if(q)q.click()}W.pick(it.id)}});
let q=0;const soon=()=>{if(!q){q=1;requestAnimationFrame(()=>{q=0;render()})}};
for(const [id,o] of [['pane',{childList:true}],['lv',{childList:true}],['mode',{attributes:true,subtree:true}],['pen',{attributes:true,subtree:true,attributeFilter:['class','aria-pressed']}]])new MutationObserver(soon).observe($(id),o);
new MutationObserver(()=>{if(!onAir()){open='';if(root.classList.contains('solo'))root.classList.remove('solo')}soon()}).observe(root,{attributes:true,attributeFilter:['class']});
})();
