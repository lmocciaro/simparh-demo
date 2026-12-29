let accounts,userQuery,userRegion
function resetAccounts(){
 clearUserFilters()
 accounts=[
 {id:'ana',email:'ana@example.com',name:'Ana',district:'Azul',town:'Azul',at:snapshotAt-27*dayMs},
 {id:'leo',email:'leo@example.com',name:'Leo',district:'Junín',town:'Junín',at:snapshotAt-14*dayMs}]
 $('person').querySelector('[data-current]')?.remove()
}
function accountsDemo(){return accounts.find(a=>a.id===who)}
function enterAccount(id){
 const picker=$('person')
 picker.querySelector('[data-current]')?.remove()
 if(!['guest','ana','leo'].includes(id)){
  const option=new Option('Mi cuenta',id)
  option.dataset.current='1';picker.add(option)
 }
 picker.value=id;picker.dispatchEvent(new Event('change'))
}
function hasResidence(a){
 return !!(a&&typeof a.district==='string'&&a.district.trim()&&typeof a.town==='string'&&a.town.trim())
}
function personalAccess(){
 const a=accountsDemo()
 return hasResidence(a)&&validatedEmail===a.email
}
function verifiedAccount(email,fields){
 let user=accounts.find(x=>x.email===email)
 if(!hasResidence(user)){
  if(!hasResidence(fields))return false
  if(user)Object.assign(user,{district:fields.district,town:fields.town,other:fields.other,name:fields.name||user.name})
 }
 if(!user){
  const id='user'+accounts.length
  user={...fields,id,email,at:fields.at||Date.now()}
  profiles[id]={fav:[],alerts:[],inbox:[]}
  accounts.push(user)
  recordADA('Registro','Alta de cuenta','','Correo verificado en demo',false)
 }
 enterAccount(user.id)
 validatedEmail=user.email
 return true
}
function accountTable(){
 const filtered=filteredUsers()
 return filtered.length?'<div class="scroll"><table><thead><tr><th>Cuenta</th><th>Partido o jurisdicción</th><th>Localidad</th><th>Alta · hora argentina</th><th>Favoritos</th><th>Alertas</th></tr></thead><tbody>'+filtered.map(a=>'<tr onclick="userCard(this.dataset.uid)" data-uid="'+a.id+'"><td style="overflow-wrap:anywhere;min-width:140px"><button class="accountLink" aria-label="Ver ficha de '+esc(a.email)+'">'+esc(a.name||'Sin nombre')+' →</button><br>'+esc(a.email)+'<br><span class="pill">Verificada · demo</span></td><td>'+esc(a.district)+'</td><td>'+esc(a.town)+'</td><td>'+historyDate(a.at)+'</td><td>'+profiles[a.id].fav.length+'</td><td>'+profiles[a.id].alerts.length+'</td></tr>').join('')+'</tbody></table></div>':'<p>Sin resultados para estos filtros.</p>'
}
