TOURSOURCE
function enterDemo(mode){
 $('welcome').close()
 view(mode||document.body.dataset.view)
}
function welcome(){
 stopGuide()
 closeBox()
 $('welcome').showModal()
 $('welcome').scrollTop=0
}
function paintWelcome(){
 const c=$('introMap').getContext('2d')
 c.clearRect(0,0,880,720)
 c.save()
 c.translate(450,360);c.scale(79,79);c.translate(60.15*.8,-37.1)
 c.fillStyle='#17596c';c.fill(land[1],'evenodd')
 c.lineWidth=.018;c.strokeStyle='#60b9c9';c.stroke(land[1])
 c.clip(land[1],'evenodd');c.strokeStyle='#398fa1';c.stroke(land[3])
 for(const s of stations){
  c.beginPath();c.arc(.8*s.x,-s.y,.075,0,Math.PI*2);c.fillStyle='#a1eff4';c.fill()
 }
 c.restore()
 for(const [id,dx,dy] of [[0,-284,2],[1,76,-60]]){
  const s=stations[id],x=450+(s.x+60.15)*.8*79,y=360-(s.y+37.1)*79
  c.strokeStyle='#85e9ed';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx+100,y+dy);c.stroke()
  c.beginPath();c.arc(x,y,14,0,2*Math.PI);c.stroke()
  c.beginPath();c.roundRect(x+dx,y+dy-40,208,80,18);c.fillStyle='#f4ffff';c.fill()
  c.textAlign='center';c.fillStyle='#0c4354';c.font='bold 27px Arial';c.fillText(s.name,x+dx+104,y+dy-7)
  c.font='24px Arial';c.fillText(num(s.r)+' mm · 24 h',x+dx+104,y+dy+23)
 }
}
