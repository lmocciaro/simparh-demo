function userCard(id){
 const account=accounts.find(a=>a.id===id),p=profiles[id],dialog=$('userCard')
 if(!account||!p)return
 const stationLink=i=>'<button class="userStation" onclick="openStation('+i+')">'+esc(stations[i].name)+' ↗</button>'
 $('cardUserName').textContent=account.name||'Cuenta sin nombre'
 const groups=new Map()
 for(const a of p.alerts){
  if(!groups.has(a.id))groups.set(a.id,[])
  groups.get(a.id).push(a)
 }
 $('userContents').innerHTML=`<div class="logItem"><b>${esc(account.email)}</b><p>${esc(account.town)} · ${account.other?'Jurisdicción':'Partido'} de ${esc(account.district)}</p><small>Alta · ${historyDate(account.at)} · Hora argentina</small></div>
 <h2>Estaciones favoritas · ${p.fav.length}</h2><div class="healthNav">${p.fav.map(stationLink).join('')||'<p>Sin estaciones favoritas.</p>'}</div>
 <h2>Alertas configuradas · ${p.alerts.length}</h2>
 ${Array.from(groups,([i,rules])=>'<div class="logItem"><div class="row">'+stationLink(i)+'<span class="pill '+(maintenance(i)?'warn':'')+'">'+(maintenance(i)?'Pausadas · mantenimiento':'Activas')+'</span></div>'+rules.map(a=>'<div class="userRule"><b>'+measures[a.v].name+' · '+periodName(a.hours)+'</b><span>'+(a.op==='gt'?'Mayor que ':'Menor que ')+num(a.limit)+' '+measures[a.v].unit+'</span></div>').join('')+'</div>').join('')||'<p>Sin alertas configuradas.</p>'}`
 if(!dialog.open){dialog.showModal();dialog.scrollTop=0}
 dialog.dataset.user=id
}
function geoKey(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase()}
function territoryKey(a,type){
 return JSON.stringify([!!a.other,geoKey(a.district),type==='town'?geoKey(a.town):''])
}
function audienceOptions(keep=false){
 const previous=new Set(keep?Array.from(document.querySelectorAll('#place input:checked'),el=>el.value):[])
 const type=$('audience').value
 $('placeField').hidden=type==='all'
 $('placeField').style.display=type==='all'?'none':'grid'
 $('placeType').textContent=type==='town'?'Localidades y sus partidos o jurisdicciones':'Partidos'
 const choices=new Map()
 for(const a of accounts){
  if(type==='district'&&a.other)continue
  const label=type==='town'?a.town+' · '+a.district+(a.other?' (otra jurisdicción)':''):a.district
  choices.set(territoryKey(a,type),label)
 }
 $('place').innerHTML=[...choices].sort((a,b)=>a[1].localeCompare(b[1],'es')).map(([key,label])=>'<label><input type="checkbox" value="'+esc(key)+'" '+(previous.has(key)?'checked':'')+'>'+esc(label)+'</label>').join('')
 $('findPlace').value=''
 searchPlaces()
 audiencePreview()
}
function searchPlaces(){
 const term=geoKey($('findPlace').value)
 let total=0
 for(const label of $('place').children){
  label.hidden=!geoKey(label.textContent).includes(term)
  if(!label.hidden)total++
 }
 $('noChoice').hidden=total>0
}
function checkVisible(value){
 for(const el of $('place').querySelectorAll('input'))if(!value||!el.parentElement.hidden)el.checked=value
 audiencePreview()
}
function audiencePreview(){
 const type=$('audience').value,selected=[...$('place').querySelectorAll('input:checked')]
 const keys=new Set(selected.map(el=>el.value))
 const ids=accounts.filter(a=>type==='all'||keys.has(territoryKey(a,type))).map(a=>a.id)
 const label=type==='all'?'Todos':(type==='district'?'Partidos · ':'Localidades · ')+selected.map(el=>el.parentElement.textContent).join(' / ')
 $('reach').textContent=ids.length?label+' · '+ids.length+(ids.length===1?' cuenta registrada':' cuentas registradas')+(type==='all'?' y visitantes':''):'Elegí una o más zonas con cuentas registradas.'
 $('postNews').disabled=!ids.length
 return {ids,label,type}
}
function publish(e){
 e.preventDefault()
 const title=$('subject').value.trim(),body=$('message').value.trim(),audience=audiencePreview()
 if(!title||!body||!audience.ids.length)return
 recordADA('Comunicados',title,'Borrador','Publicado · '+audience.label)
 news.unshift({title,body,reads:new Map(),at:new Date().toISOString(),...audience})
 api().redraw();go(2)
}
function openDraft(){
 $('editor').innerHTML=`<form class="card" onsubmit="publish(event)"><h2>Nuevo comunicado</h2>
 <label>Título<input id="subject" required maxlength="85" value="Mantenimiento de la red"></label>
 <label>Mensaje<textarea id="message" required maxlength="400">Hoy se realizarán tareas de mantenimiento en la estación Azul. Los datos podrían llegar con demora.</textarea></label>
 <label>Notificar a<select id="audience" onchange="audienceOptions()"><option value="all">Todos</option><option value="district">Por partido</option><option value="town">Por localidad</option></select></label>
 <fieldset id="placeField"><legend id="placeType"></legend><input type="search" placeholder="Buscar destino" id="findPlace" aria-label="Buscar destino" oninput="searchPlaces()"><div class="healthNav"><button type="button" onclick="checkVisible(true)">Seleccionar visibles</button><button type="button" onclick="checkVisible(false)">Limpiar selección</button></div><div id="place" onchange="audiencePreview()"></div><small id="noChoice">Sin coincidencias.</small></fieldset>
 <b id="reach" role="status"></b><small>Se usa la residencia declarada al registrarse. Todas las publicaciones siguen disponibles en el archivo público. Solo se simulan notificaciones internas.</small>
 <div class="row"><button type="button" onclick="go(2)">Cancelar</button><button class="primary" id="postNews">Publicar en la demo</button></div></form>`
 audienceOptions()
}
function personalNews(){return news.filter(n=>!n.type||n.type==='all'||n.ids.includes(who))}


