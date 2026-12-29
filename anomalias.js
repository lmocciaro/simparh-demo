const checkNames=['Nivel constante · horas','Salto de nivel · m en 10 min','Diferencia con vecinas · mm en 24 h','Cortes en 24 h','Caída del acumulado · mm sin reinicio']
function detect(){
 const list=[]
 for(const s of stations){
  const id=s.id
  function add(index,value,reason){
   if(index>=0&&(checks[index]==null||value<checks[index]))return
   const key=id+'/'+index+'/'+reason
   list.push({id,key,reason,index})
  }
  issues(s).forEach(r=>add(-1,0,r))
  if(id===23)continue
  // Series de ensayo independientes de las lecturas actuales.
  const levels=Array.from({length:361},(_,i)=>id===0&&i>=12?1.2:id===2&&i===360?5.4:+(1.2+i*.001).toFixed(3))
  let same=0,jump=0
  for(let i=1;i<levels.length;i++){
   same=levels[i]===levels[i-1]?same+1:0
   jump=Math.max(jump,Math.abs(levels[i]-levels[i-1]))
  }
  add(0,same/6,'Nivel sin variación durante '+num(same/6)+' h')
  add(1,jump,'Cambio de nivel de '+num(jump)+' m en 10 min')
  if(s.r!=null){
   const dist=t=>Math.hypot((s.x-t.x)*.8,s.y-t.y)
   const near=stations.filter(t=>t.id!==id&&t.r!=null).sort((a,b)=>dist(a)-dist(b)).slice(0,3)
   const avg=near.reduce((n,t)=>n+t.r,0)/near.length,reading=id===4?150:s.r
   add(2,Math.abs(reading-avg),'Lluvia de '+num(reading)+' mm frente a '+num(avg)+' mm en tres vecinas')
   const samples=id===6?[3,16,23,5]:[0,1,3,5]
   const drop=Math.max(0,...samples.slice(1).map((v,i)=>samples[i]-v))
   add(4,drop,'El acumulado disminuyó '+num(drop)+' mm sin reinicio')
  }
  const reports=Array.from({length:144},(_,i)=>id!==3||i%20!==1)
  const cuts=reports.filter((v,i)=>!v&&reports[i-1]).length
  add(3,cuts,cuts+' interrupciones en 24 h')
 }
 return list
}
function anomalyPanel(){
 signals=detect()
 const pending=signals.filter(s=>!reviewed.has(s.key)&&!orders.some(o=>o.key===s.key))
 return `<div class="card"><div class="row"><h2>Revisión técnica · ${pending.length} pendientes</h2><button onclick="editChecks()">Rangos generales</button></div>
 <p>Las pruebas usan series simuladas de ensayo. No cambian el estado de la estación hasta que se confirme el mantenimiento. Los rangos generales y propios siguen actuando automáticamente.</p>
 <details><summary>Configurar detección avanzada</summary><form id="detectors" onsubmit="event.preventDefault();checks=checks.map((_,i)=>this.elements['c'+i].valueAsNumber||null);render()">
 ${checkNames.map((n,i)=>'<label>'+n+'<input type="number" min="0.01" step="any" name="c'+i+'" placeholder="Desactivado" value="'+(checks[i]??'')+'"></label>').join('')}
 <small>Umbrales de toda la red. Se activa al igualar o superar el valor. Dejá en blanco para desactivar.</small><button class="primary">Guardar y evaluar</button></form></details></div>`+
 (signals.map((s,i)=>{
  const o=orders.find(o=>o.key===s.key)
  return `<div class="card"><div class="row"><h2>${stations[s.id].name}</h2><span class="pill ${!o&&!reviewed.has(s.key)?'warn':''}">${o?'OT '+o.number+' · '+o.status:reviewed.has(s.key)?'Descartada':'Por revisar'}</span></div><p>${esc(s.reason)}</p>
  <div class="healthNav"><button onclick="openHistory(${s.id})">Historial</button>${o?'<button onclick="editOrder('+o.number+')">Ver orden</button>':reviewed.has(s.key)?'<button onclick="reviewed.delete(signals['+i+'].key);render()">Reabrir</button>':'<button onclick="reviewed.add(signals['+i+'].key);render()">Descartar</button><button class="primary" onclick="editOrder(0,signals['+i+'])">Crear orden</button>'}</div></div>`
 }).join('')||'<p>Sin detecciones</p>')
}
