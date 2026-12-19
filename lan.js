const lan=(()=>{
 let host,peers=[],peer,state,me,cards,timeout,code
 const btn=(name,label,style='')=>'<button class="'+style+'" onclick="lan.'+name+'()">'+label+'</button>'
 function reset(){
  clearTimeout(timeout)
  const old=peer;peer=null;peers=[];state=null;me=0;pot=0
  old?.destroy()
 }
 function exit(){reset();home()}
 function end(){
  reset()
  app.innerHTML='<h2>Tavolo chiuso</h2><p>Un partecipante ha lasciato la partita o la connessione è caduta.</p>'+btn('menu','Gioca con amici')+btn('exit','Menu principale')
 }
 function menu(){
  reset()
  if(!cleanNick(localNick))return personal(menu)
  app.innerHTML='<h2>Gioca con amici</h2>'+btn('roomMenu','Partita LAN','gold')+btn('soon','Partita multiplayer')+btn('exit','Indietro','link')
 }
 function soon(){show('<h2>Coming soon</h2>')}
 function roomMenu(){
  reset()
  app.innerHTML='<small>Da 2 a 15 giocatori</small><h2>Partita LAN</h2>'+btn('create','Crea partita','gold')+btn('join','Entra in partita')+btn('menu','Indietro','link')
 }
 function create(){
  app.innerHTML='<small>Gioca con amici</small><h2>Crea partita</h2><form id="config"><label>Ingresso per persona (€)<input id="ante" type="number" inputmode="decimal" required min=".1" max="10000" step=".1" value="0.20"></label><label>Puntata minima (€)<input id="minimum" type="number" inputmode="decimal" required min=".10" max="10000" step=".10" value="0.10"></label><label>Saldo virtuale per giocatore (€)<input id="stack" type="number" inputmode="decimal" required min=".1" max="10000" step=".1" value="10.00"></label><label>Numero massimo di giocatori<input id="limit" type="number" min="2" max="15" step="1" required value="15" inputmode="numeric"></label><p>Il saldo del tavolo è separato dal portafoglio personale.</p><button class="gold">Crea tavolo</button></form>'+btn('roomMenu','Indietro','link')
  el('config').onsubmit=e=>{
   e.preventDefault()
   const ante=Math.round(+el('ante').value*100),stack=Math.round(+el('stack').value*100)
   const minimum=Math.round(+el('minimum').value*100)
   if(ante+minimum>stack)return show('Il saldo deve coprire ingresso e puntata minima.')
   host=true;state={players:[localNick],ante,minimum,stack,limit:+el('limit').value,n:1,seq:0};openRoom()
  }
 }
 function lobby(){
  clearTimeout(timeout)
  app.innerHTML='<small>Codice tavolo</small><h2 id="room">'+code+'</h2><strong>'+state.n+' / '+state.limit+' giocatori</strong><p id="roster"></p><p>Ingresso '+money(state.ante)+' · Minimo '+money(state.minimum)+' · Saldo '+money(state.stack)+'</p>'+
   (host?'<p>Comunica il codice solo ai tuoi amici.</p>'+(state.n>1?btn('start','Inizia partita','gold'):'<p>In attesa di un amico…</p>'):'<p>In attesa dell’avvio della partita…</p>')+btn('leave','Lascia tavolo','link leaveTable')
  el('roster').textContent=state.players.map((n,i)=>n+(i===me?' (tu)':'')).join(' · ')
 }
 function leave(){if(confirm('Uscire e chiudere il tavolo per tutti?'))exit()}
 function join(){
  app.innerHTML='<small>Gioca con amici</small><h2>Entra al tavolo</h2><form id="enter"><label>Codice di 6 cifre<input autocomplete="off" id="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required placeholder="000000"></label><button class="gold">Entra</button></form>'+btn('roomMenu','Indietro','link')
  el('enter').onsubmit=e=>{e.preventDefault();host=false;openRoom(el('pin').value)}
 }
 function fail(message){
  reset()
  app.innerHTML='<h2>Collegamento</h2><p>'+message+'</p>'+btn('menu','Riprova','gold')+btn('exit','Esci','link')
 }
 function openRoom(pin,attempt=0){
  if(typeof RTCPeerConnection!=='function')return fail('WebRTC non disponibile. Apri il gioco direttamente in Safari o Chrome aggiornato.')
  if(!navigator.onLine)return fail('Per entrare al tavolo serve una connessione Internet.')
  code=pin||String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)
  const room='piattino-v1-'+code
  app.innerHTML='<h2>Connessione…</h2><p id="step">Contatto PeerJS…</p>'+btn('menu','Annulla','link')
  const client=peer=new Peer(host?room:'pplayer-'+crypto.getRandomValues(new Uint32Array(4)).join('-'),{secure:true})
  const active=()=>client===peer
  clearTimeout(timeout)
  timeout=setTimeout(()=>{if(active())fail('Tempo scaduto. Verifica Internet e tieni entrambe le app aperte.')},30000)
  client.on('open',()=>{
   if(!active()||!el('step'))return
   if(host){clearTimeout(timeout);lobby()}
   else{
    el('step').textContent='Collegamento al tavolo '+code+'…'
    attach(client.connect(room,{reliable:true,serialization:'json',metadata:{nick:localNick}}))
   }
  })
  client.on('connection',ch=>{
   if(!active()||!host){ch.close();return}
   attach(ch)
  })
  client.on('disconnected',()=>{
   if(active()&&!state?.bal&&!client.destroyed){
    try{client.reconnect()}catch{fail('Servizio di collegamento non disponibile. Riprova.')}
   }
  })
  client.on('error',e=>{
   if(!active())return
   if(host&&e.type==='unavailable-id'&&attempt<5&&!peers.length){
    peer=null;client.destroy();openRoom(null,attempt+1);return
   }
   if(e.type==='peer-unavailable')return fail('Tavolo non trovato. Controlla le sei cifre e verifica che chi ospita sia ancora nella sala.')
   if(host&&state?.n&& !el('step')&&e.type==='webrtc')return
   if(state?.bal&&e.type==='network')return
   fail('Connessione non riuscita. Verifica Internet e riprova con entrambe le app in primo piano.')
  })
  function attach(ch){
   if(!ch)return fail('Impossibile contattare il tavolo.')
   const p={ch,nick:cleanNick(ch.metadata?.nick)}
   ch.on('open',()=>{
    if(!active())return ch.close()
    if(host&&(state.bal||peers.length>=state.limit-1)){
     ch.send({closed:true});setTimeout(()=>ch.close(),500);return
    }
    peers.push(p)
    if(host){state.n=peers.length+1;sync()}
   })
   ch.on('data',msg=>{
    if(!active()||!peers.includes(p)||!msg||typeof msg!=='object')return
    if(!host&&msg.closed)return fail('Tavolo pieno o partita già iniziata.')
    receive(p,msg)
   })
   function lost(){
    if(!active()||p.dead)return
    p.dead=true
    if(!peers.includes(p)){if(!host)fail('Collegamento al tavolo non riuscito. Riprova.');return}
    if(host&&!state.bal){peers=peers.filter(x=>x!==p);state.n=peers.length+1;sync()}
    else end()
   }
   ch.on('close',lost);ch.on('error',lost)
  }
 }
 function send(p,obj){if(p.ch.open)p.ch.send(obj)}
 function sync(){
  state.players=[state.players[0],...peers.map((p,i)=>p.nick||'Ospite '+(i+2))]
  peers.forEach((p,i)=>send(p,{id:i+1,state}))
  if(state.bal)render();else lobby()
 }
 function receive(p,msg){
  if(host){if(msg.seq===state.seq)play(peers.indexOf(p)+1,msg.b);return}
  if(!Number.isInteger(msg.state?.limit)||msg.state.limit<2||msg.state.limit>15)return
   const s=msg?.state
   if(!s||![s.n,msg.id,s.seq,s.ante,s.minimum,s.stack].every(Number.isSafeInteger)||s.minimum<10||s.minimum%10||s.n<2||s.n>15||msg.id<1||msg.id>=s.n)return
   if(s.bal&&(!Array.isArray(s.bal)||s.bal.length!==s.n||![...s.bal,s.pot,s.turn].every(Number.isSafeInteger)||s.turn<0||s.turn>=s.n))return
   if(s.last&&(![s.last.i,s.last.b,s.last.by].every(Number.isSafeInteger)||s.last.i<0||s.last.i>39||s.last.by<0||s.last.by>=s.n))return
   s.players=Array.from({length:s.n},(_,i)=>cleanNick(s.players?.[i])||'Ospite '+(i+1))
   me=msg.id;state=s
   clearTimeout(timeout)
   if(state.bal)render();else lobby()
 }
 function start(){
  if(!host||state.n<2)return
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
  app.innerHTML='<div class="row"><div><small>Piatto</small><strong>'+money(pot)+'</strong></div><div><small><span id="myNick"></span></small><strong>'+money(mine)+'</strong></div></div><div class="table">'+seats()+'<div class="board" id="board">'+(l?card(l.i):'<span class="card back"></span>')+'</div><div class="stake" id="stake"></div></div><div id="result" aria-live="polite"></div><div id="controls"></div>'+btn('leave','Lascia tavolo','link leaveTable')
  el('myNick').textContent=s.players[me]
  for(let i=0;i<count;i++){
   const seat=el('s'+i)
   seat.title=s.players[i]
   seat.textContent=seat.title
   seat.classList.add('named')
   if(i===me)seat.classList.add('mine')
   if(count>9)seat.classList.add('crowded')
   seat.style.setProperty('--letters',Math.max(5,Array.from(seat.title).length))
   el('s'+i).classList.toggle('active',!s.done&&i===s.turn)
  }
  if(l){
   const win=l.i%10>=5
   transfer(l.b,win)
   el('s'+l.by).classList.remove('active')
   if(!s.done)el('s'+s.turn).classList.add('active')
   el('result').textContent=s.players[l.by]+' · '+el('board').firstChild.ariaLabel+' · '+(win?'+':'−')+money(l.b)
  }else cash(floor)
  const c=el('controls')
  if(s.done){c.innerHTML=(pot?'Nessun saldo copre la puntata':'Piatto svuotato')+(host?btn('start','Nuovo giro · Ripristina saldi','gold'):' · Attendi il nuovo giro');return}
  if(s.turn!==me){c.textContent='Tocca a '+s.players[s.turn];return}
  c.innerHTML='<form id="lanbet"><label><b class="yourTurn">Tocca a te</b><input id="amount" type="number" inputmode="decimal" min="'+floor/100+'" step=".10" required max="'+limit/100+'" value="'+(floor/100).toFixed(2)+'"></label><div class="row"><button class="gold">Punta</button><button type="button" id="all" '+(mine<pot?'disabled':'')+'>Piattino</button></div></form>'
  const actions=el('lanbet').querySelector('.row')
  actions.id='betActions'
  actions.firstElementChild.setAttribute('form','lanbet')
  c.after(actions)
  el('all').onclick=()=>wager(pot)
  el('amount').oninput=e=>{if(e.target.validity.valid)cash(Math.round(e.target.value*100))}
  el('lanbet').onsubmit=e=>{e.preventDefault();wager(Math.round(el('amount').value*100))}
 }
 return {menu,roomMenu,soon,create,join,start,exit,leave}
})()



