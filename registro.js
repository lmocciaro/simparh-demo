function accountPage(target=null){
 const user=parent.accountsDemo()
 if(!user)return beginAccess()
 show('account','Mi cuenta','<div class="box" style="overflow-wrap:anywhere"><b>'+parent.esc(user.name||'Cuenta verificada')+'</b><p>'+parent.esc(user.email)+'</p><small>'+parent.esc(user.town)+' · '+parent.esc(user.district)+'</small></div>'+nextAccess(target)+quickPanel(user)+btn('star','Mis favoritos')+btn('alerts','Mis alertas')+btn('register','Registrar o ingresar con otro correo')+btn('logout','Cerrar sesión'))
 bindNext(target);bindQuick(user,target)
}
function beginAccess(value='',target=null){
 show('access','Ingresar o registrarme',quickPanel(null)+'<form id="accessForm" class="auth"><p>Guardá tus estaciones favoritas y configurá alertas personales con tu correo.</p><label>Correo electrónico<input id="mail" type="email" maxlength="150" required placeholder="ejemplo@example.com" value="'+parent.esc(value)+'" autocomplete="off"></label><small>Usá un correo ficticio. El código aparece en la demo. No se envían correos y solo se recuerda el perfil si activás la clave.</small><button class="primary">Obtener código</button></form>'+btn('close','Volver al mapa'))
 bindQuick(null,target)
 $('accessForm').onsubmit=e=>{
  e.preventDefault()
  const email=$('mail').value.trim().toLowerCase()
  verifyAccess(email,'',target)
 }
}
function verifyAccess(email,prior='',target=null){
 let code
 do{code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)}while(code===prior)
 const expires=Date.now()+300000
 let attempts=0,used=false
 show('verify','Verificá tu correo','<form class="auth" id="verifyForm"><p style="overflow-wrap:anywhere">'+parent.esc(email)+'</p><div class="box"><small>Bandeja simulada · Código válido por 5 minutos</small><strong id="mailCode">'+code+'</strong></div><label>Código de 6 dígitos<input id="mailPin" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required placeholder="000000"></label><small role="alert" id="pinError"></small><button class="primary">Verificar código</button><div class="actions"><button type="button" id="sendAgain">Nuevo código</button><button type="button" id="changeMail">Cambiar correo</button></div></form>')
 $('sendAgain').onclick=()=>verifyAccess(email,code,target)
 $('changeMail').onclick=()=>beginAccess(email,target)
 $('verifyForm').onsubmit=e=>{
  e.preventDefault()
  if(used||attempts>=5||Date.now()>=expires){$('pinError').textContent='Pedí un código nuevo para continuar.';return}
  if($('mailPin').value!==code){
   attempts++;$('pinError').textContent=attempts===5?'Pedí un código nuevo para continuar.':'Código incorrecto. Revisá los seis dígitos.';return
  }
  used=true
  if(parent.verifiedAccount(email))accountPage(target)
  else completeAccess(email,target)
 }
}
function completeAccess(email,target){
 const catalog=CATALOGO_PBA
 const order=new Intl.Collator('es-AR',{numeric:true}).compare
 show('signup','Completá tu registro','<form id="signupForm" class="auth"><small style="overflow-wrap:anywhere">Correo verificado en la demo · '+parent.esc(email)+'</small><label>Residencia<select id="region"><option value="pba">Provincia de Buenos Aires</option><option value="other">Otra jurisdicción</option></select></label><div id="residenceFields"></div><label>Nombre (opcional)<input id="aliasName" maxlength="60"></label><small role="alert" id="signupError"></small><button class="primary">Crear cuenta</button></form>')
 function residenceFields(){
  const fields=$('residenceFields')
  $('signupError').textContent=''
  if($('region').value==='other'){
   fields.innerHTML='<label>Provincia o jurisdicción<input id="district" required maxlength="80"></label><label>Localidad<input id="town" required maxlength="80"></label>'
   return
  }
  fields.innerHTML='<label>Partido<select id="district" required><option value="">Seleccioná tu partido</option></select></label><label>Localidad<select id="town" disabled required></select></label><small id="townHint" role="status"></small>'
  const district=$('district'),town=$('town')
  for(const name of Object.keys(catalog).sort(order))district.add(new Option(name,name))
  district.onchange=()=>{
   const names=catalog[district.value]||[]
   town.disabled=!names.length
   town.replaceChildren(new Option(names.length?'Seleccioná tu localidad':'Elegí primero el partido',''))
   for(const name of names.slice().sort(order))town.add(new Option(name,name))
   $('townHint').textContent=names.length?names.length+(names.length===1?' localidad disponible':' localidades disponibles')+' · '+district.value:''
   $('signupError').textContent=''
  }
  district.onchange()
 }
 $('region').onchange=residenceFields
 residenceFields()
 $('signupForm').onsubmit=e=>{
  e.preventDefault()
  const district=$('district').value.trim(),town=$('town').value.trim()
  if(!district||!town||($('region').value==='pba'&&!catalog[district]?.includes(town))){$('signupError').textContent='Completá los datos de residencia.';return}
  parent.verifiedAccount(email,{name:$('aliasName').value.trim(),district,town,other:$('region').value==='other'})
  show('registered','Cuenta creada',quickPanel(parent.accountsDemo())+'<p>Residencia registrada. Ya podés usar Favoritos y Alertas.</p>'+(target?nextAccess(target):btn('alerts','Configurar alertas'))+btn('close','Configurar más tarde'))
  bindNext(target);bindQuick(parent.accountsDemo(),target)
 }
}
