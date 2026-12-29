const data=()=>parent.getState()
const originalRun=run
function refresh(){
 update()
 const n=data().news.filter(item=>!item.reads.has(data().who)).length+data().profile.inbox.length
 document.querySelector('header [data-do=notice]').dataset.count=n||''
 if(panel.open&&['notice','archive'].includes(kind))run(kind)
}
function newsCards(items){
 return items.map(n=>'<details class="box newsItem" style="overflow-wrap:anywhere"><summary><b>'+parent.esc(n.title)+'</b>'+parent.published(n)+'<small>'+parent.esc(n.label||'Todos')+'</small></summary><p>'+parent.esc(n.body)+'</p></details>').join('')
}
document.addEventListener('toggle',event=>{
 const el=event.target
 if(!el.open||!el.matches('.newsItem')||!el.isConnected)return
 const state=data(),index=[...document.querySelectorAll('#content .newsItem')].indexOf(el)
 const n=(kind==='archive'?state.archive:state.news)[index]
 if(!n)return
 parent.markNewsRead(n)
 document.querySelector('header [data-do=notice]').dataset.count=state.news.filter(item=>!item.reads.has(state.who)).length+state.profile.inbox.length||''
},true)
run=function(k){
 const {who,profile:p,news}=data()
 if(k==='account'){accountPage();return}
 if(k==='register'){beginAccess();return}
 if(k==='logout'){parent.enterAccount('guest');beginAccess();return}
 if(['star','alerts','stationAlert'].includes(k)&&who==='guest'){
  show(k,k==='star'?'Favoritos':'Alertas','<p>Ingresá para guardar estaciones y recibir avisos personales.</p>'+btn('register','Ingresar o registrarme')+btn('close','Volver al mapa'));return
 }
 if(k==='profiles'){parent.people();return}
 if(k==='locate'){center(-59.86,-36.78,3);toast('Ubicación simulada · Azul');return}
 if(k==='star'&&kind==='station'&&panel.open){
  let idx=p.fav.indexOf(selected)
  if(idx<0)p.fav.push(selected);else p.fav.splice(idx,1);parent.render()
  panel.close();kind=''
 }
 if(k==='star'){
  show(k,'Mis favoritos','<p>Mis estaciones</p>'+(p.fav.length?rows(p.fav.map(i=>stations[i])):'<p>Abrí una estación y tocá Favorito para guardarla.</p>')+btn('alerts','Configurar alertas')+btn('close','Volver al mapa'));return
 }
 if(k==='stationAlert'){alertForm(p,selected);return}
 if(k==='alerts'){alertForm(p);return}
 if(k==='add')return
 if(k.startsWith('edit')){const i=+k.slice(4);alertForm(p,p.alerts[i].id,i);return}
 if(k.startsWith('del')){parent.recordADA('Alertas','Alerta personal','','Regla eliminada',false);p.alerts.splice(+k.slice(3),1);parent.render();run('alerts');return}
 if(k.startsWith('probe')){probe(p,+k.slice(5));return}
 if(k==='archive'){
  show(k,'Todos los comunicados',newsCards(data().archive)+btn('notice','Mis notificaciones'));return
 }
 if(k==='notice'){
  show(k,'Notificaciones',p.inbox.map(t=>'<div class="box"><b>Alerta personal</b>'+parent.published(t,'Aviso · ')+'<p>'+t.msg+'</p>'+(t.reading.at?parent.published(t.reading,'Dato simulado · '):'Sin hora de reporte')+'</div>').join('')+'<h3>Novedades de ADA</h3>'+newsCards(news)+(!news.length?'<p>Sin comunicados</p>':'')+btn('archive','Todos los comunicados')+btn('close','Volver al mapa'));return
 }
 originalRun(k)
}
window.demo={station,redraw:()=>{if(canvas.clientWidth){layout();refresh()
 if(panel.open&&['rank','overview','list'].includes(kind))run(kind)
 if(panel.open&&kind==='alerts')document.querySelectorAll('[data-pause]').forEach(el=>{
  const msg=pauseLabel(+el.dataset.pause)
  if(msg!==el.textContent){el.textContent=msg;el.closest('.box').querySelector('[role=status]').textContent=''}
 })
 if(kind==='station'&&panel.open)station(selected,stage)}},switchUser:()=>{alertStation=0;panel.close();kind='';refresh()},open:k=>{panel.close();kind='';if(k==='azul'||k==='graph')station(0,k==='graph'?2:1);else run(k)}}
stations.forEach(s=>s.readings=[s.r,...[1,2,3,4].map(v=>val(s,v,0))])
parent.ready(stations,geo)
refresh()
