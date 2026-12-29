function weatherImpact(tiles){
 const scenarios=['Tormenta · Azul','Crecida · Junín','Tormenta · Tandil','Crecida · Salto']
 const offsets=[0,5,23,54],available=offsets.filter(x=>x<analytics.days)
 if(analytics.event>=available.length)analytics.event=0
 const e=analytics.event,day=localDay(snapshotAt-available[e]*dayMs)
 const samples=Array.from({length:13},(_,i)=>{
  const bell=j=>Math.exp(-((i-j)**2)/6)
  return [i+3,+(bell(4)*(e%2?8:28)).toFixed(1),+(1.16+bell(8)*(e%2?2.1:1)).toFixed(2),Math.round(63+bell(6)*(260+e*54))]
 })
 const visits=samples.reduce((a,x)=>a+x[3],0)
 const metrics=[['Lluvia · mm/h','#01677b'],['Nivel · m','#645095'],['Consultas','#aa3753']]
 exportRows.push(['Evento',scenarios[e],day],['Hora','Lluvia mm/h','Nivel m','Consultas'],...samples)
 const plots=metrics.map(([label,color],k)=>{
  const max=Math.max(...samples.map(x=>x[k+1]))
  return '<div class="row"><b>'+label+'</b><b id="readADA'+k+'"></b></div><svg viewBox="0 0 600 70" width="100%" aria-label="'+label+'"><polyline fill="none" stroke="'+color+'" stroke-width="3" points="'+samples.map((x,i)=>[6+49*i,64-x[k+1]/max*56].join(',')).join(' ')+'"/><path class="cursorADA" stroke="#102c41" stroke-dasharray="4 3" d="M300 0V70"/></svg>'
 }).join('')
 window.scrubADA=i=>{
  $('hourADA').textContent=samples[i][0]+':00'
  metrics.forEach((_,k)=>$('readADA'+k).textContent=num(samples[i][k+1]))
  document.querySelectorAll('.cursorADA').forEach(p=>p.setAttribute('d','M'+(6+49*i)+' 0V70'))
 }
 return '<article><select aria-label="Evento meteorológico" onchange="analytics.event=+this.value;render()">'+available.map((n,i)=>'<option value="'+i+'" '+(e===i?'selected':'')+'>'+scenarios[i]+' · '+localDay(snapshotAt-n*dayMs)+'</option>').join('')+'</select><small>Escenario de prueba independiente · 03 a 15 h</small></article>'+
 adaTiles(tiles,[['Consultas',num(visits),'+'+num(Math.round((visits/819-1)*100))+' % vs. 819 habituales'],['Usuarios activos',num(Math.round(visits*.65)),num(8+e)+' partidos'],['Alertas emitidas',num(Math.round(visits*.38)),num(12+e)+' estaciones con alta demanda']])+
 '<div class="card">'+plots+'<label>Hora seleccionada <b id="hourADA"></b><input aria-label="Hora del evento" type="range" min="0" max="12" value="6" oninput="scrubADA(+this.value)"></label><div class="row"><small>03:00</small><small>09:00</small><small>15:00</small></div></div>'
}
function updateFeed(){
 if(!$('activityFeed'))return
 const audit=analytics.page===5
 if(audit&&!analytics.admin)return
 const list=activityRows.filter(e=>(!audit||e.actor)&&(!analytics.kind||analytics.kind===e.area)&&e.at>=(e.sample?snapshotAt:Date.now())-analytics.days*dayMs&&[e.name,e.area,audit?e.actor:'',audit?e.before:'',audit||!e.actor||e.sample?e.after:''].join(' ').toLowerCase().includes(analytics.query.toLowerCase()))
 const headers=audit?['Fecha y hora','Origen','Responsable','Módulo','Acción','Anterior','Nuevo']:['Fecha y hora','Origen','Módulo','Actividad','Detalle']
 exportRows=[headers,...list.map(e=>[historyDate(e.at),e.sample?'Ejemplo':'Sesión',...(audit?[e.actor,e.area,e.name,e.before,e.after]:[e.area,e.name,e.actor&&!e.sample?'Cambio administrativo':e.after])])]
 $('activityFeed').innerHTML=list.length?'<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+exportRows.slice(1).map(row=>'<tr>'+row.map(v=>'<td>'+esc(v||'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'Sin coincidencias'
 $('activityTime').textContent=list.length+' registros · Actualizado '+new Date().toLocaleTimeString('es-AR')
}
function feedPanel(){
 const areas=[...new Set(activityRows.map(e=>e.area))]
 return '<div class="card"><div class="healthNav"><input style="flex:1;min-width:130px" placeholder="Buscar actividad" value="'+esc(analytics.query)+'" oninput="analytics.query=this.value;updateFeed()"><select aria-label="Módulo" onchange="analytics.kind=this.value;updateFeed()"><option value="">Todos los módulos</option>'+areas.map(a=>'<option '+(analytics.kind===a?'selected':'')+'>'+a+'</option>').join('')+'</select></div><small id="activityTime"></small><div id="activityFeed"></div></div>'
}
function showAnalytics(tiles){
 const a=analytics
 if(!a.admin&&a.page===5)a.page=4
 exportRows=[['Indicador','Detalle','Valor','Unidad']]
 const d=activityData()
 const body=[()=>activitySummary(tiles,d),()=>territoryView(d),()=>usageView(d),()=>communicationView(tiles,d),feedPanel,feedPanel,()=>weatherImpact(tiles)][a.page]()
 return '<div id="analytics"><article class="healthNav">'+sectionsADA.map((label,i)=>i===5&&!a.admin?'':'<button data-ada="'+i+'" class="'+(i===a.page?'primary':'')+'" onclick="analytics.page='+i+';analytics.query=analytics.kind=\'\';go(3)">'+label+'</button>').join('')+'</article>'+
 '<article class="healthNav"><select id="daysADA" aria-label="Período de analítica" onchange="analytics.days=+this.value;render()">'+[1,7,30,90].map(n=>'<option value="'+n+'" '+(a.days===n?'selected':'')+'>'+(n===1?'Último día':'Últimos '+n+' días')+'</option>').join('')+'</select><button id="exportADA" onclick="analyticsExport()">Exportar CSV</button><select aria-label="Simular permisos de analítica" onchange="analytics.admin=this.value===\'admin\';render()"><option value="admin">Vista administradora</option><option '+(!a.admin?'selected':'')+' value="reader">Vista sin auditoría</option></select></article>'+
 '<p class="note">'+([4,5].includes(a.page)?'Actualización automática · Ejemplos al corte y acciones locales de esta sesión. Permisos simulados.':'Datos agregados simulados · '+d.series.at(-1).day+' a '+d.series[0].day+' · Variaciones frente al período anterior.')+'</p>'+body+'</div>'
}
function initActivity(){
 clearInterval(activityTimer)
 if(tab!==3)return
 if($('hourADA'))scrubADA(6)
 if($('activityFeed')){updateFeed();activityTimer=setInterval(updateFeed,5000)}
}
