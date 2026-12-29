const sectionsADA=['Resumen','Territorio','Uso','Comunicaciones','Bitácora','Auditoría','Eventos']
let analytics,activityRows,exportRows,activityTimer
function resetAnalytics(){
 clearInterval(activityTimer)
 analytics={page:0,days:30,layer:0,admin:true,query:'',kind:'',event:0}
 activityRows=[]
 const samples=[
 ['Comunicados','Aviso de lluvias','Borrador','Publicado'],
 ['Estaciones','Azul · calibración','En servicio','En mantenimiento'],
 ['Permisos','Gestión de contenidos','Lectura','Edición'],
 ['Criterios','Junín · lluvia 24 h','300 mm','250 mm'],
 ['Órdenes','OT 25','Asignada','En curso'],
 ['Alertas','Avisos agrupados','0','128 entregados'],
 ['Registro','Tandil','', 'Nuevas altas · 12'],
 ['Estaciones','Azul · calibración','En mantenimiento','En servicio'],
 ['Comunicados','Actualización de aviso','Versión 1','Versión 2']]
 samples.forEach(([area,name,before,after],i)=>activityRows.unshift({area,name,before,after,actor:i===5||i===6?'':'Laura',at:snapshotAt-(9-i)*7200000,sample:true}))
}
function withdrawADA(i){recordADA('Comunicados',news[i].title,'Publicado','Retirado');news.splice(i,1)}
function recordADA(area,name,before,after,admin=true){
 activityRows.unshift({area,name,before,after,actor:admin?'Laura':'',at:Date.now()})
 if(tab===3&&[4,5].includes(analytics.page))updateFeed()
}
function analyticsExport(){
 if(analytics.page===5&&!analytics.admin)return
 const safe=v=>{const s=String(v??'');return '"'+(/^[=+@\-\t\r]/.test(s.trimStart())?"'":'')+s.replaceAll('"','""')+'"'}
 const text=exportRows.map(row=>row.map(safe).join(';')).join('\r\n')
 const a=document.createElement('a')
 a.download='SIMPARH-'+sectionsADA[analytics.page]+'-'+analytics.days+'d.csv'
 a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 recordADA('Exportaciones',sectionsADA[analytics.page],'','CSV')
}
function adaBars(title,items,color='#006e80',suffix=''){
 const max=Math.max(1,...items.map(x=>x[1]))
 return '<div class="card incidentPlot"><h2>'+title+'</h2><div>'+items.map(([label,v])=>{
  exportRows.push([title,label,v,suffix])
  return '<div class="incidentBar"><span>'+esc(label)+'</span><b>'+num(v)+suffix+'</b><i><em style="background:'+color+';width:'+100*v/max+'%"></em></i></div>'
 }).join('')+'</div></div>'
}
function adaTiles(tiles,items){
 items.forEach(([k,v,label])=>exportRows.push([k,label,v]))
 return tiles(items)
}
function activityData(){
 const series=Array.from({length:180},(_,i)=>{
  const event=[1,5,23,54].includes(i)
  const visits=Math.round((1280+380*Math.cos(i*.72)+i%4*114)*(event?2.7:1))
  return {visits,users:Math.round(visits*.61),joins:Math.round(visits*.018),sent:Math.round(visits*(event?1.3:.27)),day:localDay(snapshotAt-dayMs*i)}
 })
 const n=analytics.days
 const sum=(key,start=0,len=n)=>series.slice(start,start+len).reduce((a,d)=>a+d[key],0)
 const trend=k=>{const delta=Math.round(100*(sum(k)/sum(k,n)-1));return (delta>0?'+':'')+delta+' % vs. período anterior'}
 const split=(total,weights)=>{const w=weights.reduce((a,b)=>a+b,0);let prev=0,acc=0;return weights.map(v=>{acc+=v;const next=Math.round(total*acc/w),res=next-prev;prev=next;return res})}
 const visits=sum('visits'),sent=sum('sent')
 const counts=split(visits,stations.map(s=>5+(13*s.id+n)%27))
 const pop=split(12430,stations.map(s=>4+(s.id*41)%19))
 const rules=split(3248,stations.map(s=>3+(s.id*13)%16))
 const alerts=split(sent,stations.map(s=>5+(s.id*17+n)%27))
 const areas=stations.map((s,i)=>({...s,values:[pop[i],counts[i],rules[i],alerts[i],counts[i]]}))
 return {series:series.slice(0,n),sum,trend,split,visits,sent,areas}
}
function activitySummary(tiles,d){
 const {sum,trend,series,visits,sent}=d
 const active=n=>Math.round(sum('users',0,n)/Math.sqrt(n))
 return adaTiles(tiles,[['Registrados','12.860','Al corte · 430 de otras jurisdicciones'],['Nuevas altas',num(sum('joins')),trend('joins')],['Consultas',num(visits),trend('visits')],['Activos hoy',num(active(1)),'Últimos 7 días · '+num(active(7))],['Activos en 30 días',num(active(30)),'Conectados al corte · 184'],['Tiempo medio',num(+(5+visits/analytics.days/1000).toFixed(1))+' min','Por sesión'],['Alertas configuradas','3.248','Al corte'],['Avisos emitidos',num(sent),trend('sent')],['Comunicados',num(Math.ceil(analytics.days/4)),'Publicaciones del período']])+
 '<div class="thresholdGrid">'+adaBars('Consultas por día',series.map(x=>[x.day,x.visits]))+adaBars('Altas por día',series.map(x=>[x.day,x.joins]),'#54468b')+'</div>'+
 '<div class="card"><h2>Esta sesión de prueba</h2><p>'+orders.length+' órdenes · '+news.length+' comunicados · '+Object.values(profiles).flatMap(p=>p.alerts).length+' alertas configuradas</p></div>'
}
const territoryLayers=['Usuarios por localidad al corte','Consultas por estación','Alertas configuradas al corte','Avisos emitidos','Mapa de calor de consultas']
function territoryView(d){
 const k=analytics.layer,rows=d.areas.slice().sort((a,b)=>b.values[k]-a.values[k])
 const max=rows[0].values[k]
 mapRules=new Map(rows.map(s=>{
  const v=s.values[k]
  return [s.id,{label:v>999?num(+(v/1000).toFixed(1))+'k':num(v),color:['#137378','#16619b','#703b83','#a62750'][Math.min(3,Math.floor(4*v/max))],title:s.name+' · '+num(v),intensity:v/max}]
 }))
 const parties=new Map()
 rows.forEach(s=>parties.set(s.partido,(parties.get(s.partido)||0)+s.values[k]))
 return '<article><select aria-label="Capa territorial" onchange="analytics.layer=+this.value;render()">'+territoryLayers.map((l,i)=>'<option value="'+i+'" '+(k===i?'selected':'')+'>'+l+'</option>').join('')+'</select><small>Totales agregados · Sin ubicación personal</small></article>'+
 '<div class="card geom" id="territoryAtlas"><div class="atlas"><canvas id="land0"></canvas><div id="marks0"></div><div class="zooms"><button onclick="zoomMap(1.5)">+</button><button onclick="zoomMap(.667)">−</button><button onclick="resetMaps()">⌂</button></div></div><div class="legend">Menor ● Turquesa · Azul · Violeta · Bordó ● Mayor · k = miles · Natural Earth</div></div>'+
 '<div class="thresholdGrid">'+adaBars(territoryLayers[k],rows.map(s=>[s.name,s.values[k]]))+adaBars('Por partido'+(k===0?' y otras jurisdicciones':''),[...parties,...(k===0?[['Otras jurisdicciones',430]]:[])].sort((a,b)=>b[1]-a[1]),'#60478a')+'</div>'
}
function usageView(d){
 const dist=(title,labels,weights,total=d.visits)=>{const vals=d.split(total,weights);return adaBars(title,labels.map((l,i)=>[l,vals[i]]))}
 const days=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'].map((l,i)=>[l,d.series.filter(x=>new Date(x.day).getUTCDay()===i).reduce((n,x)=>n+x.visits,0)])
 return '<div class="thresholdGrid">'+dist('Variables',measures.map(m=>m.name),[47,28,12,5,8])+dist('Períodos consultados',['1 h','6 h','24 h','72 h','Semana','Mes'],[8,15,47,12,10,8])+adaBars('Consultas por día de semana',days)+dist('Consultas por hora',Array.from({length:24},(_,i)=>i+' h'),Array.from({length:24},(_,i)=>i<6?2:i<10?16:i<18?10:7))+dist('Secciones',['Mapa','Ranking','Favoritos','Alertas','Novedades'],[50,20,12,10,8])+dist('Dispositivos',['Android','iOS','Web'],[56,19,25])+dist('Descargas',['CSV','PDF','Imagen'],[40,35,25],Math.round(d.visits*.04))+adaBars('Frecuencia de regreso', [['En 1 día',38],['En 7 días',68],['En 30 días',81]],'#60478a',' %')+adaBars('Favoritos al corte',d.areas.map(s=>[s.name,Math.round(s.values[0]*.36)]).sort((a,b)=>b[1]-a[1]))+'</div>'
}
function communicationView(tiles,d){
 const delivered=Math.round(d.sent*.96),opened=Math.round(delivered*.73)
 const counts=d.split(d.sent,[60,22,10,4,4])
 return adaTiles(tiles,[['Enviados',num(d.sent),d.trend('sent')],['Entregados',num(delivered),'96 % de los envíos'],['Abiertos',num(opened),pct(100*opened/delivered)+' de entregados']])+
 '<div class="thresholdGrid">'+adaBars('Avisos por variable',measures.map((m,i)=>[m.name,counts[i]]))+adaBars('Preferencias de canal',[['Push',64],['Correo',22],['Centro interno',14]],'#60478a',' %')+adaBars('Comunicados más leídos',['Reporte de lluvias','Estado de la red','Niveles en la cuenca','Mantenimiento programado'].slice(0,Math.ceil(analytics.days/4)).map((l,i)=>[l,Math.round(d.visits/(10+i*4))]))+adaBars('Avisos por estación',d.areas.map(s=>[s.name,s.values[3]]).sort((a,b)=>b[1]-a[1]))+adaBars('Suscripciones por región al corte',[['Norte',1280],['Centro',1730],['Sur',910],['Costa',788]])+adaBars('Altas y bajas por día',d.series.flatMap(x=>[[x.day+' · Altas',x.joins*2],[x.day+' · Bajas',Math.ceil(x.joins/4)]]))+'</div>'
}
