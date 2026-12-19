function seats(){
 return Array.from({length:count},(_,i)=>{
  const a=2*Math.PI*i/count
  return '<span class="seat '+(i?'':'active')+'" id="s'+i+'" style="left:'+(50-49*Math.sin(a))+'%;top:'+(50+49*Math.cos(a))+'%">'+(i?'CPU '+i:'Tu')+'</span>'
 }).join('')
}
function cash(value){
 const files={10:'10cent.gif',20:'20cent_800.jpg',50:'50cent_800.jpg',100:'1euro_800.jpg',200:'2euro_800.jpg'}
 let pics=[],left=value
 for(const d of [20000,10000,5000,2000,1000,500,200,100,50,20,10]){
  while(left>=d&&pics.length<3){
   pics.push('<img alt="'+money(d)+'" class="'+(d>=500?'note':'')+'" src="euro/'+(files[d]||d/100+'.png')+'">')
   left-=d
  }
 }
 el('stake').innerHTML='<div class="cash">'+pics.join('')+'</div>'+money(value)
}
function transfer(value,win){
 document.querySelector('.active')?.classList.remove('active')
 const seat=el('s'+turn),stake=el('stake')
 seat.classList.add('active')
 cash(value)
 const dx=seat.offsetLeft-stake.offsetLeft,dy=seat.offsetTop-stake.offsetTop
 const far={transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale(.5)',opacity:0}
 const near={transform:'translate(-50%,-50%) scale(1)',opacity:1}
 stake.getAnimations().forEach(a=>a.cancel())
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 stake.animate(win?[near,near,far]:[far,near,near],{duration:950,easing:'ease-in-out'})
}

const view=document.getElementById('gameView')
function toggleView(){
 view.classList.toggle('turned')
 el('rotate').textContent=view.classList.contains('turned')?'↺ Ripristina':'↻ Ruota'
 view.scrollTop=0
 window.scrollTo(0,0)
}
new MutationObserver(()=>{
 if(!app.querySelector('.table')&&view.classList.contains('turned'))toggleView()
}).observe(app,{childList:true})
document.addEventListener('gesturestart',event=>event.preventDefault(),{passive:false})
document.addEventListener('touchmove',event=>{
 if(event.touches.length>1)event.preventDefault()
},{passive:false})
