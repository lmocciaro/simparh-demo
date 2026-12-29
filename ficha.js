function station(id,view=1,desktop=null){
 if(!desktop){selected=id;stage=view}
 const root=desktop?.root||document
 const $=key=>root.querySelector('#'+key)
 const all=q=>Array.from(root.querySelectorAll(q))
 const s=stations[id], at=desktop?0:end(), days=desktop?.days??chartDay
 const hours=desktop?24:state.hours
 const delta=Math.round(100*(level(s,at)-level(s,at-hours)))
 const direction=Math.abs(delta)<=2?'→':delta>0?'↗':'↘'
 const count=days===4?32:days===7?28:30,step=24*days/count
 const meters=n=>n.toFixed(2).replace('.',',')
 const signed=n=>(n>0?'+':'')+n
 const trend=Math.abs(delta)<=2?'Estable':delta>0?'En ascenso':'En descenso'
 const values=Array.from({length:count},(_,i)=>{
   const t=at-(count-1-i)*step
   return {t,r:rain(s,t,step),l:level(s,t)}
 })
 const min=Math.min(...values.map(a=>a.l)),max=Math.max(...values.map(a=>a.l))
 const low=Math.floor(min*10-0.3)/10,high=Math.ceil(max*10+0.3)/10
 const peak=Math.max(...values.map(a=>a.r??0))
 const cap=Math.max(2,Math.ceil(peak/2)*2)
 const report=parent.report(s)
 const info=at?'Consulta histórica · '+stamp(at):'Último reporte · '+report.time+(report.ago?' · hace '+report.ago:'')
 const badge=(k,t)=>'<div class="signal">'+icon(k)+t+'</div>'
 const cards='<div class="measures"><div class="rainCard">'+badge('rain','Lluvia · '+hours+' h')+
 '<strong>'+(s.r==null?'Sin datos':fmt(rain(s,at,hours))+' <small>mm</small>')+'</strong><span>'+(s.r==null?'Sin registros':s.partial?'Acumulado parcial':'Acumulado')+'</span></div>'+
 '<div class="levelCard">'+badge('water','Nivel')+'<strong>'+meters(level(s,at))+' <small>m</small></strong><span>'+direction+' '+signed(delta)+' cm · '+hours+' h</span></div></div>'
 const depth=view===1?71:124, bottom=depth+12
 const x=i=>49+i*282/(count-1), y=v=>bottom-depth*(v-low)/(high-low)
 function grid(ticks){
  return ticks.map((n,i)=>'<path d="M42 '+(12+depth*i/2)+'h298" stroke="currentColor" opacity=".18" stroke-dasharray="3 3"/><text x="36" y="'+(16+depth*i/2)+'" text-anchor="end">'+n+'</text>').join('')
 }
 const bars=values.map((a,i)=>'<rect x="'+(x(i)-3.5)+'" width="7" rx="2" y="'+(bottom-depth*a.r/cap)+'" height="'+depth*a.r/cap+'" fill="currentColor"/>').join('')
 const line=values.map((a,i)=>(i?'L':'M')+x(i)+' '+y(a.l)).join('')
 const ticks=[0,Math.floor(count/2),count-1].map((i,j)=>'<text x="'+x(i)+'" y="'+(bottom+18)+'"  text-anchor="'+['start','middle','end'][j]+'">'+stamp(values[i].t).slice(0,5)+'</text>').join('')
 function graph(isRain){
   const header=isRain?'Lluvia cada '+step+' h':'Nivel del agua'
   const marks=isRain?grid([cap,cap/2,0])+bars:grid([meters(high),meters((low+high)/2),meters(low)])+
   '<path d="'+line+'V'+bottom+'H49Z" fill="currentColor" opacity=".09"/><path d="'+line+'" stroke="currentColor" fill="none" stroke-width="2.6" stroke-linejoin="round"/>'
   return '<div class="plot '+(isRain?'rainCard':'levelCard')+'"><div class="signal">'+icon(isRain?'rain':'water')+header+'<b id="'+(isRain?'rainVal':'levelVal')+'"></b></div>'+
   (isRain&&s.r===null?'<small>Sin mediciones de lluvia en este período.</small>':'<svg class="chart" viewBox="0 0 345 '+(bottom+23)+'"  role="img" aria-label="'+header+' en '+(isRain?'milímetros':'metros')+'">'+marks+ticks+'<path class="guideLine" d="M0 4V'+bottom+'" stroke="currentColor" stroke-dasharray="4 2"/><circle class="spot" r="4" stroke="var(--paper)" stroke-width="2" fill="currentColor"/></svg>')+'</div>'
 }
 const tabs='<div class="duration"><b>Evolución</b>'+[4,7,15].map(n=>'<button data-do="days'+n+'" aria-pressed="'+(n===days)+'">'+n+' días</button>').join('')+'</div>'
 const details=view===3?'<div class="box"><b>'+s.partido+' · Cuenca '+s.basin+'</b><p>'+s.y+'°, '+s.x+'°</p><p>Temperatura '+val(s,2)+' °C · Humedad '+val(s,3)+' %</p><p>'+trend+' en '+state.hours+' h</p></div>':''
 const actions=desktop?btn('stats','Ver umbrales de esta estación'):'<div class="actions">'+btn('center','Centrar')+btn('expand',view===1?'Ampliar gráficos':view===2?'Ficha completa':'Vista inicial')+'</div><div class="actions">'+btn('near','Cercanas')+btn('star',parent.getState().profile.fav.includes(id)?'Quitar favorito':'Favorito')+'</div>'+btn('stationAlert','Crear alerta para esta estación')
 if(!desktop)panel.dataset.ficha=view
 const present=desktop?desktop.show:show

 present('station',s.name,parent.incidentInfo(id)+'<div class="context">'+s.code+' · Cuenca '+s.basin+' · Datos simulados<br>'+info+'</div>'+cards+tabs+
 '<div class="history">'+graph(true)+graph(false)+'<div class="reading"><span>Hora argentina</span><b id="reading"></b></div><input id="scrub" type="range" aria-label="Recorrer lluvia y nivel" min="0" max="'+(count-1)+'" value="'+(count-1)+'"></div>'+
 (view>1?'<div class="extremes"><span>Nivel mínimo <b>'+meters(min)+' m</b></span><span>Nivel máximo <b>'+meters(max)+' m</b></span></div>':'')+details+actions)
 function readPoint(){
  const i=+$('scrub').value,a=values[i]
  $('rainVal').textContent=a.r===null?'Sin datos':fmt(a.r)+' mm'
  $('levelVal').textContent=meters(a.l)+' m'
  $('reading').textContent=stamp(a.t)
  $('scrub').setAttribute('aria-valuetext',stamp(a.t)+' · Lluvia '+$('rainVal').textContent+' · Nivel '+$('levelVal').textContent)
  for(const chart of all('.history svg.chart')){
   chart.querySelector('.guideLine').setAttribute('transform','translate('+x(i)+' 0)')
   const point=chart.querySelector('.spot')
   point.setAttribute('cx',x(i))
   point.setAttribute('cy',chart.closest('.rainCard')?bottom-depth*a.r/cap:y(a.l))
  }
 }
 $('scrub').oninput=readPoint
 for(const el of all('.history svg.chart')){
  function track(e){
   const cursor=new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse())
   $('scrub').value=Math.round((cursor.x-49)*(count-1)/282)
   readPoint()
  }
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);track(e)}
  el.onpointermove=e=>{if(e.pointerType==='mouse'||el.hasPointerCapture(e.pointerId))track(e)}
 }
 readPoint()
}
