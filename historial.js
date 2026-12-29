const snapshotAt=Date.parse('2026-12-28T15:00:00-03:00')
let eventsByStation=new Map()
function initialHistory(s){
 const r=report(s),events=[]
 const last=Date.parse(r.at)
 if(r.link===3)events.push({type:'Sin información',reason:'Sin reportes registrados',start:null,snapshot:true})
 else{
  if(r.link===1||r.link===2)events.push({type:'Demora',reason:'Más de 30 minutos sin reportes',start:last+31*60000,end:r.link===2?last+121*60000:null,snapshot:true})
  if(r.link===2)events.push({type:'Sin transmisión',reason:'Más de dos horas sin reportes',start:last+121*60000,snapshot:true})
  for(let i=0;i<s.id%4;i++){
   const start=snapshotAt-(1+i*4)*86400000-s.id*60000
   events.push({type:'Sin transmisión',reason:'Falla de conexión del módem',start,end:start+(1+s.id%5)*3600000,snapshot:true})
  }
  for(const offset of [35,65]){
   const start=snapshotAt-(offset+s.id%18)*86400000
   if((offset+s.id)%4!==0)events.push({type:'Sin transmisión',reason:'Enlace de telemetría interrumpido',start,end:start+(2+(s.id+offset)%12)*3600000,snapshot:true})
  }
  const base=snapshotAt-(5+s.id)*86400000
  events.push({type:'Mantenimiento manual',reason:'Revisión preventiva de sensores',start:base,end:base+5400000+s.id%5*1800000,snapshot:true},
   {type:'Sin transmisión',reason:'Interrupción del enlace de telemetría',start:base-86400000,end:base-76500000+s.id%7*3600000,snapshot:true})
 }
 return events
}
function recordChanges(s,now){
 if(!eventsByStation.has(s.id))eventsByStation.set(s.id,initialHistory(s))
 const events=eventsByStation.get(s.id)
 const reasons=new Map(issues(s).map(reason=>[reason,{reason,type:'Mantenimiento automático'}]))
 for(const r of workHolds(s.id))reasons.set('order'+r,{reason:r,type:'Mantenimiento manual'})
 if(manual.has(s.id))reasons.set('manual',{reason:manual.get(s.id),type:'Mantenimiento manual'})
 for(const event of events){
  if(event.snapshot||event.end!=null)continue
  if(reasons.get(event.key)?.reason===event.reason)reasons.delete(event.key)
  else event.end=now
 }
 for(const [key,detail] of reasons)events.push({key,...detail,start:now})
}
function toggleManual(id){
 if(manual.delete(id)){recordADA('Estaciones',stations[id].name,'Mantenimiento manual','Finalizado');refreshChecks();return}
 const dialog=$('workOrder')
 $('workName').textContent=stations[id].name
 $('workReason').value=''
 $('workForm').onsubmit=e=>{
  e.preventDefault()
  const reason=$('workReason').value.trim()
  if(!reason)return
  recordADA('Estaciones',stations[id].name,'Sin intervención manual','Mantenimiento · '+reason);manual.set(id,reason)
  dialog.close();refreshChecks()
 }
 dialog.showModal()
}
const historyDate=t=>t==null?'Desconocido':new Date(t).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit',hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})
function durationText(ms){
 const n=Math.max(0,Math.floor(ms/1000))
 return [Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map((v,i)=>v?v+[' d',' h',' min',' s'][i]:'').filter(Boolean).join(' ')||'Menos de 1 s'
}
function openHistory(id){
 const dialog=$('historyLog'),events=[...eventsByStation.get(id)].sort((a,b)=>Number(!b.end)-Number(!a.end)||b.start-a.start)
 $('historyTitle').textContent=stations[id].name
 $('historyCount').textContent=events.filter(e=>!e.end).length+' en curso · '+events.filter(e=>e.end).length+' cerrados'
 $('logItems').innerHTML=historyOrders(id,events)+events.map((e,i)=>'<div class="logItem"><div class="row"><b>'+e.type+'</b><span class="pill '+(e.end?'':'warn')+'">'+(e.end?'Cerrado':e.snapshot?'Abierto al corte':'En curso')+'</span></div><p>'+esc(e.reason)+'</p><div class="logTimes"><span>Inicio<b>'+historyDate(e.start)+'</b></span><span>Finalización<b>'+(e.end?historyDate(e.end):'Pendiente')+'</b></span><span>Duración<b>'+(e.start==null?'Desconocida':e.end||e.snapshot?durationText((e.end||snapshotAt)-e.start):'<time data-start="'+e.start+'"></time>')+'</b></span></div><button class="fromEvent" data-index="'+i+'">Crear orden desde este evento</button></div>').join('')
 $('logItems').querySelectorAll('.fromEvent').forEach(btn=>btn.onclick=()=>{
  const event=events[btn.dataset.index]
  editOrder(0,{id,reason:event.type+' · '+event.reason+' · '+historyDate(event.start)})
 })
 function tick(){dialog.querySelectorAll('time').forEach(t=>t.textContent=durationText(Date.now()-Number(t.dataset.start)))}
 tick()
 const timer=setInterval(tick,1000)
 dialog.onclose=()=>clearInterval(timer)
 dialog.showModal();dialog.scrollTop=0
}
