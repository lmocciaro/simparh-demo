let orderStation=''
function orderPanel(){
 const list=orders.filter(o=>orderStation===''||o.id===+orderStation)
 return `<article><select aria-label="Estación de trabajo" onchange="orderStation=this.value;render()"><option value="">Todas las estaciones</option>${stations.map(s=>'<option value="'+s.id+'" '+(orderStation===String(s.id)?'selected':'')+'>'+s.name+'</option>').join('')}</select><button class="primary" onclick="editOrder()">Nueva orden</button></article>
 <div class="card"><h2>${list.length} órdenes · ${list.filter(o=>o.status!=='Cerrada').length} abiertas</h2><small>Los cambios y fotos se conservan solo en esta sesión de la demo.</small></div>`+
 (list.slice().reverse().map(o=>`<div class="card"><div class="row"><h2>OT ${o.number} · ${stations[o.id].name}</h2><span class="pill">${o.status}</span></div><p>${esc(o.reason)}</p><small>Prioridad ${o.priority} · ${esc(o.tech)} · ${historyDate(o.log.at(-1).at)}</small><div class="healthNav"><button onclick="openHistory(${o.id})">Historial</button><button onclick="editOrder(${o.number})">Ver orden</button></div></div>`).join('')||'<p>Creá una orden aquí, desde una anomalía o desde el historial de incidentes.</p>')
}
function editOrder(number=0,source=null){
 const old=orders[number-1],id=old?.id??source?.id??(Number(orderStation)||0),closed=old?.status==='Cerrada'
 const dialog=$('ticket')
 const options=(list,value)=>list.map(n=>'<option '+(n===value?'selected':'')+'>'+n+'</option>').join('')
 dialog.innerHTML=`<div class="row"><h2>${old?'Orden '+number:'Nueva orden de trabajo'}</h2><button aria-label="Cerrar orden" onclick="this.closest('dialog').close()">×</button></div>
 <form id="ticketForm"><fieldset ${closed?'disabled':''}>
 <label>Estación<select name="site" ${old||source?'disabled':''}>${stations.map(s=>'<option value="'+s.id+'" '+(s.id===id?'selected':'')+'>'+s.name+'</option>').join('')}</select></label>
 <label>Motivo<input required pattern=".*\\S.*" name="reason" value="${esc(old?.reason??source?.reason??'')}" ${old?'readonly':''}></label>
 <label>Técnico responsable<input required pattern=".*\\S.*" name="tech" value="${esc(old?.tech||'')}"></label>
 <div class="healthNav"><label>Prioridad<select name="priority">${options(['Normal','Alta','Urgente'],old?.priority)}</select></label>
 <label>Estado<select name="stage">${options(old?['Asignada','En curso','Cerrada']:['Asignada','En curso'],old?.status)}</select></label></div>
 <label>Repuestos<input name="parts" value="${esc(old?.parts||'')}"></label>

 ${closed?'':'<label>Intervención · obligatoria al cerrar<textarea name="note"></textarea></label><label>Fotos · solo en este navegador<input type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp"></label>'}
 ${!old?'<label class="hold"><input type="checkbox" name="hold"> Poner en mantenimiento hasta cerrar la orden</label>':old.hold&&!closed?'<small>La orden mantiene a la estación en mantenimiento hasta el cierre. Otros motivos siguen vigentes.</small>':''}
 </fieldset>${closed?'':'<button class="primary">Guardar orden</button>'}</form>
 ${old?'<h2>Intervenciones</h2>'+old.log.slice().reverse().map(entry=>'<div class="logItem"><b>'+entry.status+' · '+esc(entry.tech)+'</b><br><small>'+historyDate(entry.at)+'</small><p>'+esc(entry.note)+'</p>'+entry.photos.map(url=>'<img width="135" alt="Foto de intervención" src="'+url+'">').join('')+'</div>').join(''):''}`
 $('ticketForm').onsubmit=e=>{
  e.preventDefault()
  const f=e.target.elements,status=f.stage.value,note=f.note.value.trim()
  if(status==='Cerrada'&&!note){f.note.setCustomValidity('Describí la intervención antes del cierre.');f.note.reportValidity();f.note.oninput=f.stage.onchange=()=>f.note.setCustomValidity('');return}
  const o=old||{number:orders.length+1,id:+f.site.value,reason:f.reason.value.trim(),hold:f.hold.checked,key:source?.key,log:[]}
  const prior=old?old.status+" · "+old.tech+" · "+old.priority:"Sin asignar"
  Object.assign(o,{tech:f.tech.value.trim(),priority:f.priority.value,status,parts:f.parts.value.trim()})
  o.log.push({at:Date.now(),note,status,tech:o.tech,photos:Array.from(f.photos.files).filter(file=>['image/jpeg','image/png','image/webp'].includes(file.type)).map(file=>URL.createObjectURL(file))})
  if(!old)orders.push(o)
  recordADA('Órdenes','OT '+o.number+' · '+stations[o.id].name,prior,status+' · '+o.tech+' · '+o.priority)
  dialog.close();$('historyLog').close();$('deskStation').close()
  orderStation='';healthView=tab===6&&healthView===3?3:2;tab=6;syncIncidents();go(6);api().redraw()
 }
 dialog.showModal();dialog.scrollTop=0
}
function workHolds(id){
 return orders.filter(o=>o.id===id&&o.status!=='Cerrada'&&o.hold).map(o=>'OT '+o.number+' · '+o.reason)
}
function historyOrders(id,events){
 return orders.filter(o=>o.id===id).map(o=>'<button onclick="editOrder('+o.number+')">OT '+o.number+' · '+o.status+' · '+esc(o.reason)+'</button>').join('')
}
