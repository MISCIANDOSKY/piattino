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
 show('<h2>Profilo</h2><button onclick="personal()">Informazioni personali</button><button class="gold" id="check">Cerca nuova versione</button><p role="status" id="status"></p>')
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

let localNick=''
try{localNick=localStorage.getItem('piattinoNickname')||''}catch{}
function cleanNick(value){
 return typeof value==='string'?value.replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ').slice(0,16):''
}
function personal(next){
 const html='<small>Profilo</small><h2>Informazioni personali</h2><form id="personal"><label>Nickname<input id="nickname" autocomplete="nickname" maxlength="16" required placeholder="Scegli un nome"></label><p>Gli amici vedranno questo nome al tavolo.</p><button class="gold">'+(next?'Salva e continua':'Salva')+'</button></form>'
 if(el('modal').open)el('info').innerHTML=html
 else show(html)
 const field=el('nickname')
 field.value=localNick
 field.oninput=()=>field.setCustomValidity('')
 el('personal').onsubmit=e=>{
  e.preventDefault()
  const nick=cleanNick(field.value)
  if(!nick){field.setCustomValidity('Inserisci un nickname.');field.reportValidity();return}
  localNick=nick
  try{localStorage.setItem('piattinoNickname',nick)}catch{}
  el('modal').close()
  if(next)next()
 }
}
