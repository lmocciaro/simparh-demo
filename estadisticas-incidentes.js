const dayMs=86400000
const localDay=t=>new Date(t-10800000).toISOString().slice(0,10)
const midnight=d=>Date.parse(d+'T00:00:00-03:00')
let chosenPeriod='30',customDates=[]
function mergeIntervals(pairs){
 const out=[]
 for(const [a,b] of pairs.sort((x,y)=>x[0]-y[0])){
  const last=out.at(-1)
  if(last&&a<=last[1])last[1]=Math.max(last[1],b)
  else out.push([a,b])
 }
 return out
}
function incidentTotals(events,from,to,now){
 const outages=[],links=[],auto=[]
 let manualCount=0,autoCount=0,missing=0
 for(const e of events){
  if(e.start==null){missing++;continue}
  const end=e.end??(e.snapshot?snapshotAt:now)
  if(e.start>=to||end<=from)continue
  const interval=[Math.max(e.start,from),Math.min(end,to)]
  if(e.type==='Mantenimiento manual')manualCount++
  else if(e.type==='Mantenimiento automático'){autoCount++;auto.push(interval)}
  else links.push(interval)
  if(e.type!=='Demora')outages.push(interval)
 }
 const down=mergeIntervals(outages).reduce((n,[a,b])=>n+b-a,0)
 const linkCount=mergeIntervals(links).length
 return {down,manualCount,autoCount,missing,linkCount,failures:linkCount+mergeIntervals(auto).length}
}
function incidentDashboard(tiles){
 const now=Date.now(),all=[...eventsByStation.values()].flat()
 const anchor=Math.max(snapshotAt,...all.filter(e=>!e.snapshot).map(e=>e.end??now))
 const last=localDay(anchor)
 const [a,b]=chosenPeriod==='custom'?customDates:[localDay(anchor-(Number(chosenPeriod)-1)*dayMs),last]
 const rows=stations.map(s=>({...s,...incidentTotals(eventsByStation.get(s.id)||[],midnight(a),midnight(b)+dayMs,now)}))
 const sum=k=>rows.reduce((n,s)=>n+s[k],0)
 const filters=`<form class="card incidentPeriod" onsubmit="event.preventDefault();customDates=[this.elements.begin.value,this.elements.finish.value];chosenPeriod='custom';render()">
 <label>Período<select id="incidentRange" onchange="if(this.value==='custom'){this.form.elements.begin.focus();return}chosenPeriod=this.value;render()">
 ${[1,7,30,90,'custom'].map(n=>'<option value="'+n+'" '+(chosenPeriod===String(n)?'selected':'')+'>'+(n==='custom'?'Personalizado':n===1?'Último día':'Últimos '+n+' días')+'</option>').join('')}</select></label>
 <label>Desde<input name="begin" type="date" required value="${a}" max="${b}" onchange="this.form.elements.finish.min=this.value;this.form.querySelector('select').value='custom'"></label>
 <label>Hasta<input name="finish" type="date" required min="${a}" value="${b}" onchange="this.form.elements.begin.max=this.value;this.form.querySelector('select').value='custom'"></label>
 <button class="primary">Aplicar</button></form>`
 const display=n=>n?durationText(n):'0 min'
 function plot(title,items,color){
  const max=Math.max(1,...items.map(item=>item.value))
  return '<div class="card incidentPlot"><h2>'+title+'</h2><div>'+ (items.map((item,i)=>{
   const tag=item.id==null?'div':'button'
   return '<'+tag+' class="incidentBar" '+(item.id==null?'':'onclick="openHistory('+item.id+')" title="Ver historial completo"')+'><span>'+(item.id==null?'':(i+1)+'. ')+item.name+'</span><b>'+item.text+'</b><i><em style="background:'+color+';width:'+100*item.value/max+'%"></em></i></'+tag+'>'
  }).join('')||'<p>Sin registros para este período.</p>')+'</div></div>'
 }
 function ranking(key,title,color){
  const items=rows.filter(s=>s[key]>0).sort((x,y)=>y[key]-x[key]||x.name.localeCompare(y.name,'es')).map(s=>({...s,value:s[key],text:key==='down'?display(s.down):s.failures}))
  return plot(title,items,color)
 }
 const types=['linkCount','autoCount','manualCount'].map((k,i)=>({name:['Incidentes de transmisión','Mantenimientos automáticos','Mantenimientos manuales'][i],value:sum(k),text:sum(k)}))
 return filters+'<article><small>Del '+a.split('-').reverse().join('/')+' al '+b.split('-').reverse().join('/')+' · Hora argentina · Períodos relativos al último registro disponible.</small><button onclick="render()">Actualizar</button></article>'+
 tiles([['Fallas',sum('failures'),'Transmisión y anomalías'],['Mantenimientos',sum('manualCount')+sum('autoCount'),'Manuales y automáticos'],['Fuera de servicio',display(sum('down')),'Tiempo sumado por estación']])+
 '<p class="note">Seleccioná una estación para consultar su historial completo.</p><div class="thresholdGrid">'+ranking('failures','Estaciones con más fallas','#01677b')+ranking('down','Mayor tiempo fuera de servicio','#91355a')+'</div>'+
 plot('Incidentes y mantenimientos por tipo',types,'#425c8c')+
 '<div class="card"><h2>Cómo se calculan los resultados</h2><p>Se incluyen eventos que coinciden con el período. Una demora seguida de pérdida de transmisión cuenta como una sola falla. Las anomalías simultáneas forman otra falla. El mantenimiento manual no suma fallas.</p><p>El tiempo fuera de servicio incluye pérdidas de transmisión y mantenimientos, sin duplicar intervalos superpuestos en una estación. Las demoras por sí solas no suman tiempo.</p><small>Transmisión simulada hasta el 28/12/2026 a las 15:00. Sin inicio conocido, se excluyen '+sum('missing')+' registros del historial.</small></div>'
}
