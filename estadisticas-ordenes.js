let otFilter
function sampleOrders(){
 otFilter={site:'',tech:'',range:'30',group:'site'}
 return [83,74,66,53,45,38,31,28,26,24,22,21,17,16,14,12,11,9,7,6,5,4,3,2,1,0].map((days,i)=>{
  const tech=['Lucía Pérez','Diego López','Ana Vera','Martín Díaz'][i%4]
  const at=snapshotAt-days*dayMs-5*3600000
  const status=i<23?'Cerrada':i===25?'Asignada':'En curso'
  const log=[{tech,status:'Asignada',at,note:'Inspección programada',photos:[]}]
  if(status!=='Asignada')log.push({tech,status,at:Math.min(snapshotAt,at+(2+i*7%43)*3600000),note:status==='Cerrada'?'Funcionamiento verificado':'Diagnóstico en curso',photos:[]})
  return {number:i+1,id:[0,1,4,2,0,3,6,1,4][i%9],tech,status,reason:['Revisión de enlace','Calibración de nivel','Control de alimentación'][i%3],priority:i%3?'Normal':'Alta',parts:'',log}
 })
}
function otSummary(list){
 const closed=list.filter(o=>o.status==='Cerrada')
 return {count:list.length,closed:closed.length,open:list.length-closed.length,time:closed.length?closed.reduce((n,o)=>n+o.log.at(-1).at-o.log[0].at,0)/closed.length:null}
}
function otStats(tiles){
 const f=otFilter
 const anchor=Math.max(snapshotAt,...orders.map(o=>o.log.at(-1).at))
 const all=f.range==='all'
 const a=f.range==='custom'?f.a:localDay(all?Math.min(...orders.map(o=>o.log[0].at),anchor):anchor-(+f.range-1)*dayMs)
 const b=f.range==='custom'?f.b:localDay(anchor)
 const list=orders.filter(o=>(!f.site||o.id===+f.site)&&(!f.tech||o.tech===f.tech)&&localDay(o.log[0].at)>=a&&localDay(o.log[0].at)<=b)
 const t=otSummary(list)

 const elapsed=n=>n==null?'Sin cierres':durationText(n)
 const options=(entries,k)=>entries.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(v)===f[k]?'selected':'')+'>'+esc(n)+'</option>').join('')
 const techs=[...new Set(orders.map(o=>o.tech))].sort((a,b)=>a.localeCompare(b,'es'))
 const controls=`<form id="otFilters" class="card incidentPeriod" onsubmit="event.preventDefault();otFilter.a=this.elements.begin.value;otFilter.b=this.elements.finish.value;otFilter.range='custom';render()">
 <label>Estación<select name="site" onchange="otFilter.site=this.value;render()"><option value="">Todas</option>${options([...stations].sort((x,y)=>x.name.localeCompare(y.name,'es')).map(s=>[s.id,s.name]),'site')}</select></label>
 <label>Técnico<select name="tech" onchange="otFilter.tech=this.value;render()"><option value="">Todos</option>${options(techs.map(n=>[n,n]),'tech')}</select></label>
 <label>Período de apertura<select name="period" onchange="if(this.value==='custom'){this.form.elements.begin.focus();return}otFilter.range=this.value;render()">${options([[7,'7 días'],[30,'30 días'],[90,'90 días'],['all','Todo el historial'],['custom','Personalizado']],'range')}</select></label>
 <label>Desde<input name="begin" type="date" required value="${a}" onchange="this.form.elements.finish.min=this.value;this.form.elements.period.value='custom'"></label>
 <label>Hasta<input name="finish" type="date" required value="${b}" min="${a}" onchange="this.form.elements.period.value='custom'"></label>
 <button class="primary">Aplicar</button><button type="button" onclick="otFilter={site:'',tech:'',range:'30',group:'site'};render()">Limpiar</button></form>`
 const groups=new Map()
 for(const o of list){
  const label=f.group==='site'?stations[o.id].name:f.group==='tech'?o.tech:localDay(o.log[0].at).slice(0,7)
  if(!groups.has(label))groups.set(label,[])
  groups.get(label).push(o)
 }
 const data=[...groups].map(([name,items])=>({name,...otSummary(items)}))
 function chart(key,title,color,fmt){
  const rows=data.slice().sort((x,y)=>f.group==='month'?x.name.localeCompare(y.name):(y[key]??-1)-(x[key]??-1))
  const max=Math.max(1,...rows.map(x=>x[key]))
  return '<div class="card incidentPlot"><h2>'+title+'</h2><div>'+rows.map(x=>'<div class="incidentBar"><span>'+esc(x.name)+(key==='time'?' · '+x.closed+' cerr.':'')+'</span><b>'+fmt(x[key])+'</b><i><em style="background:'+color+';width:'+100*x[key]/max+'%"></em></i></div>').join('')+'</div></div>'
 }
 return controls+'<p class="note">Aperturas del '+a.split('-').reverse().join('/')+' al '+b.split('-').reverse().join('/')+' inclusive · Responsable más reciente · Los períodos terminan en la última actividad registrada.</p>'+
 (!list.length?'<div class="card">Sin órdenes para esta selección.</div>':
 '<div id="otTotals">'+tiles([['Órdenes',t.count,t.closed+' cerradas · '+(t.count-t.closed)+' abiertas'],['Porcentaje de cierre',pct(100*t.closed/t.count),'Sobre las órdenes seleccionadas'],['Resolución media',elapsed(t.time),'Desde la apertura hasta el cierre']])+'</div>'+
 `<article><h2>Comparar por</h2><select id="otGroup" aria-label="Agrupar por" onchange="otFilter.group=this.value;render()">${options([['site','Estación'],['tech','Técnico'],['month','Mes de apertura']],'group')}</select></article>
 <div class="thresholdGrid">${chart('count','Cantidad de órdenes','#01677b',num)}${chart('open','Órdenes abiertas','#624086',num)}${chart('time','Resolución media','#97345d',elapsed)}${chart('closed','Órdenes cerradas','#17634e',num)}</div>
 <div class="card"><h2>Detalle de órdenes</h2><small>Solo las cerradas aportan tiempo de resolución. Datos simulados de la sesión.</small><div class="scroll"><table id="otTable"><thead><tr><th>Orden</th><th>Estación</th><th>Técnico</th><th>Apertura</th><th>Estado</th><th>Resolución</th></tr></thead><tbody>${list.slice().reverse().map(o=>'<tr><td><button onclick="editOrder('+o.number+')">OT '+o.number+'</button></td><td>'+stations[o.id].name+'</td><td>'+esc(o.tech)+'</td><td>'+historyDate(o.log[0].at)+'</td><td>'+o.status+'</td><td>'+elapsed(otSummary([o]).time)+'</td></tr>').join('')}</tbody></table></div></div>`)
}
