function quickPanel(user){
 const saved=parent.remembered()
 if(!user&&!saved)return ''
 if(!parent.keyAvailable())return '<small>El acceso con el dispositivo requiere HTTPS y un navegador compatible. Podés usar el código por correo.</small>'
 const active=user&&saved?.user.email===user.email
 const submit=user?'Activar en este dispositivo':'Ingresar con mi dispositivo'
 const copy=user?'Podés volver sin pedir otro código. Esta demo guarda un perfil ficticio en este navegador, incluso al recargar. '+(saved?'Al activar, reemplazás el perfil recordado.':''):'Usá la clave de acceso que activaste en este navegador.'
 return '<div class="box quick"><b>Ingreso con huella o rostro</b><small>El dispositivo también puede pedir su PIN. SIMPARH no recibe tu huella ni tu imagen.</small>'+
 (active?'<small>Activado para esta cuenta.</small><button id="forgetKey">Desactivar en este navegador</button>':user&&parent.validatedForDemo()!==user.email?'<small>Primero validá el correo de esta cuenta.</small><button id="validateKey">Validar por correo</button>':'<small>'+copy+'</small><button id="useKey" class="primary">'+submit+'</button>')+
 '<small role="status" id="keyStatus"></small></div>'
}
function bindQuick(user,target=null){
 const status=$('keyStatus')
 if(!status)return
 if($('validateKey'))$('validateKey').onclick=()=>beginAccess(user.email)
 if($('forgetKey'))$('forgetKey').onclick=()=>{
  parent.forgetAccess();accountPage()
  toast('Vínculo eliminado. La clave se administra en el dispositivo.')
 }
 if($('useKey'))$('useKey').onclick=async e=>{
  const button=e.currentTarget
  button.disabled=true
  status.textContent='Confirmá en tu dispositivo…'
  try{
   await parent.localAccess(!!user)
   accountPage(target)
   toast(user?'Ingreso con dispositivo activado':'Ingreso confirmado')
  }catch(err){
   status.textContent=err.name==='NotAllowedError'?'No se confirmó el acceso. Podés reintentar o usar el correo.':'No se pudo usar la clave. Revisá el bloqueo del dispositivo o ingresá con el correo.'
   button.disabled=false
  }
 }
}
