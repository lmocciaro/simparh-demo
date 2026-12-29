let byPeriod='',byOperator=''
function clearAlertFilters(){
 mapSeries=byStation=byVariable=byPeriod=byOperator=''
}
function periodName(hours){
 if(!hours)return 'Último valor'
 return hours>=168?hours/24+' días':hours+' h'
}
const meanRule=g=>g.values.reduce((sum,x)=>sum+x,0)/g.values.length
let mapSeries='',mapRules=new Map()
function thresholdMap(panels){
 const key=g=>[g.v,g.op,g.hours].join('-')
 const rows=panels.find(group=>key(group[0])===mapSeries)||panels[0]
 mapSeries=key(rows[0])
 const unit=measures[rows[0].v].unit
 const values=rows.map(g=>g.mean),lo=Math.min(...values),hi=Math.max(...values)
 const colors=['#087d86','#116898','#344886','#652969']
 const shade=n=>colors[Math.round(3*(n-lo)/(hi-lo||1))]
 mapRules=new Map(rows.map(g=>[g.id,{group:g,label:num(g.mean),color:shade(g.mean),title:stations[g.id].name+' · '+num(g.mean)+' '+unit+' · '+g.values.length+(g.values.length===1?' regla':' reglas')}]))
 const options=panels.map(([g])=>'<option value="'+key(g)+'" '+(key(g)===mapSeries?'selected':'')+'>'+measures[g.v].name+' · '+periodName(g.hours)+' · '+(g.op==='gt'?'Mayor que':'Menor que')+' ('+measures[g.v].unit+')</option>').join('')
 return '<section class="card geom ruleMap"><div class="row"><h2>Mapa de umbrales promedio</h2><select aria-label="Serie del mapa" id="mapSeriesSelect" onchange="mapSeries=this.value;render()">'+options+'</select></div>'+
 '<div class="atlas"><canvas id="land0"></canvas><div id="marks0"></div><div class="zooms"><button aria-label="Acercar" onclick="zoomMap(1.5)">+</button><button aria-label="Alejar" onclick="zoomMap(.667)">−</button><button aria-label="Vista provincial" onclick="resetMaps()">⌂</button></div></div>'+
 '<div class="legend"><strong>'+rows.length+(rows.length===1?' estación':' estaciones')+'</strong><span>'+num(lo)+' '+unit+'</span>'+(lo===hi?'':'<i style="width:90px;height:9px;border-radius:6px;background:linear-gradient(90deg,'+colors.join(',')+')"></i><span>'+num(hi)+' '+unit+'</span>')+'<span>Promedio por regla · Datos simulados</span></div><small style="padding:10px 14px">Seleccioná una estación para abrir su ficha. Base cartográfica de Natural Earth.</small></section>'
}
function alertCharts(list){
 const series=new Map()
 for(const g of list){
  const key=[g.v,g.op,g.hours].join('-')
  if(!series.has(key))series.set(key,[])
  series.get(key).push({...g,mean:meanRule(g)})
 }
 const panels=[...series.values()].sort(([a],[b])=>a.v-b.v||b.hours-a.hours||a.op.localeCompare(b.op))
 if(!panels.length)return ''
 const cards=panels.map(rows=>{
  rows.sort((a,b)=>b.mean-a.mean)
  const {v,op,hours}=rows[0],m=measures[v]
  const lo=Math.min(0,rows.at(-1).mean),hi=Math.max(0,rows[0].mean),span=hi-lo||1
  const zero=100*(-lo/span)
  const color=['#01677b','#97345d','#614c90','#206943','#2e4b7d'][v]
  const bars=rows.map(g=>{
   const size=Math.abs(g.mean)*100/span,left=g.mean<0?zero-size:zero
   const name=stations[g.id].name
   return '<button class="thresholdRow" data-bar="'+[g.id,v,op,hours].join('-')+'" onclick="openStation('+g.id+')" title="Abrir ficha de '+name+'">'+
   '<span class="barStation">'+name+'</span><small>'+g.values.length+(g.values.length===1?' regla':' reglas')+'</small><b>'+num(g.mean)+' '+m.unit+'</b>'+
   '<span class="thresholdTrack" aria-hidden="true"><span style="left:'+left+'%;width:'+size+'%"></span><i style="left:'+zero+'%"></i></span></button>'
  }).join('')
  return '<div class="card thresholdCard" style="--series:'+color+'"><div class="row"><h2>'+m.name+' · '+periodName(hours)+'</h2><span class="compareTag">'+(op==='gt'?'Mayor que':'Menor que')+'</span></div>'+
   '<div class="barRows">'+bars+'</div>'+(rows.length===1?'<small>Una estación con esta combinación.</small>':'')+'</div>'
 }).join('')
 return thresholdMap(panels)+'<article class="chartTitle"><div><h2>Umbrales promedio</h2><small>Cada regla tiene el mismo peso. Compará las barras dentro de cada gráfico. Seleccioná una estación para ver su ficha.</small></div>'+
 (byStation!==''?'<button onclick="byStation=\'\';render()">Comparar estaciones</button>':'')+'</article><div class="thresholdGrid">'+cards+'</div>'
}
