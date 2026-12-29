let alertStation=0
function alertForm(p,id=alertStation,index=-1){
 if(!parent.personalAccess()||p!==data().profile)return gatedAccess('alerts')
 const saved=p.alerts[index]
 const opts=stations.slice()
 if(!opts.length){show('alerts','Mis alertas','<p>No hay estaciones disponibles.</p>'+savedAlerts(p));return}
 if(!opts.some(s=>s.id===id))id=opts[0].id
 alertStation=id
 show('alerts','Mis alertas','<label>Estación<select id="where">'+opts.sort((a,b)=>a.name.localeCompare(b.name,'es')).map(s=>'<option value="'+s.id+'" '+(s.id===id?'selected':'')+'>'+s.name+'</option>').join('')+'</select></label>'+
 '<label>Variable<select id="variable"></select></label><label id="windowRow">Lluvia acumulada en<select id="hours">'+[1,3,6,12,24,48,72,168,720].map(h=>'<option value="'+h+'">'+(h>=168?h/24+' días':h+' h')+'</option>').join('')+'</select></label>'+
 '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label>Condición<select id="operator"><option value="gt">Mayor que</option><option value="lt">Menor que</option></select></label><label><span id="unit"></span><input style="display:block;width:100%;padding:12px;border:1px solid var(--line);border-radius:12px;color:inherit;background:var(--paper)" type="number" step="0.01" id="limit" required></label></div>'+
 '<small id="err" role="status"></small><button class="primary" id="saveRule">'+(saved?'Guardar cambios':'Guardar alerta')+'</button>'+(saved?btn('alerts','Cancelar edición'):'')+savedAlerts(p)+btn('notice','Ver notificaciones'))
 function variable(){
  const v=+$('variable').value,m=parent.measuresForDemo[v]
  $('windowRow').hidden=v!==0
  $('unit').textContent='Umbral ('+m.unit+')'
  $('limit').min=m.min??''
  $('limit').max=m.max??''
  $('limit').value=m.defaultValue
  $('err').textContent=''
 }
 function stationChange(){
  alertStation=+$('where').value
  $('variable').innerHTML=parent.sensors(stations[alertStation]).map(v=>'<option value="'+v+'">'+vars[v]+'</option>').join('')
  $('hours').value=24;variable()
 }
 $('where').onchange=stationChange
 $('variable').onchange=variable
 stationChange()
 if(saved){
  $('variable').value=saved.v;variable()
  $('hours').value=saved.hours||24;$('operator').value=saved.op;$('limit').value=saved.limit
 }
 $('saveRule').dataset.do='add'
 $('saveRule').onclick=()=>{
  if(!parent.personalAccess()||p!==data().profile)return gatedAccess('alerts')
  const id=+$('where').value,v=+$('variable').value,op=$('operator').value,limit=$('limit').valueAsNumber,hours=v===0?+$('hours').value:null
  if(!parent.sensors(stations[id]).includes(v)||!$('limit').checkValidity()||!Number.isFinite(limit)){
   $('err').textContent=v===3?'Ingresá un porcentaje de 0 a 100.':'Revisá el umbral. Usá hasta dos decimales y respetá la unidad.';return
  }
  if(p.alerts.some((a,i)=>index!==i&&a.id===id&&a.v===v&&a.op===op&&a.hours===hours&&a.limit===limit)){$('err').textContent='Esta alerta ya está guardada.';return}
  const rule={id,v,op,hours,limit,at:saved?.at||new Date().toISOString()}
  if(saved)p.alerts.splice(index,1)
  parent.recordADA('Alertas',stations[id].name,'',saved?'Regla modificada':'Regla creada',false);p.alerts.unshift(rule);parent.render();alertForm(p,id)
  $('err').style.color='var(--brand)';$('err').textContent=saved?'Cambios guardados':'Alerta guardada'
  $('saved').scrollIntoView({block:'nearest'})
 }
}
function savedAlerts(p){
 return '<h3 id="saved">Configuradas · '+p.alerts.length+'</h3>'+p.alerts.map((a,i)=>'<div class="box"><b>'+stations[a.id].name+'</b><p>'+parent.ruleText(a)+'</p>'+'<small data-pause="'+a.id+'">'+pauseLabel(a.id)+'</small>'+parent.published(a,'Creada · ')+btn('probe'+i,'Probar medición')+'<div class="actions">'+btn('edit'+i,'Editar')+btn('del'+i,'Eliminar')+'</div><small role="status" id="probeResult'+i+'"></small></div>').join('')
}
function pauseLabel(id){return parent.maintenance(id)?'Alerta pausada · Estación en mantenimiento':''}
function probe(p,i){
 const a=p.alerts[i],s=stations[a.id],t=parent.report(s)
 if(parent.maintenance(s.id)){$('probeResult'+i).textContent='Sin evaluación durante el mantenimiento.';return}
 const v=a.v===0?rain(s,0,a.hours):val(s,a.v,0),out=$('probeResult'+i)
 if(!t.at||v==null){out.textContent='Sin medición disponible.';return}
 if(a.v===0&&a.op==='lt'&&s.partial){out.textContent='Acumulado parcial. No se puede confirmar un valor inferior.';return}
 const actual=fmt(v)+' '+units[a.v]
 if(!(a.op==='gt'?v>a.limit:v<a.limit)){out.textContent='Medición de prueba: '+actual+'. No cumple la condición.';return}
 const msg=s.name+' · '+parent.ruleText(a)+'. Medición: '+actual+'.'+(s.partial&&a.v===0?' Acumulado parcial.':'')
 if(!p.inbox.some(x=>x.msg===msg))p.inbox.unshift({msg,at:new Date().toISOString(),reading:t})
 refresh();run('notice')
}
