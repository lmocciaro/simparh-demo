from pathlib import Path
import json,base64,os
from datetime import datetime,timezone,timedelta
run=os.getenv('GITHUB_RUN_NUMBER','')
version='v1.0.'+str(int(run)) if run else 'Versión local'
stamp=datetime.now(timezone(timedelta(hours=-3))).strftime('%d/%m/%Y · %H:%M')
release=f'{version} · Actualizada {stamp} ART'
def read(path):return Path(path).read_text('utf8')
def data(path,mime):return 'data:'+mime+';base64,'+base64.b64encode(Path(path).read_bytes()).decode()
logo=data('assets/LOGO-SIMPARH-2048x775.png','image/png')
font=data('assets/EncodeSans.ttf','font/ttf')
phone=read('SIMPARH.html').replace("show(k,'Más',btn('list'", "show(k,'Más',btn('account','Mi cuenta · Ingresar o registrarme')+btn('list'")
phone=phone.replace('<header>', '<style>'+read('registro.css')+'</style><header>')
phone=phone.replace('const v=state.v,good=visible.filter','const v=state.v,eligible=v===5?visible:visible.filter(s=>!parent.maintenance(s.id)),good=eligible.filter').replace('visible.length-good.length','eligible.length-good.length')
phone=phone.replace('visible.filter(a=>val(a)!=null)','visible.filter(a=>!parent.maintenance(a.id)&&val(a)!=null)').replace('Zona visible · '+chr(39),'Se excluyen estaciones en mantenimiento · Zona visible · '+chr(39))
phone=phone.replace('let value=val(s),n=value==null?', '''let value=val(s),n=parent.maintenance(s.id)?'M':value==null?''').replace('function col(s){', '''function col(s){if(parent.maintenance(s.id))return '#803e04';''')
phone=phone.replace('function label(s){', '''function label(s){if(parent.maintenance(s.id))return 'En mantenimiento';''')
phone=phone.replace("show(k,'Más',btn(", "show(k,'Más','<small id=\"releaseMobile\">DEMO_RELEASE</small>'+btn(")
phone=phone.replace('H<=552?158:224','70').replace('H<=552?100:169','47')
phone=phone.replace('...read()','').replace('localStorage.simparhUX=JSON.stringify(state)','void 0')
phone=phone.replace("v===5?(s.id===23","v===5?(parent.maintenance(s.id)?4:s.id===23").replace("'Sin información']","'Sin información','En mantenimiento']").replace("'×','?'][value]","'×','?','M'][value]").replace("'#566775'][v]","'#566775','#803e04'][v]")
phone=phone.replace("btn('star','Favorito')","btn('star',parent.getState().profile.fav.includes(id)?'Quitar favorito':'Favorito')")
phone=phone.replace('</body>','''<style>header [data-do=notice]{position:relative}header [data-do=notice]:not([data-count=""])::after{content:attr(data-count);background:#bb1353;color:white;position:absolute;right:0;top:0;border-radius:18px;padding:1px 5px;font-size:11px}#err{color:#bb1353}</style><script>'''+read('demo-alertas.js')+'\n'+read('clave-ui.js')+'\n'+read('registro.js').replace('CATALOGO_PBA',json.dumps(json.loads(read('assets/localidades-pba.json')),ensure_ascii=False))+'\n'+read('demo-phone.js')+'</script></body>')
phone=phone.replace('</body>',read('compacto.html')+'</body>')
phone=phone[:phone.index('function chart(s)')]+read('ficha.js')+'\n'+phone[phone.index('const clean=t=>'):]
phone=phone.replace('</body>','<style>'+read('ficha.css')+'</style></body>')

doc=read('demo-shell.html').replace('WELCOMEHTML',read('bienvenida.html').replace('ADAIMAGE',data('assets/ada.jpg','image/jpeg'))).replace('WELCOMESCRIPT',read('bienvenida.js').replace('TOURSOURCE',read('recorrido.js'))).replace('STATIONCSS',read('ficha.css')+read('admin-ficha.css')).replace('STATSSCRIPT',read('comparar-umbrales.js')+'\n'+read('admin-alertas.js')+'\n'+read('mantenimiento.js')+'\n'+read('historial.js')+'\n'+read('estadisticas-incidentes.js')+'\n'+read('salud.js')+'\n'+read('anomalias.js')+'\n'+read('ordenes.js')+'\n'+read('estadisticas-ordenes.js')+'\n'+read('analitica.js')+'\n'+read('actividad.js')+'\n'+read('acceso-local.js')+'\n'+read('usuarios.js')+'\n'+read('mapa-usuarios.js').replace('CENTROS_PBA',json.dumps(json.loads(read('assets/centros-pba.json')),ensure_ascii=False))+'\n'+read('destinatarios.js')).replace('MAPSCRIPT',read('admin-mapas.js')).replace('MAPCSS',read('admin-mapas.css')).replace('WHITEURL',data('assets/simparh.png','image/png')).replace('PHONEHTML',json.dumps(phone,ensure_ascii=False).replace('</','<\\/')).replace('FONTURL',font).replace('LOGOURL',logo)
assert doc.count('DEMO_RELEASE')==3, 'Falta el indicador de versión'
doc=doc.replace('DEMO_RELEASE',release)
print(release)
Path('index.html').write_text(doc, encoding='utf8')
