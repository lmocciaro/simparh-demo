// Prototipo local. La cuenta y la autorización de producción requieren un servidor.
const demoKey='simparh-demo:acceso:v1'
let validatedEmail='',pendingAccess
function validatedForDemo(){return validatedEmail}
function remembered(){
 try{
  const data=JSON.parse(localStorage.getItem(demoKey))
  if(data?.id&&data.key&&typeof data.user?.email==='string')return data
 }catch{}
 return null
}
function forgetAccess(){
 try{localStorage.removeItem(demoKey)}catch{}
}
function endAccess(){
 validatedEmail=''
 pendingAccess?.abort()
}
function keyAvailable(){
 return location.protocol==='https:'&&!!window.PublicKeyCredential&&!!navigator.credentials
}
const nonce=()=>crypto.getRandomValues(new Uint8Array(32))
const credentialText=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
async function validateResponse(response,type,challenge,auth){
 const data=JSON.parse(new TextDecoder().decode(response.clientDataJSON))
 const bytes=new Uint8Array(auth)
 const rp=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(location.hostname)))
 if(data.type!==type||data.origin!==location.origin||data.crossOrigin||data.challenge!==credentialText(challenge)||!rp.every((x,i)=>x===bytes[i])||(bytes[32]&5)!==5)throw Error('Verificación incompleta')
}
// WebAuthn entrega ES256 en DER. Web Crypto usa r y s de 32 bytes cada uno.
function signatureBytes(buffer){
 const b=new Uint8Array(buffer),out=new Uint8Array(64)
 if(b[0]!==48||b[1]!==b.length-2)throw Error('Formato')
 let pos=2
 for(const offset of [0,32]){
  if(b[pos++]!==2)throw Error('Formato')
  const size=b[pos++]
  if(!size||size>33||pos+size>b.length||(size===33&&b[pos]!==0))throw Error('Formato')
  const part=b.slice(pos+Math.max(0,size-32),pos+size)
  out.set(part,offset+32-part.length)
  pos+=size
 }
 if(pos!==b.length)throw Error('Formato')
 return out
}
async function localAccess(enroll){
 const user=accountsDemo(),saved=remembered()
 if(!keyAvailable()||(enroll?(!user||validatedEmail!==user.email):!saved))throw Error('No disponible')
 pendingAccess?.abort()
 const controller=pendingAccess=new AbortController(),signal=controller.signal
 const challenge=nonce(),rpId=location.hostname
 if(enroll){
  const cred=await navigator.credentials.create({signal,publicKey:{
   challenge,rp:{id:rpId,name:'SIMPARH · Demo'},user:{id:nonce(),name:'demo-'+credentialText(nonce()).slice(0,8),displayName:'SIMPARH · Prueba'},
   pubKeyCredParams:[{type:'public-key',alg:-7}],timeout:60000,attestation:'none',
   authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'preferred',userVerification:'required'}
  }})
  await validateResponse(cred.response,'webauthn.create',challenge,cred.response.getAuthenticatorData())
  const key=cred.response.getPublicKey()
  if(!key||signal.aborted||user!==accountsDemo())throw Error('Cancelado')
  const {email,name,district,town,other,at}=user
  localStorage.setItem(demoKey,JSON.stringify({id:Array.from(new Uint8Array(cred.rawId)),key:Array.from(new Uint8Array(key)),user:{email,name,district,town,other,at}}))
 }else{
  const cred=await navigator.credentials.get({signal,publicKey:{challenge,rpId,userVerification:'required',timeout:60000,
   allowCredentials:[{type:'public-key',id:new Uint8Array(saved.id)}]}})
  const r=cred.response
  await validateResponse(r,'webauthn.get',challenge,r.authenticatorData)
  const key=await crypto.subtle.importKey('spki',new Uint8Array(saved.key),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
  const hash=await crypto.subtle.digest('SHA-256',r.clientDataJSON)
  const signed=new Uint8Array([...new Uint8Array(r.authenticatorData),...new Uint8Array(hash)])
  const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signatureBytes(r.signature),signed)
  if(!ok||signal.aborted||cred.id!==credentialText(saved.id))throw Error('No verificado')
  const {email,name,district,town,other,at}=saved.user
  verifiedAccount(email,{name,district,town,other,at})
 }
}
