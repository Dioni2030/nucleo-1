/* CRONOS: selector de probabilidades. Sin dependencias ni conexiones externas. */
(function(root){
'use strict';
const normalize=s=>String(s??'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const isYellow=s=>/^(amarillo|amarilla|yellow|🟡)(\s|$)/.test(normalize(s));
const validColor=s=>typeof s==='string'&&s.trim()!=='';
const numeric=x=>typeof x==='number'&&Number.isFinite(x);
const LIMIT=1.72;
// Solo victoria de un equipo o doble oportunidad que lo protege del empate.
function teamMarket(m,x){
 const key=normalize(x.tipo).replace(/[- ]/g,'_');
 const types=['victoria_a','victoria_b','a_o_empate','b_o_empate'];
 if(types.includes(key))return key;
 const name=normalize(x.nombre).replace(/\s+/g,' ');
 const a=normalize(m.equipoA),b=normalize(m.equipoB);
 const aliases={victoria_a:['victoria a','gana a','1','1 (local)','victoria local'],victoria_b:['victoria b','gana b','2','2 (visitante)','victoria visitante'],a_o_empate:['a o empate','empate o a','1x','1 o empate','local o empate'],b_o_empate:['b o empate','empate o b','x2','2 o empate','visitante o empate']};
 if(a){aliases.victoria_a.push('victoria '+a,'gana '+a);aliases.a_o_empate.push(a+' o empate','empate o '+a);}
 if(b){aliases.victoria_b.push('victoria '+b,'gana '+b);aliases.b_o_empate.push(b+' o empate','empate o '+b);}
 return types.find(t=>aliases[t].includes(name))||null;
}
function select(matches,target,mode='percentage'){
 if(!['percentage','favorites'].includes(mode))throw new Error('Modo inválido.');
 if(!Array.isArray(matches)||!numeric(target)||target<1||target>99)throw new Error('Partidos o porcentaje inválido.');
 return matches.map(m=>{
  const name=String(m.nombre??[m.equipoA,m.equipoB].filter(Boolean).join(' — ')??'');
  const base={nombre:name||'Partido sin nombre'};
  if(isYellow(m.color)||m.amarillo===true)return {...base,estado:'descanso'};
  if(!validColor(m.color)&&m.amarillo!==false)return {...base,estado:'sin color confirmado'};
  const ms=(Array.isArray(m.mercados)?m.mercados:[]).filter(x=>x&&typeof x.nombre==='string'&&x.nombre.trim()&&numeric(x.probabilidad)&&x.probabilidad>=0&&x.probabilidad<=100&&numeric(x.cuota)&&x.cuota>=1);
  if(!ms.length)return {...base,estado:'sin mercados válidos'};
  if(mode==='favorites'){
   const candidates=ms.filter(x=>x.cuota<LIMIT&&teamMarket(m,x)).map(x=>({mercado:x.nombre,probabilidad:x.probabilidad,cuota:x.cuota,tipo:teamMarket(m,x)})).sort((a,b)=>a.cuota-b.cuota);
   if(!candidates.length)return {...base,estado:'sin victoria o doble oportunidad por debajo de 1,72'};
   return {...base,estado:'seleccionado',...candidates[0],alternativas:candidates.slice(1)};
  }
  const best=ms.reduce((a,b)=>Math.abs(b.probabilidad-target)<Math.abs(a.probabilidad-target)?b:a);
  return {...base,estado:'seleccionado',mercado:best.nombre,probabilidad:best.probabilidad,cuota:best.cuota};
 });
}
function mount(host, getMatches){
 if(typeof getMatches!=='function')throw new Error('Falta función de acceso a partidos.');
 let target=80, open=false, mode='percentage';
 const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;};
 host.classList.add('cronos-selector');
 const header=el('div',null,'cs-header'),title=el('h2','Selector de cuotas'),toggle=el('button','Abrir');toggle.type='button';header.append(title,toggle);
 const content=el('div',null,'cs-content');content.hidden=true;
 const label=el('label','Probabilidad objetivo: '),output=el('strong','80%');label.append(output);
 const range=el('input');range.type='range';range.min='1';range.max='99';range.step='1';range.value='80';range.setAttribute('aria-label','Probabilidad objetivo');
 const buttons=el('div',null,'cs-buttons'),results=el('div',null,'cs-results');
 const quick=[];for(let n=10;n<=90;n+=10){const b=el('button',n+'%');b.type='button';b.addEventListener('click',()=>set(n));buttons.append(b);quick.push([n,b]);}
 const modes=el('div',null,'cs-buttons'),percentage=el('button','Porcentaje'),favorites=el('button','Victoria / no derrota < 1,72');
 for(const b of [percentage,favorites]){b.type='button';modes.append(b);}
 const modeNote=el('p','Cuotas propias inferiores a 1,72: victoria o doble oportunidad de un equipo. No incluye goles ni empate solo.','cs-note');
 const controls=el('div');controls.append(label,range,buttons);
 function setMode(v){mode=v;percentage.setAttribute('aria-pressed',String(v==='percentage'));favorites.setAttribute('aria-pressed',String(v==='favorites'));controls.hidden=v!=='percentage';modeNote.hidden=v!=='favorites';refresh();}
 percentage.addEventListener('click',()=>setMode('percentage'));favorites.addEventListener('click',()=>setMode('favorites'));
 const note=el('p' ,'Probabilidades y cuotas teóricas experimentales. No garantizan resultados.','cs-note');
 content.append(modes,controls,modeNote,results,note);host.replaceChildren(header,content);
 function refresh(){if(!open)return;results.replaceChildren();let rows;try{rows=select(getMatches(),target,mode);}catch(e){results.append(el('p','No se pudieron leer los partidos: '+e.message));return;}
 if(!rows.length){results.append(el('p','No hay partidos registrados.'));return;}
 for(const r of rows){const card=el('article',null,'cs-match');card.append(el('h3',r.nombre));if(r.estado==='seleccionado'){card.append(el('strong',r.mercado),el('p','Probabilidad: '+r.probabilidad.toFixed(2).replace('.',',')+' %  ·  Cuota teórica: '+r.cuota.toFixed(2).replace('.',',')));if(mode==='favorites'){card.append(el('p',r.tipo.startsWith('victoria')?'Victoria estimada':'Victoria o empate estimados','cs-note'));for(const x of r.alternativas||[]){card.append(el('p',x.mercado+' · '+x.probabilidad.toFixed(2).replace('.',',')+' % · '+x.cuota.toFixed(2).replace('.',','),'cs-alt'));}}}else{card.append(el('p',r.estado==='descanso'?'🟡 Partido en descanso — excluido':r.estado,r.estado==='descanso'?'cs-yellow':'cs-note'));}results.append(card);}
 }
 function set(n){target=n;range.value=String(n);output.textContent=n+'%';quick.forEach(([v,b])=>b.setAttribute('aria-pressed',String(v===n)));refresh();}
 range.addEventListener('input',()=>set(Number(range.value)));toggle.addEventListener('click',()=>{open=!open;content.hidden=!open;toggle.textContent=open?'Cerrar':'Abrir';toggle.setAttribute('aria-expanded',String(open));refresh();});toggle.setAttribute('aria-expanded','false');set(target);setMode(mode);
 return {refresh,setTarget(n){if(numeric(n)&&n>=1&&n<=99)set(n);}};
}
const api={select,mount,teamMarket};if(typeof module==='object'&&module.exports)module.exports=api;else root.CronosSelector=api;
})(typeof globalThis!=='undefined'?globalThis:this);
