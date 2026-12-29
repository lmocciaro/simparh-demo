let healthView,healthDays,orders,checks,reviewed,signals
const healthColors=['#17634e','#955100','#a51f48','#536675']
const healthColor=p=>healthColors[p==null?3:p>=99?0:p>=97?1:2]
const pct=n=>n==null?'S/D':num(+n.toFixed(2))+' %'
function resetHealth(){
 healthView=0;healthDays=30;orders=sampleOrders();reviewed=new Set();signals=[]
 checks=[48,3,60,5,1]
}
function healthWindow(from,to){
 const span=to-from
 const rows=stations.map(s=>{
  const events=eventsByStation.get(s.id)||[]
  if(events.some(e=>e.start==null))return {...s,p:null}
  const {down,failures}=incidentTotals(events,from,to,to)
  const repairs=events.filter(e=>e.type!=='Mantenimiento manual'&&e.type!=='Demora'&&e.end>from&&e.end<=to)
  const lost=mergeIntervals(events.filter(e=>e.type==='Sin transmisión').map(e=>[Math.max(from,e.start),Math.min(to,e.end??snapshotAt)]).filter(([a,b])=>a<b)).reduce((n,[a,b])=>n+b-a,0)
  const expected=Math.floor(span/600000)
  const received=Math.max(0,expected-Math.ceil(lost/600000)-Math.floor(expected*(s.id%6)/1000))
  return {...s,p:100*(1-down/span),up:span-down,failures,repairs,received,expected}
 })
 const valid=rows.filter(s=>s.p!=null),sum=k=>valid.reduce((n,s)=>n+s[k],0)
 const repairs=valid.flatMap(s=>s.repairs)
 return {rows,valid,availability:valid.length?sum('up')*100/(span*valid.length):null,received:sum('received'),expected:sum('expected'),
 mtbf:sum('failures')?sum('up')/sum('failures'):null,mttr:repairs.length?repairs.reduce((n,e)=>n+e.end-e.start,0)/repairs.length:null}
}
function healthOverview(tiles){
 const d=healthWindow(snapshotAt-healthDays*dayMs,snapshotAt)
 const ranked=d.valid.sort((a,b)=>b.p-a.p||a.failures-b.failures)
 const hours=t=>t==null?'—':num(+(t/3600000).toFixed(1))+' h'
 const repeat=ranked.filter(s=>s.failures>=2).sort((a,b)=>b.failures-a.failures)
 const months=[9,10,11].map(i=>{
  const m=healthWindow(Date.UTC(2026,i,1,3),Math.min(snapshotAt,Date.UTC(2026,i+1,1,3)))
  return '<div class="incidentBar"><span>'+['Octubre','Noviembre','Diciembre · parcial'][i-9]+'</span><b>'+pct(m.availability)+'</b><i><em style="background:#01677b;width:'+m.availability+'%"></em></i></div>'
 }).join('')
 mapRules=new Map(d.rows.map(s=>[s.id,{label:s.p==null?'S/D':num(+s.p.toFixed(1)),title:s.name+' · '+pct(s.p),color:healthColor(s.p)}]))
 return `<article><h2>Disponibilidad de la red</h2><select aria-label="Período de disponibilidad" onchange="healthDays=+this.value;render()">${[7,30,90].map(n=>'<option value="'+n+'" '+(n===healthDays?'selected':'')+'>Últimos '+n+' días</option>').join('')}</select></article>`+
 tiles([['Disponibilidad',pct(d.availability),d.valid.length+' de '+stations.length+' con datos'],['Datos recibidos',pct(d.expected?100*d.received/d.expected:null),num(d.received)+' de '+num(d.expected)+' esperados'],['Fallas recurrentes',repeat.length,'Estaciones con 2 o más fallas']])+
 `<div class="thresholdGrid"><div class="card geom" id="healthAtlas"><div class="row"><h2>Disponibilidad (%)</h2></div><div class="atlas"><canvas id="land0"></canvas><div id="marks0"></div><div class="zooms"><button onclick="zoomMap(1.5)" aria-label="Acercar">+</button><button onclick="zoomMap(.667)" aria-label="Alejar">−</button><button onclick="resetMaps()" aria-label="Restablecer">⌂</button></div></div><div class="legend">${['≥ 99 %','97 a < 99 %','< 97 %','Sin datos'].map((l,i)=>'<span><b style="color:'+healthColors[i]+'">●</b> '+l+'</span>').join('')}</div></div>
 <div class="card"><h2>Ranking de confiabilidad</h2><small>Por disponibilidad · Seleccioná una estación para ver su historial.</small><div class="healthList">${ranked.map((s,i)=>'<button onclick="openHistory('+s.id+')"><span>'+(i+1)+'. '+s.name+'</span><b style="color:'+healthColor(s.p)+'">'+pct(s.p)+'</b></button>').join('')}</div></div></div>
 <div class="thresholdGrid"><div class="card"><h2>Tiempos medios</h2><div class="row">Entre fallas · MTBF<strong>${hours(d.mtbf)}</strong></div><div class="row">De reparación · MTTR<strong>${hours(d.mttr)}</strong></div><small>Horas operativas por falla y duración media de interrupciones no programadas cerradas. Se estima la reparación por el restablecimiento del servicio.</small></div>
 <div class="card"><h2>Disponibilidad mensual · 2026</h2>${months}</div></div>
 <div class="card"><h2>Fallas recurrentes</h2><div class="healthList">${repeat.map(s=>'<button onclick="openHistory('+s.id+')">'+s.name+'<b>'+s.failures+' fallas</b></button>').join('')||'Sin recurrencias'}</div></div>
 <small>Corte histórico del 28/12/2026 a las 15:00. Las series mensuales son fijas. Disponibilidad calculada sobre tiempo en servicio. Recepción simulada cada 10 minutos. Se excluyen estaciones sin registros. Base Natural Earth.</small>`
}
function healthPanel(tiles){
 const content=[healthOverview,anomalyPanel,orderPanel,otStats]
 return '<article class="healthNav">'+['Disponibilidad','Anomalías','Órdenes de trabajo','Estadísticas de órdenes'].map((n,i)=>'<button class="'+(i===healthView?'primary':'')+'" onclick="healthView='+i+';go(6)">'+n+'</button>').join('')+'<button onclick="go(5)">Incidentes ↗</button></article>'+content[healthView](tiles)
}
