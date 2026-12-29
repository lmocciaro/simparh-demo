const fullTour=[
 ['Mapa de lluvia','Desplace el mapa y modifique el período. Cada marcador indica la lluvia acumulada en una estación.','home'],
 ['Estación Azul','Compare la lluvia y el nivel del agua. Seleccione un punto del gráfico para ver ambas mediciones a la misma hora.','graph'],
 ['Ranking de estaciones','Consulte las estaciones con más lluvia en la zona visible. El asterisco indica un acumulado parcial.','rank'],
 ['Favoritos','Guarde las estaciones que consulta con frecuencia. Puede registrarse con un correo ficticio o continuar el recorrido sin hacerlo.','star'],
 ['Alertas personales','Con una cuenta validada, seleccione estación, variable y umbral. La bandeja de prueba muestra el código para ingresar.','alerts'],
 ['Notificaciones','Abra el comunicado de la red para leerlo. También puede consultar el archivo público.','notice'],
 ['Estado de la red','Compare la lluvia con el último reporte de cada estación. Seleccione un marcador y cierre la ficha para continuar.',0],
 ['Usuarios por zona','Seleccione un partido para ver sus localidades y seleccione un usuario para consultar sus favoritos y alertas.',7],
 ['Comunicados','Seleccione uno o varios destinos. Puede publicar un aviso de prueba o avanzar sin enviarlo.',2],
 ['Umbrales de alerta','Filtre por variable y período. Compare los umbrales promedio por estación.',4],
 ['Salud de la red','Revise la disponibilidad y las fallas recurrentes. Desde Anomalías puede crear una orden de trabajo.',6],
 ['Incidentes','Seleccione un período y compare cuántas fallas hubo y cuánto tiempo estuvo fuera de servicio cada estación.',5],
 ['Actividad y Analítica','Desplace el control horario de Eventos para comparar lluvia, nivel y consultas. Al finalizar puede seguir explorando.',3]
]
function startFullTour(){
 if(!api()||!stations.length)return
 $('welcome').close()
 closeBox()
 route=tours.length
 step=0
 tour()
}
function stopGuide(){
 route=-1;step=0
 $('guide').replaceChildren()
}
function tour(){
 const full=route===tours.length,items=full?fullTour:tours[route][1]
 if(step>=items.length){stopGuide();return}
 const [title,tip,k]=full?items[step]:[tours[route][0],...items[step]]
 const web=typeof k==='number'||k==='publish'
 const guide=$('guide')
 guide.innerHTML=`<div class="guideCopy" aria-live="polite"><b>${web?'Panel web':'Celular'} · ${step+1} de ${items.length} · ${title}</b><div>${tip}</div></div><div class="guideControls"><button id="previousStep" ${step?'':'disabled'} onclick="step--;tour()">Anterior</button><button id="nextStep" onclick="step++;tour()">${step===items.length-1?'Finalizar':'Siguiente →'}</button><button aria-label="Salir del recorrido" onclick="stopGuide()">Salir</button></div>`
 if(full){
  view(web?'escritorio':'celular')
  if(web){
   if(k===3)analytics.page=6
   if(k===6)healthView=0
   go(k)
   if(k===2)openDraft()
  }else{
   api().open(k)
  }
 }else if(k==='publish'){view(innerWidth>890?'lado':'escritorio');go(2);openDraft()}else openPhone(k)
 $('nextStep').focus({preventScroll:true})
}