function newsCounts(n){
 const received=n.ids.length,read=n.reads.size
 return '<div class="delivery"><span>Recibieron <b>'+received+'</b></span><span>Leyeron <b>'+read+'</b></span><span>Lectura <b>'+pct(received?read*100/received:0)+'</b></span><progress aria-label="Cuentas que leyeron" value="'+read+'" max="'+(received||1)+'"></progress></div>'
}
function markNewsRead(n){
 if(!news.includes(n)||!n.ids.includes(who)||n.reads.has(who))return
 n.reads.set(who,Date.now())
 if($('receipt').open&&currentReceipt===n)renderReceipt()
 const box=$('delivery'+news.indexOf(n))
 if(box)box.innerHTML=newsCounts(n)
}

let currentReceipt,receiptFilter
function openReceipt(i){
 currentReceipt=news[i]
 receiptFilter='all'
 $('receiptTitle').textContent=currentReceipt.title
 $('receiptInfo').innerHTML=published(currentReceipt)+'<p>'+esc(currentReceipt.label||'Todos')+'</p><p>'+esc(currentReceipt.body)+'</p>'
 $('receiptQuery').value=''
 renderReceipt()
 $('receipt').showModal()
 $('receipt').scrollTop=0
}
function renderReceipt(){
 const n=currentReceipt,read=n.reads.size,total=n.ids.length
 const filters=[['all','Recibieron',total],['read','Leyeron',read],['pending','Sin leer',total-read]]
 $('receiptFilters').innerHTML=filters.map(([key,title,count])=>'<button data-filter="'+key+'" aria-pressed="'+(key===receiptFilter)+'" class="'+(key===receiptFilter?'primary':'')+'">'+title+' · '+count+'</button>').join('')
 const term=geoKey($('receiptQuery').value)
 const matches=accounts.filter(a=>n.ids.includes(a.id)&&(receiptFilter==='all'||n.reads.has(a.id)===(receiptFilter==='read'))&&geoKey([a.name,a.email,a.district,a.town].join(' ')).includes(term))
 matches.sort((a,b)=>(n.reads.get(b.id)||0)-(n.reads.get(a.id)||0)||a.email.localeCompare(b.email,'es'))
 $('receiptRows').innerHTML=matches.length?'<div class="scroll"><table><thead><tr><th>Destinatario</th><th>Localidad</th><th>Estado</th><th>Primera lectura</th></tr></thead><tbody>'+matches.map(a=>{
  const at=n.reads.get(a.id)
  return '<tr><td><b>'+esc(a.name||'Sin nombre')+'</b><br><small>'+esc(a.email)+'</small></td><td>'+esc(a.town)+'<br><small>'+esc(a.district)+'</small></td><td><span class="pill '+(at?'':'warn')+'">'+(at?'Leído':'Sin leer')+'</span></td><td>'+(at?historyDate(at):'—')+'</td></tr>'
 }).join('')+'</tbody></table></div>':'<p>Sin destinatarios para este filtro.</p>'
}
$('receiptFilters').onclick=e=>{
 const key=e.target.dataset.filter
 if(key){receiptFilter=key;renderReceipt();$('receiptFilters').querySelector('[aria-pressed=true]').focus()}
}
