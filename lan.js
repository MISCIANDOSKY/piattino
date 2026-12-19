const lan=(()=>{
 let host,peers=[],pending,state,me,stream,cards,timeout
 const btn=(name,label,style='')=>'<button class="'+style+'" onclick="lan.'+name+'()">'+label+'</button>'
 function stop(){
  cameraRun++
  if(el('cam')){el('cam').hidden=true;el('cam').srcObject=null;el('cameraTools').hidden=true}
  stream?.getTracks().forEach(t=>t.stop());stream=null
 }
 function reset(){
  clearTimeout(timeout);stop()
  for(const p of [...peers,pending])if(p){p.dead=true;p.pc.close()}
  peers=[];pending=state=null;me=0;pot=0
 }
 function exit(){reset();home()}
 function end(){
  reset()
  app.innerHTML='<h2>Tavolo chiuso</h2><p>Un partecipante ha lasciato la partita o la connessione è caduta.</p>'+btn('menu','Gioca con amici')+btn('exit','Menu principale')
 }
 function menu(){
  reset()
  app.innerHTML='<small>Stessa rete Wi-Fi</small><h2>Gioca con amici</h2><p>Da 2 a 15 persone. Tenete il gioco aperto su tutti i dispositivi.</p>'+btn('create','Crea partita LAN','gold')+btn('join','Entra in partita LAN')+btn('exit','Indietro','link')
 }
 function create(){
  app.innerHTML='<small>Gioca con amici</small><h2>Crea partita LAN</h2><form id="config"><label>Ingresso per persona (€)<input id="ante" type="number" inputmode="decimal" required min=".1" max="10000" step=".1" value="0.20"></label><label>Puntata minima (€)<input id="minimum" type="number" inputmode="decimal" required min=".10" max="10000" step=".10" value="0.10"></label><label>Saldo virtuale per giocatore (€)<input id="stack" type="number" inputmode="decimal" required min=".1" max="10000" step=".1" value="10.00"></label><p>Il saldo LAN è separato dal portafoglio personale.</p><button class="gold">Crea tavolo</button></form>'+btn('menu','Indietro','link')
  el('config').onsubmit=e=>{
   e.preventDefault()
   const ante=Math.round(+el('ante').value*100),stack=Math.round(+el('stack').value*100)
   const minimum=Math.round(+el('minimum').value*100)
   if(ante+minimum>stack)return show('Il saldo deve coprire ingresso e puntata minima.')
   host=true;state={ante,minimum,stack,n:1,seq:0};lobby()
  }
 }
 function lobby(){
  stop();clearTimeout(timeout)
  app.innerHTML='<small>Partita LAN · Sei G'+(me+1)+'</small><h2>Tavolo privato</h2><strong>'+state.n+' / 15 giocatori</strong><p>Ingresso '+money(state.ante)+' · Minimo '+money(state.minimum)+' · Saldo LAN '+money(state.stack)+'</p>'+
   (host?((state.n<15?btn('invite','Invita con QR','gold'):'')+(state.n>1?btn('start','Inizia partita'):'<p>Invita almeno un amico.</p>')):'<p>In attesa che G1 avvii la partita…</p>')+btn('leave','Lascia tavolo','link')
 }
 function leave(){if(confirm('Uscire e chiudere il tavolo per tutti?'))exit()}
 function send(p,obj){if(p.ch.readyState==='open')p.ch.send(JSON.stringify(obj))}
 function sync(){
  peers.forEach((p,i)=>send(p,{id:i+1,state}))
  if(state.bal)render();else lobby()
 }
 function connect(p,ch){
  p.ch=ch
  ch.onopen=()=>{
   if(p.dead)return
   clearTimeout(timeout);stop();pending=null;peers.push(p)
   if(host){state.n=peers.length+1;sync()}
  }
  ch.onclose=()=>{if(!p.dead)lost(p)}
  ch.onmessage=e=>{
   if(p.dead||typeof e.data!=='string'||e.data.length>5000)return
   let msg
   try{msg=JSON.parse(e.data)}catch{return}
   if(host){if(msg.seq===state.seq)play(peers.indexOf(p)+1,msg.b);return}
   const s=msg?.state
   if(!s||![s.n,msg.id,s.seq,s.ante,s.minimum,s.stack].every(Number.isSafeInteger)||s.minimum<10||s.minimum%10||s.n<2||s.n>15||msg.id<1||msg.id>=s.n)return
   if(s.bal&&(!Array.isArray(s.bal)||s.bal.length!==s.n||![...s.bal,s.pot,s.turn].every(Number.isSafeInteger)||s.turn<0||s.turn>=s.n))return
   if(s.last&&(![s.last.i,s.last.b,s.last.by].every(Number.isSafeInteger)||s.last.i<0||s.last.i>39||s.last.by<0||s.last.by>=s.n))return
   me=msg.id;state=s
   if(state.bal)render();else lobby()
  }
 }
 function lost(p){
  if(p.dead)return
  if(p===pending){const reason=p.pc.connectionState==='failed'?'Il browser non ha stabilito il collegamento diretto.':'Tempo di connessione scaduto.';cancel();show(reason+' Crea un nuovo invito oppure prova a invertire i telefoni.')}
  else if(host&&!state.bal){
   p.dead=true;p.pc.close();peers=peers.filter(x=>x!==p);state.n=peers.length+1
   if(!pending)sync()
  }else end()
 }
 function cancel(){
  stop();clearTimeout(timeout)
  if(pending){pending.dead=true;pending.pc.close();pending=null}
  if(host)sync();else menu()
 }
 function pair(){
  const pc=new RTCPeerConnection({iceServers:[]})
  const p=pending={pc}
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')lost(p)}
  return p
 }
 async function local(p,desc){
  await p.pc.setLocalDescription(desc)
  if(p.pc.iceGatheringState!=='complete')await new Promise(resolve=>{
   p.pc.onicegatheringstatechange=()=>{if(p.pc.iceGatheringState==='complete')resolve()}
   setTimeout(resolve,4500)
  })
  if(!p.pc.localDescription?.sdp.includes('a=candidate:'))throw Error()
  return codeTools.pack(p.pc.localDescription.sdp)
 }
 function panel(title,tip,scan){
  app.innerHTML='<small>Connessione LAN</small><h2>'+title+'</h2><p>'+tip+'</p><canvas hidden id="qr"></canvas><div id="reader">'+(scan?'<button id="scanNow" class="gold" onclick="lan.scan()">'+scan+'</button>'+'<video id="cam" muted playsinline hidden></video><div id="cameraTools" hidden></div><label class="photoPick">Leggi QR da immagine<input type="file" accept="image/*" onchange="lan.photo(this)"></label><details><summary>Incolla dati di connessione</summary><textarea id="incoming" aria-label="Dati ricevuti"></textarea>'+btn('paste','Collega')+'</details>':'')+'</div><p id="feedback" role="status"></p>'+btn('cancel','Annulla','link')
 }
 async function display(data){
  const q=el('qr')
  await codeTools.QR.toCanvas(q,data,{errorCorrectionLevel:'L',width:720,margin:4})
  q.removeAttribute('style')
  q.hidden=false
  q.insertAdjacentHTML('afterend','<details><summary>Copia dati di connessione</summary><textarea readonly id="outgoing" aria-label="Dati da condividere"></textarea></details>')
  el('outgoing').value=data
  el('outgoing').onclick=e=>e.target.select()
 }
 async function invite(){
  panel('Invita un amico','Sul secondo telefono scegli “Entra in partita LAN” e scansiona questo QR. Poi leggi la risposta.','Scansiona risposta')
  el('reader').hidden=true
  let p
  try{
   p=pair();connect(p,p.pc.createDataChannel('piattino'))
   const data=await local(p,await p.pc.createOffer())
   if(p!==pending)return
   await display(data);el('reader').hidden=false
  }catch{if(p===pending||!p){cancel();show('Impossibile creare il QR. Controlla la rete locale e il supporto WebRTC.')}}
 }
 function join(){
  host=false
  panel('Entra in partita LAN','Scansiona il QR di chi ha creato il tavolo.','Scansiona invito')
 }
 function paste(){receive(el('incoming').value.trim())}
 async function receive(data){
  let sdp
  try{
   if(!data.startsWith('PT1')||data.length>5000)throw Error()
   sdp=codeTools.unpack(data)
   if(!sdp.includes(host?'a=setup:active':'a=setup:actpass'))throw Error()
  }catch{el('feedback').textContent='QR non valido. Usa il QR di '+(host?'risposta.':'invito.');return}
  stop()
  let p=pending
  try{
   if(!host){if(!window.RTCPeerConnection){cancel();show("WebRTC non disponibile.");return}p=pair();p.pc.ondatachannel=e=>connect(p,e.channel)}
   panel('Connessione…','Tieni aperta questa schermata.')
   // During manual signalling keep ICE open for peer-reflexive candidates.
   // The host can initiate checks as soon as it reads the answer.
   if(!host){
    p.remoteCandidates=sdp.split(/\r?\n/).filter(line=>line.startsWith('a=candidate:')).map(line=>line.slice(2))
    sdp=sdp.replace(/^a=(?:candidate:.*|end-of-candidates)\r?\n/gm,'')
    if(!sdp.includes('a=ice-options:trickle'))sdp=sdp.replace(/^a=ice-ufrag:/m,'a=ice-options:trickle\r\na=ice-ufrag:')
   }
   await p.pc.setRemoteDescription({type:host?'answer':'offer',sdp})
   if(!host){
    const data=await local(p,await p.pc.createAnswer())
    if(p!==pending)return
    panel('QR di risposta','Fai scansionare questo QR a chi ha creato il tavolo.')
    await display(data)
    if(p!==pending)return
    el('qr').insertAdjacentHTML('afterend',btn('confirmScan','Il QR è stato letto','gold')+'<p>Se il tavolo non si apre da solo, premi il pulsante dopo la seconda scansione.</p>')
   }
   if(p===pending)timeout=setTimeout(()=>lost(p),90000)
  }catch{if(p===pending){cancel();show('Invito non valido o scaduto. Riprova con un nuovo QR.')}}
 }
 async function confirmScan(){
  const p=pending
  if(!p||host||!p.remoteCandidates)return
  panel('Connessione…','Tieni aperta questa schermata.')
  const list=p.remoteCandidates
  p.remoteCandidates=null
  const checks=await Promise.allSettled(list.map(candidate=>p.pc.addIceCandidate({candidate,sdpMLineIndex:0})))
  if(p!==pending)return
  if(checks.every(r=>r.status==='rejected'))return lost(p)
  clearTimeout(timeout)
  timeout=setTimeout(()=>lost(p),30000)
 }
 let cameraRun=0
 function decode(source,w,h){
  if(!w||!h)return
  const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(w,h))
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(source,0,0,canvas.width,canvas.height)
  return codeTools.jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,{inversionAttempts:'dontInvert'})?.data
 }
 async function photo(input){
  const file=input.files[0]
  if(!file)return
  stop()
  const url=URL.createObjectURL(file)
  try{
   const img=new Image()
   img.src=url;await img.decode()
   if(!input.isConnected)return
   const data=decode(img,img.naturalWidth,img.naturalHeight)
   if(!data)throw Error()
   receive(data)
  }catch{if(input.isConnected)el('feedback').textContent='QR illeggibile. Ritaglia la schermata intorno al QR lasciando il bordo bianco.'}
  finally{URL.revokeObjectURL(url);input.value=''}
 }
 async function scan(deviceId){
  stop()
  const run=cameraRun,video=el('cam'),feedback=el('feedback')
  feedback.textContent=''
  try{
   const media=await navigator.mediaDevices.getUserMedia({video:{
    ...(deviceId?{deviceId:{exact:deviceId}}:{facingMode:{ideal:'environment'}}),
    width:{ideal:1920},height:{ideal:1080}
   }})
   if(!video.isConnected||run!==cameraRun){media.getTracks().forEach(t=>t.stop());return}
   stream=media;video.srcObject=media;video.hidden=false;await video.play()
   if(stream!==media)return
   const track=media.getVideoTracks()[0],tools=el('cameraTools')
   tools.hidden=false;tools.innerHTML='<p>Inquadra tutto il QR con il bordo bianco. Se è sfocato, allontana lentamente il telefono.</p>'
   el('qr').hidden=true
   el('scanNow').textContent='Riavvia fotocamera'
   video.scrollIntoView({block:'center'})
   const modes=track.getCapabilities?.().focusMode||[]
   const focus=mode=>track.applyConstraints({advanced:[{focusMode:mode}]}).catch(()=>{})
   if(modes.includes('continuous'))await focus('continuous')
   if(stream!==media)return
   if(modes.includes('single-shot')){
    const button=document.createElement('button')
    button.textContent='Metti a fuoco'
    button.onclick=async()=>{
     await focus('single-shot')
     if(modes.includes('continuous'))setTimeout(()=>{if(stream===media)focus('continuous')},1200)
    }
    tools.append(button)
   }
   navigator.mediaDevices.enumerateDevices?.().then(list=>{
    if(stream!==media)return
    const cams=list.filter(d=>d.kind==='videoinput'&&d.deviceId)
    if(cams.length<2)return
    const select=document.createElement('select')
    select.setAttribute('aria-label','Cambia fotocamera')
    select.add(new Option('Cambia fotocamera',''))
    cams.forEach((d,i)=>select.add(new Option(d.label||'Fotocamera '+(i+1),d.deviceId)))
    select.onchange=()=>{if(select.value)scan(select.value)}
    tools.prepend(select)
   }).catch(()=>{})
   function read(){
    if(stream!==media||!video.isConnected)return
    let data
    try{if(video.readyState>=2)data=decode(video,video.videoWidth,video.videoHeight)}catch{}
    if(data?.startsWith('PT1')){stop();receive(data);return}
    setTimeout(read,220)
   }
   read()
  }catch{
   if(run!==cameraRun)return
   stop();feedback.textContent='Fotocamera non disponibile. Riprova o scegli una schermata del QR.'
  }
 }
 function start(){
  if(!host||state.n<2||pending)return
  cards=[]
  Object.assign(state,{pot:state.n*state.ante,bal:Array(state.n).fill(state.stack-state.ante),last:null,turn:0,seq:state.seq+1})
  state.done=state.stack===state.ante
  sync()
 }
 function play(id,b){
  const s=state
  if(!s.bal||s.done||s.turn!==id||!Number.isSafeInteger(b)||b<Math.min(s.minimum,s.pot)||b%10||b>Math.min(s.pot,s.bal[id]))return
  if(!cards.length)cards=Array.from({length:40},(_,i)=>i)
  const i=cards.splice(Math.floor(Math.random()*cards.length),1)[0],d=i%10>=5?b:-b
  s.pot-=d;s.bal[id]+=d;s.last={by:id,b,i};s.seq++
  s.done=!s.pot||!s.bal.some(x=>x>=Math.min(s.minimum,s.pot))
  if(!s.done)do{s.turn=(s.turn+1)%s.n}while(s.bal[s.turn]<Math.min(s.minimum,s.pot))
  sync()
 }
 function wager(b){
  if(host)play(0,b)
  else{send(peers[0],{b,seq:state.seq});el('controls').textContent='Puntata inviata…'}
 }
 function render(){
  const s=state,l=s.last
  count=s.n;pot=s.pot;turn=l?l.by:s.turn
  const floor=Math.min(s.minimum,pot),mine=s.bal[me],limit=Math.min(pot,mine)
  app.innerHTML='<div class="row"><div><small>Piatto</small><strong>'+money(pot)+'</strong></div><div><small>Tu · G'+(me+1)+'</small><strong>'+money(mine)+'</strong></div></div><div class="table">'+seats()+'<div class="board" id="board">'+(l?card(l.i):'<span class="card back"></span>')+'</div><div class="stake" id="stake"></div></div><div id="result" aria-live="polite"></div><div id="controls"></div>'+btn('leave','Lascia tavolo','link')
  for(let i=0;i<count;i++){
   el('s'+i).textContent=i===me?'Tu':'G'+(i+1)
   el('s'+i).classList.toggle('active',!s.done&&i===s.turn)
  }
  if(l){
   const win=l.i%10>=5
   transfer(l.b,win)
   el('s'+l.by).classList.remove('active')
   if(!s.done)el('s'+s.turn).classList.add('active')
   el('result').textContent='G'+(l.by+1)+' · '+el('board').firstChild.ariaLabel+' · '+(win?'+':'−')+money(l.b)
  }else cash(floor)
  const c=el('controls')
  if(s.done){c.innerHTML=(pot?'Nessun saldo copre la puntata':'Piatto svuotato')+(host?btn('start','Nuovo giro · Ripristina saldi','gold'):' · Attendi G1');return}
  if(s.turn!==me){c.textContent='Tocca a G'+(s.turn+1)+' · Minimo '+money(floor);return}
  c.innerHTML='<form id="lanbet"><label>Tocca a te · '+(pot<s.minimum?'Solo piattino':'Minimo '+money(floor))+'<input id="amount" type="number" inputmode="decimal" min="'+floor/100+'" step=".10" required max="'+limit/100+'" value="'+(floor/100).toFixed(2)+'"></label><div class="row"><button class="gold">Punta</button><button type="button" id="all" '+(mine<pot?'disabled':'')+'>Piattino</button></div></form>'
  el('all').onclick=()=>wager(pot)
  el('amount').oninput=e=>{if(e.target.validity.valid)cash(Math.round(e.target.value*100))}
  el('lanbet').onsubmit=e=>{e.preventDefault();wager(Math.round(el('amount').value*100))}
 }
 return {menu,create,join,invite,start,confirmScan,scan,photo,paste,cancel,exit,leave}
})()

