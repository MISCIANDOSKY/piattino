const registration = 'serviceWorker' in navigator && location.protocol !== 'file:'
 ? navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>null)
 : Promise.resolve(null)
const original = navigator.serviceWorker?.controller
let reloadPending=false
function finishUpdate(){
 if(document.querySelector('.table') && pot>0){
  reloadPending=true
  if(el('status')) el('status').textContent='Aggiornamento installato. Torna al menu dopo il giro per aprire la nuova versione.'
  return
 }
 sessionStorage.setItem('updated','1')
 location.reload()
}
function profile(){
 show('<h2>Profilo</h2><button class="gold" id="check">Cerca nuova versione</button><p role="status" id="status"></p>')
 el('check').onclick=checkUpdate
 if(reloadPending)finishUpdate()
}
async function checkUpdate(){
 const button=el('check'),status=el('status')
 button.disabled=true
 status.textContent='Ricerca aggiornamenti…'
 try{
  const reg=await registration
  if(!reg)throw Error()
  if(reg.active && original && reg.active!==original)return finishUpdate()
  if(!reg.waiting && !reg.installing)await reg.update()
  const worker=reg.waiting||reg.installing
  if(!worker){
   if(original && navigator.serviceWorker.controller!==original)return finishUpdate()
   status.textContent='Hai già la versione più recente.'
   return
  }
  status.textContent='Installazione in corso…'
  await new Promise((resolve,reject)=>{
   function state(){
    if(worker.state==='installed')worker.postMessage('activate')
    if(worker.state==='activated')resolve()
    if(worker.state==='redundant')reject()
   }
   worker.addEventListener('statechange',state)
   state()
  })
  finishUpdate()
 }catch{
  status.textContent='Controllo non riuscito. Verifica la connessione e riprova.'
 }finally{button.disabled=false}
}
if(sessionStorage.getItem('updated')){
 sessionStorage.removeItem('updated')
 show('<h2>Profilo</h2><p>Nuova versione installata.</p>')
}
window.pendingVersion=()=>reloadPending
