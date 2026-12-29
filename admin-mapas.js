const statusNames=['Actualizada','Demorada','Sin transmisión','Sin información','En mantenimiento']
const statusColors=['#1d6931','#995000','#aa211e','#505e70','#803e04']
const rainColors=['#566775','#146a7b','#055ea7','#2e4b7d','#665291','#771c42']
let picked=8,focusX=-60.15,focusY=-37.1,magnify=1,land,resizeMaps
function report(s){
 const m=s.id===23?null:s.id%9===3?140+s.id*41:s.id%6===2?35+s.id*3:3+s.id%27
 const link=m===null?3:m>120?2:m>30?1:0,status=maintenance(s.id)?4:link
 const iso=m==null?'':new Date(Date.UTC(2026,11,28,15,-m)).toISOString()
 const time=iso?iso.slice(8,10)+'/12 · '+iso.slice(11,16):'Sin registro'
 const ago=m===null?'':(m>=60?Math.floor(m/60)+' h ':'')+m%60+' min'
 return {link,status,time,ago,at:iso?iso.slice(0,19)+'-03:00':null}
}
function desc(s){let r=report(s);return s.name+' · '+(s.r===null?'Sin datos de lluvia':s.r+' mm'+(s.partial?' parciales':''))+' · '+statusNames[r.status]+' · '+r.time+(r.ago?' · hace '+r.ago:'')}
function deskMaps(){
 return '<div class="pair">'+['Lluvia acumulada','Estado de estaciones'].map((name,i)=>'<div class="card geom"><div class="row"><h2>'+name+'</h2><small>'+(i?'Último reporte':'24 horas')+'</small></div><div class="atlas"><canvas id="land'+i+'"></canvas><div id="marks'+i+'"></div><div class="zooms"><button aria-label="Acercar ambos mapas" onclick="zoomMap(1.5)">+</button><button aria-label="Alejar ambos mapas" onclick="zoomMap(.667)">−</button><button aria-label="Vista provincial" onclick="resetMaps()">⌂</button></div></div><div class="legend">'+(i?statusNames:['0','1–9','10–24','25–39','40–59','60+','Sin dato']).map((n,j)=>'<span><b style="color:'+(i?statusColors[j]:rainColors[j]||'#445')+'">'+(i?['●','▲','■','?','M'][j]:'●')+'</b> '+n+'</span>').join('')+'</div><div class="readout" id="detail'+i+'"></div></div>').join('')+'</div><p class="note">Seleccioná un marcador para vincular ambos mapas. M = mantenimiento · Las mediciones de estas estaciones se excluyen de indicadores, rankings y alertas. Horarios de Argentina al 28/12/2026, 15:00 · * Acumulado parcial · Natural Earth</p>'
}
function resetMaps(){focusX=-60.15;focusY=-37.1;magnify=1;paintMaps()}
function zoomMap(n){magnify=Math.max(1,Math.min(8,magnify*n));if(magnify<1.1)return resetMaps();paintMaps()}
function chooseStation(id){picked=id;paintMaps();openStation(id)}
function mapInit(){
 resizeMaps?.disconnect()
 if(!$('land0')||!land)return
 resizeMaps=new ResizeObserver(paintMaps)
 for(let i of ($('land1')?[0,1]:[0])){
 let c=$('land'+i),drag
 resizeMaps.observe(c)
 c.onpointerdown=e=>{drag=[e.clientX,e.clientY,focusX,focusY];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(!drag)return;focusX=drag[2]-(e.clientX-drag[0])/c.scale/.8;focusY=drag[3]+(e.clientY-drag[1])/c.scale;paintMaps()}
 c.onlostpointercapture=()=>drag=null
 }
 paintMaps()
}
function paintMaps(){
 if(!$('land0')||!land)return
 const residence=!!$('residenceAtlas')
 const isRules=residence||!!$('mapSeriesSelect')||!!$('healthAtlas')||!!$('territoryAtlas')
 let data=residence?residencePoints:stations.filter(s=>!isRules||mapRules.has(s.id))
 if(!isRules&&!data.some(s=>s.id===picked))picked=data[0]?.id
 const selected=stations[picked]
 for(let i of ($('land1')?[0,1]:[0])){
 const c=$('land'+i),w=c.clientWidth,h=c.clientHeight
 if(!w)continue
 const ctx=c.getContext('2d'),scale=Math.min((w-56)/6.1,(h-36)/8.25)*magnify
 c.scale=scale
 const r=Math.min(devicePixelRatio,2);c.width=w*r;c.height=h*r;ctx.scale(r,r)
 ctx.fillStyle='#b8deeb';ctx.fillRect(0,0,w,h)
 const ox=w/2-8,oy=h/2
 ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);ctx.translate(-focusX*.8,focusY)
 land.forEach((path,j)=>{ctx.fillStyle=['#e3ece5','#fffdf4','#b8deeb','transparent'][j];ctx.fill(path,'evenodd');ctx.lineWidth=(j===1?1.4:1)/scale;ctx.strokeStyle=['#b4c6c9','#789999','#b8deeb','#79bad6'][j];ctx.stroke(path)})
 ctx.restore()
 const used=[]
 let marks=''
 for(let s of data){
 let x=ox+(s.x-focusX)*.8*scale,y=oy-(s.y-focusY)*scale
 if(x<0||x>w||y<0||y>h)continue
 const info=residence?{}:report(s),symbol=['●','▲','■','?','M'][info.status]
 const color=i?statusColors[info.status]:s.r==null?'#505e70':rainColors[[1,10,25,40,60,Infinity].findIndex(n=>s.r<n)]
 const rule=residence?{label:s.count,title:s.name+' · '+s.count+(s.count===1?' cuenta':' cuentas'),color:s.count===1?'#01677b':'#643981'}:isRules&&mapRules.get(s.id)
 if(tab===3&&analytics.layer===4&&rule){
 const radius=Math.min(110,scale*1.3)*(.6+rule.intensity)
 const gradient=ctx.createRadialGradient(x,y,0,x,y,radius)
 gradient.addColorStop(0,'rgba(207,35,74,'+rule.intensity*.88+')')
 gradient.addColorStop(.55,'rgba(246,156,39,'+rule.intensity*.45+')')
 gradient.addColorStop(1,'rgba(246,156,39,0)')
 ctx.fillStyle=gradient;ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
 }
 let px=x,py=y
 for(let j=0;j<(residence||tab===6||tab===3?800:180);j++){
 if(px>(rule?32:16)&&px<w-(rule?32:16)&&py>12&&py<h-12&&!(px>w-55&&py<148)&&!used.some(([a,b])=>Math.abs(px-a)<(residence||tab===6||tab===3?48:rule?66:34)&&Math.abs(py-b)<27))break
 px=x+Math.cos(j*2.4)*6*Math.sqrt(j);py=y+Math.sin(j*2.4)*6*Math.sqrt(j)
 }
 used.push([px,py]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(px,py);ctx.strokeStyle='#648291';ctx.stroke()
 if(rule){
 marks+='<button title="'+esc(rule.title)+'" aria-label="'+esc(rule.title)+'" onclick="'+(residence?'chooseArea('+data.indexOf(s)+')':tab===6?'openHistory('+s.id+')':'openStation('+s.id+',4,mapRules.get('+s.id+').group)')+'" class="mark" style="left:'+px+'px;top:'+py+'px;background:'+rule.color+'">'+rule.label+'</button>'
 continue
 }
 marks+='<button title="'+esc(desc(s))+'" aria-label="'+esc(desc(s))+'" aria-pressed="'+(picked===s.id)+'" onclick="chooseStation('+s.id+')" class="mark" style="left:'+px+'px;top:'+py+'px;background:'+color+'">'+(i?symbol:info.status===4?'M':s.r==null?'—':s.r+(s.partial?'*':''))+'</button>'
 }
 $('marks'+i).innerHTML=marks
 if(isRules)continue
 const box=$('detail'+i)
 if(!selected){box.textContent='No hay estaciones visibles';continue}
 const t=report(selected)
 box.innerHTML='<b>'+selected.name+'</b><br>'+(i?'<strong style="color:'+statusColors[t.status]+'">'+statusNames[t.status]+'</strong> · '+t.time+(t.ago?' · hace '+t.ago:''):(selected.r===null?'Sin datos':selected.r+' mm'+(selected.partial?' · Acumulado parcial':''))+' · Cuenca '+selected.basin)
 }
}
function initGeo(geo){
 land=geo.map(lines=>{let p=new Path2D;for(let line of lines)line.forEach(([x,y],i)=>p[i?'lineTo':'moveTo'](.8*x,-y));return p})
}
