const residenceGeo=CENTROS_PBA
let districtFilter='',townFilter='',userGrouping='district',residencePoints=[]
function selectOptions(values,current){
 return [...new Set(values)].sort((a,b)=>a.localeCompare(b,'es',{numeric:true})).map(v=>'<option '+(current===v?'selected':'')+'>'+esc(v)+'</option>').join('')
}
function clearUserFilters(){
 districtFilter=townFilter=userRegion=userQuery=''
 userGrouping='district'
}
function userTerritoryFilters(){
 const other=userRegion==='other'
 const districts=other?accounts.filter(a=>a.other).map(a=>a.district):Object.keys(residenceGeo)
 const towns=other?accounts.filter(a=>a.other&&(!districtFilter||geoKey(a.district)===geoKey(districtFilter))).map(a=>a.town):districtFilter?Object.keys(residenceGeo[districtFilter].towns):Object.values(residenceGeo).flatMap(d=>Object.keys(d.towns))
 return `<div class="card incidentPeriod">
 <label>Jurisdicción<select aria-label="Jurisdicción" onchange="userRegion=this.value;districtFilter=townFilter='';render()"><option value="">Todas</option><option value="pba" ${userRegion==='pba'?'selected':''}>Buenos Aires</option><option value="other" ${other?'selected':''}>Otra jurisdicción</option></select></label>
 <label>${other?'Provincia o jurisdicción':'Partido'}<select id="userDistrict" onchange="districtFilter=this.value;townFilter='';userGrouping='town';render()"><option value="">${other?'Todas':'Todos los partidos'}</option>${selectOptions(districts,districtFilter)}</select></label>
 <label>Localidad<select id="userTown" onchange="townFilter=this.value;userGrouping='town';render()"><option value="">Todas las localidades</option>${selectOptions(towns,townFilter)}</select></label>
 <label>Buscar<input type="search" placeholder="Nombre o correo" aria-label="Buscar usuario" value="${esc(userQuery)}" oninput="userQuery=this.value;refreshUsers()"></label><button onclick="clearUserFilters();render()">Limpiar</button></div>`
}
function filteredUsers(){
 return accounts.filter(a=>{
  if(userRegion&&userRegion!==(a.other?'other':'pba'))return false
  if((districtFilter||townFilter)&&!userRegion&&a.other)return false
  return (!districtFilter||geoKey(a.district)===geoKey(districtFilter))&&(!townFilter||geoKey(a.town)===geoKey(townFilter))&&geoKey([a.name,a.email,a.town,a.district].join(' ')).includes(geoKey(userQuery))
 }).reverse()
}
function userMap(rows){
 const local=userGrouping==='town',groups=new Map()
 for(const a of rows){
  if(a.other)continue
  const d=residenceGeo[a.district],point=local?d?.towns?.[a.town]:d?.center
  if(!Array.isArray(point))continue
  const key=JSON.stringify([a.district,local?a.town:''])
  if(!groups.has(key))groups.set(key,{district:a.district,town:local?a.town:'',name:local?a.town+' · '+a.district:a.district,x:point[0],y:point[1],count:0})
  groups.get(key).count++
 }
 residencePoints=[...groups.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'es'))
 const center=residenceGeo[districtFilter]?.center
 if(center&&userRegion!=='other'){
  const [x,y]=residenceGeo[districtFilter].towns[townFilter]||center
  focusX=x;focusY=y;magnify=townFilter?8:4
 }else{focusX=-60.15;focusY=-37.1;magnify=1}
 const mapped=residencePoints.reduce((n,p)=>n+p.count,0)
 return `<article><div><h2>Usuarios por residencia</h2><small>${mapped} en el mapa · ${rows.length-mapped} fuera del mapa · ${rows.length} en la tabla</small></div>
 <select id="userGroup" aria-label="Agrupar registrados por" onchange="userGrouping=this.value;refreshUsers()"><option value="district">Por partido</option><option value="town" ${local?'selected':''}>Por localidad</option></select></article>
 <div class="thresholdGrid" id="residenceAtlas">
 <div class="card geom"><div class="atlas"><canvas id="land0"></canvas><div id="marks0"></div>
 <div class="zooms"><button onclick="zoomMap(1.5)" aria-label="Acercar">+</button><button onclick="zoomMap(.667)" aria-label="Alejar">−</button><button onclick="resetMaps()" aria-label="Vista provincial">⌂</button></div></div></div>
 <div class="card"><h2>${local?'Localidades':'Partidos'} con registros · ${groups.size}</h2><small>Seleccioná una zona para filtrar las cuentas.</small><div class="healthList">${residencePoints.map((g,i)=>'<button onclick="chooseArea('+i+')"><span>'+esc(g.name)+'</span><b>'+g.count+'</b></button>').join('')||'<p>Sin registros bonaerenses para estos filtros.</p>'}</div></div></div>
 <p class="note">Cada número representa cuentas registradas en la zona. Las residencias fuera de Buenos Aires se muestran solo en la tabla. Georef · Natural Earth</p>`
}
function chooseArea(index){
 const g=residencePoints[index]
 districtFilter=g.district;townFilter=g.town;userGrouping='town';userRegion='pba'
 render()
}
function usersPanel(tiles){
 return tiles([['Registrados',accounts.length,'Cuentas de esta demo'],['Nuevas altas',accounts.length-2,'En esta sesión'],['Otras jurisdicciones',accounts.filter(a=>a.other).length,'Fuera de Buenos Aires']])+userTerritoryFilters()+
 '<div id="userMap">'+userMap(filteredUsers())+'</div><div class="card"><h2>Usuarios registrados</h2><div id="accountTable">'+accountTable()+'</div><small>Dos perfiles de ejemplo y altas de esta sesión. Actividad y Analítica usa otra población simulada.</small></div>'
}
function refreshUsers(){
 $('userMap').innerHTML=userMap(filteredUsers())
 $('accountTable').innerHTML=accountTable()
 mapInit()
}
