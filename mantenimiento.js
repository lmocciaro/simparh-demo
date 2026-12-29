let bounds,exceptions,manual,started
function resetChecks(){
 bounds=[[0,300],[-5,20],[-20,55],[0,100],[0,200]]
 exceptions={};eventsByStation.clear();manual=new Map();started=new Map()
}
function issues(s,limits=bounds,local=exceptions[s.id]){
 const result=[]
 for(const v of sensors(s)){
  const value=s.readings[v], [min,max]=local?.[v]||limits[v]
  if(Number.isFinite(value)&&(value<min||value>max)){
   const m=measures[v]
   result.push(m.name+(v===0?' 24 h':'')+' '+num(value)+' '+m.unit+' fuera de '+num(min)+' a '+num(max)+' '+m.unit+' ('+(local?.[v]?'local':'general')+')')
  }
 }
 return result
}
function maintenance(id){
 const s=stations[id]
 if(!s?.readings)return ''
 return [...(manual.has(id)?['Manual · '+esc(manual.get(id))]:[]),...workHolds(id).map(esc),...issues(s)].join(' · ')
}
function syncIncidents(){
 const now=Date.now()
 for(const s of stations){
  recordChanges(s,now)
  if(!maintenance(s.id))started.delete(s.id)
  else if(!started.has(s.id))started.set(s.id,now)
 }
}
function incidentInfo(id){
 const reason=maintenance(id),r=report(stations[id])
 const date=t=>new Date(t).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',dateStyle:'short',timeStyle:'medium'})
 const elapsed=ms=>{
  const m=Math.floor(ms/60000)
  return m<1?'menos de 1 min':(m>=1440?Math.floor(m/1440)+' d ':'')+(m>=60?Math.floor(m/60)%24+' h ':'')+m%60+' min'
 }
 const notes=[]
 if(reason){
  const start=started.get(id)
  notes.push('<b>En mantenimiento</b> · '+reason+'<br>Desde '+date(start)+' (hace '+elapsed(Date.now()-start)+').<br>Mediciones excluidas de indicadores, rankings y alertas personales.')
 }
 if(r.link===3)notes.push('<b>Sin información</b> · No hay reportes registrados. Inicio desconocido.')
 if(r.link===1||r.link===2){
  const last=Date.parse(r.at),cutoff=Date.parse('2026-12-28T15:00:00-03:00')
  const since=last+(r.link===2?121:31)*60000
  notes.push('<b>'+statusNames[r.link]+'</b> · Sin nuevos reportes desde '+date(last)+' (hace '+elapsed(cutoff-last)+').<br>Estado actual desde '+date(since)+' (hace '+elapsed(cutoff-since)+').<br>Al corte simulado del 28/12/2026 a las 15:00.')
 }
 if(!notes.length)return ''
 return '<div class="incident" style="padding:10px;border-radius:10px;background:#fcefd8;color:#713707;font-size:14px;line-height:1.5">'+notes.join('<hr>')+'</div>'
}
function refreshChecks(){
 syncIncidents()
 render();api().redraw()
}
function operation(s){
 const reason=maintenance(s.id)
 return '<td><span class="pill '+(reason?'warn':'')+'">'+(reason?'En mantenimiento':'En servicio')+'</span><small style="display:block;margin-top:5px">'+(reason|| (Object.keys(exceptions[s.id]||{}).length?'Criterios propios':'Criterios generales'))+'</small></td><td><div class="ops"><button onclick="toggleManual('+s.id+')">'+(manual.has(s.id)?'Finalizar manual':reason?'Mantener manualmente':'Poner en mantenimiento')+'</button><button onclick="editChecks('+s.id+')">Criterios</button><button onclick="openHistory('+s.id+')">Historial</button></div></td>'
}
function editChecks(id=-1){
 const s=stations[id],vars=s?sensors(s):bounds.map((_,v)=>v)
 const dialog=$('checks')
 dialog.innerHTML='<article><h2>Criterios de razonabilidad</h2><button aria-label="Cerrar" onclick="this.closest(\'dialog\').close()">×</button></article><b>'+(s?s.name:'Toda la red')+'</b><p>Un valor fuera del rango activa el mantenimiento automático hasta que vuelva al rango. El mantenimiento manual se finaliza por separado.</p>'+
 '<form id="ranges"><div class="rangeLine"><b>Variable</b><b>Mínimo</b><b>Máximo</b></div>'+vars.map(v=>{
  const m=measures[v],custom=exceptions[id]?.[v],pair=custom||bounds[v]
  return '<div class="rangeLine"><div><b>'+m.name+(v===0?' 24 h':'')+' ('+m.unit+')</b>'+(s?'<small>Actual · '+num(s.readings[v])+' '+m.unit+'</small><label><input type="checkbox" id="custom'+v+'" '+(custom?'checked':'')+'> Propio</label>':'')+'</div>'+pair.map((n,i)=>'<input required type="number" step="any" aria-label="'+m.name+(i?' máximo':' mínimo')+'" id="range'+v+i+'" value="'+n+'" '+(s&&!custom?'disabled':'')+'>').join('')+'</div>'
 }).join('')+'<small>'+(s?'Marcá Propio para reemplazar el rango general de esa variable. Desmarcalo para volver a heredarlo.':'Se respetan las excepciones por estación.')+' Valores simulados, sin validación oficial de ADA.</small><div id="impact" role="status"></div><button class="on" id="saveChecks">Guardar criterios</button></form>'
 function preview(){
  let draft=s?{}:[]
  for(const v of vars){
   const own=!s||$('custom'+v).checked
   const pair=[0,1].map(i=>{
    const el=$('range'+v+i)
    el.disabled=!own
    if(!own)el.value=bounds[v][i]
    return el.valueAsNumber
   })
   if(own)draft[v]=pair
   if(!pair.every(Number.isFinite)||pair[0]>=pair[1]){
    $('impact').textContent='Ingresá un mínimo menor que el máximo en '+measures[v].name+'.'
    $('saveChecks').disabled=true
    return
   }
  }
  const affected=(s?[s]:stations).filter(st=>issues(st,s?bounds:draft,s?draft:exceptions[st.id]).length)
  $('impact').textContent='Mantenimiento automático al guardar · '+(affected.length?affected.map(st=>st.name).join(', '):'Ninguna estación')
  $('saveChecks').disabled=false
  return draft
 }
 $('ranges').oninput=preview
 $('ranges').onsubmit=e=>{
  e.preventDefault()
  const draft=preview()
  if(!draft)return
  for(const v of vars){
   const prior=s?exceptions[id]?.[v]:bounds[v]
   if(String(prior)!==String(draft[v]))recordADA('Criterios',(s?s.name:'Red')+' · '+measures[v].name,prior?.join(' a ')||'General',draft[v]?.join(' a ')||'General')
  }
  if(s)exceptions[id]=draft
  else bounds=draft
  dialog.close();refreshChecks()
 }
 preview();dialog.showModal()
}
function ruleSummary(g){
 if(!g)return ''
 const m=measures[g.v],unit=' '+m.unit
 return '<div id="ruleSummary"><b>Alertas · '+m.name+' · '+periodName(g.hours)+' · '+(g.op==='gt'?'Mayor que':'Menor que')+'</b><div>'+[['Usuarios',g.users.size],['Promedio',num(g.mean)+unit],['Mínimo',num(Math.min(...g.values))+unit],['Máximo',num(Math.max(...g.values))+unit]].map(([k,n])=>'<span>'+k+'<strong>'+n+'</strong></span>').join('')+'</div><small>Umbrales personales · '+g.values.length+(g.values.length===1?' regla':' reglas')+'</small></div>'
}
