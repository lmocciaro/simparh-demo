const measures=[
 {name:'Lluvia',unit:'mm',min:0,defaultValue:30},
 {name:'Nivel',unit:'m',defaultValue:1.5},
 {name:'Temperatura',unit:'°C',defaultValue:25},
 {name:'Humedad',unit:'%',min:0,max:100,defaultValue:80},
 {name:'Viento',unit:'km/h',min:0,defaultValue:40}
]
// Inventario de ejemplo. Las variables admitidas por estación vendrán del catálogo de ADA.
function sensors(s){
 const ids=s.r===null?[1,2,3,4]:[0,1]
 if([0,2,3,4,6,10,12,16,22].includes(s.id))ids.push(2,3,4)
 if([1,5,14,18].includes(s.id))ids.push(2,3)
 return ids
}
function ruleText(a){
 const m=measures[a.v]
 return m.name+(a.v===0?' · '+a.hours+' h':'')+' · '+(a.op==='gt'?'Más de ':'Menos de ')+num(a.limit)+' '+m.unit
}
function num(x){return x.toLocaleString('es-AR',{maximumFractionDigits:2})}
function exampleRule(id,v,limit,op='gt',hours=24){
 return {id,v,limit,op,hours:v===0?hours:null,at:'2026-12-27T09:00:00-03:00'}
}
let currentGroup=null,byStation='',byVariable='',currentDeskId=0
function openStation(id,days=4,group=null){
 if(days===4||!$('deskStation').open)currentGroup=group
 currentDeskId=id
 const root=$('deskStation')
 api().station(id,2,{root,days,show:(_,name,body)=>{
  $('deskName').textContent=name
  $('deskDetails').innerHTML='<button class="historyLink" onclick="openHistory('+id+')">Historial de incidentes y mantenimientos →</button>'+ruleSummary(currentGroup)+(!tab&&!report(stations[id]).status?'<p class="pill">Actualizada · Sin problemas detectados</p>':'')+body
  if(!root.open){root.showModal();root.scrollTop=0}
 }})
}
$('deskStation').onclick=e=>{
 const k=e.target.closest('button')?.dataset.do
 if(k==='dismiss')$('deskStation').close()
 if(k?.startsWith('days'))openStation(currentDeskId,+k.slice(4),currentGroup)
 if(k==='stats'){
  $('deskStation').close();clearAlertFilters();byStation=String(currentDeskId);go(4)
 }
}
function reportAlerts(tiles){
 const groups=new Map(),users=new Set(),ids=new Set()
 let count=0
 for(const [user,p] of Object.entries(profiles))for(const a of p.alerts){
  if(byStation!==''&&a.id!==Number(byStation)||byVariable!==''&&a.v!==Number(byVariable))continue
  if(byPeriod&&byPeriod!==String(a.hours??'last')||byOperator&&a.op!==byOperator)continue
  const key=[a.id,a.v,a.op,a.hours].join('/')
  if(!groups.has(key))groups.set(key,{...a,users:new Set(),values:[]})
  const g=groups.get(key)
  g.users.add(user);g.values.push(a.limit)
  count++;users.add(user);ids.add(a.id)
 }
 const list=Array.from(groups.values()).sort((a,b)=>stations[a.id].name.localeCompare(stations[b.id].name,'es')||a.v-b.v||a.op.localeCompare(b.op)||a.hours-b.hours)
 const options=(values,current)=>values.map(a=>'<option value="'+a.id+'" '+(String(a.id)===current?'selected':'')+'>'+a.name+'</option>').join('')
 const periods=[]
 if(byVariable===''||byVariable==='0')for(const h of [1,3,6,12,24,48,72,168,720])periods.push({id:h,name:periodName(h)})
 if(byVariable!=='0')periods.push({id:'last',name:'Último valor'})
 const filters='<div class="card statFilter"><label>Estación<select id="statStation" onchange="byStation=this.value;render()"><option value="">Todas las estaciones</option>'+options([...stations].sort((a,b)=>a.name.localeCompare(b.name,'es')),byStation)+'</select></label><label>Variable<select id="statVar" onchange="byVariable=this.value;byPeriod=this.value>0?&quot;last&quot;:&quot;&quot;;render()"><option value="">Todas las variables</option>'+options(measures.map((m,id)=>({...m,id})),byVariable)+'</select></label><label>Período<select id="statPeriod" onchange="byPeriod=this.value;render()" '+(byVariable>0?'disabled':'')+'>'+(byVariable>0?'':'<option value="">Todos</option>')+options(periods,byPeriod)+'</select></label><label>Condición<select id="statOperator" onchange="byOperator=this.value;render()"><option value="">Ambas</option>'+options([{id:'gt',name:'Mayor que'},{id:'lt',name:'Menor que'}],byOperator)+'</select></label><button onclick="clearAlertFilters();render()">Limpiar</button></div>'
 const table=list.map(g=>{
  const m=measures[g.v],avg=meanRule(g)
  return '<tr data-group="'+[g.id,g.v,g.op,g.hours].join('-')+'"><td><button onclick="openStation('+g.id+')">'+stations[g.id].name+'</button></td><td>'+m.name+'<br><small>'+(g.hours?'Acumulado '+g.hours+' h':'Último valor')+'</small></td><td>'+(g.op==='gt'?'Mayor que':'Menor que')+'</td><td>'+g.users.size+'</td><td>'+g.values.length+'</td><td class="avg">'+num(avg)+' '+m.unit+'</td><td>'+num(Math.min(...g.values))+' a '+num(Math.max(...g.values))+' '+m.unit+'</td></tr>'
 }).join('')
 return filters+tiles([['Estaciones',ids.size,'Con reglas'],['Usuarios',users.size,'Perfiles distintos'],['Alertas',count,'Reglas guardadas']])+
 alertCharts(list)+
 '<div class="card"><h2>Umbrales por estación</h2><p>Promedio de los límites elegidos en las alertas, agrupados por variable, condición y período. Cada regla cuenta una vez.</p>'+
 (table?'<div class="scroll"><table id="ruleTable"><thead><tr><th>Estación</th><th>Variable</th><th>Condición</th><th>Usuarios</th><th>Reglas</th><th>Promedio</th><th>Mín. a máx.</th></tr></thead><tbody>'+table+'</tbody></table></div>':'<p class="empty">Sin alertas para esta selección. Podés crear una desde el celular.</p>')+
 '<small>Datos simulados de esta sesión. Los valores son preferencias personales y no representan umbrales oficiales de ADA.</small></div>'
}
