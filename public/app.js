const socket = io();
const $ = id => document.getElementById(id);
const sections = ["home","hostSetup","joinPanel","hostRoom","hostGame","playerWait","finished"];
function show(id){sections.forEach(x=>$(x).classList.toggle("hidden",x!==id));}
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>show("home"));
$("showHost").onclick=()=>show("hostSetup"); $("showJoin").onclick=()=>show("joinPanel");
const starter = [
 {question:"Toyota avtomobil markası hansı ölkədə yaradılıb?",options:["ABŞ","Almaniya","Yaponiya","İtaliya"],correct:2},
 {question:"Ferrari şirkətinin qurucusu kimdir?",options:["Enzo Ferrari","Henry Ford","Ferdinand Porsche","Soichiro Honda"],correct:0},
 {question:"Ford Model T ilk dəfə hansı ildə istehsal olunub?",options:["1898","1908","1918","1928"],correct:1},
 {question:"“Leyli və Məcnun” operasının bəstəkarı kimdir?",options:["Qara Qarayev","Fikrət Əmirov","Üzeyir Hacıbəyli","Arif Məlikov"],correct:2},
 {question:"Azərbaycanın ilk qadın pilotu kim olub?",options:["Sara Aşurbəyli","Leyla Məmmədbəyova","Zərifə Əliyeva","Hökumə Qurbanova"],correct:1},
 {question:"“Xəmsə” əsərinin müəllifi kimdir?",options:["Nizami Gəncəvi","Füzuli","Xaqani","Məhəmməd Füzuli"],correct:0},
 {question:"Həzi Aslanov hansı fəxri ada iki dəfə layiq görülüb?",options:["Azərbaycanın Milli Qəhrəmanı","Sovet İttifaqı Qəhrəmanı","Əmək Qəhrəmanı","Xalq artisti"],correct:1},
 {question:"“My Heart Will Go On” mahnısını kim ifa edib?",options:["Adele","Whitney Houston","Celine Dion","Madonna"],correct:2},
 {question:"“Xaç atası” filminin musiqisini kim bəstələyib?",options:["Hans Zimmer","Nino Rota","John Williams","Ennio Morricone"],correct:1},
 {question:"“Star Wars” musiqisinin bəstəkarı kimdir?",options:["John Williams","Danny Elfman","James Horner","Howard Shore"],correct:0}
];
$("questionsInput").value=JSON.stringify(starter,null,2);
let pin=null, role=null, myName="", hostState=null, myTurn=false;
function renderPlayers(target,list){$(target).innerHTML=list.map(p=>`<div class="player-row"><span>${escapeHtml(p.name)}</span><b>${p.score} xal</b></div>`).join("")||'<div class="muted">Hələ iştirakçı yoxdur.</div>';}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("createRoom").onclick=()=>{
 try{const questions=JSON.parse($("questionsInput").value);socket.emit("create-room",{questions},res=>{if(!res?.ok){$("setupError").textContent=res?.error||"Xəta";return;}pin=res.pin;role="host";$("hostPin").textContent=pin;const joinUrl=location.origin+"/?room="+pin;$("qr").innerHTML="";new QRCode($("qr"),{text:joinUrl,width:110,height:110});show("hostRoom");});}
 catch(e){$("setupError").textContent="JSON formatını yoxlayın: "+e.message;}
};
$("joinBtn").onclick=()=>{const p=$("pinInput").value.trim(),n=$("nameInput").value.trim();socket.emit("join-room",{pin:p,name:n},res=>{if(!res?.ok){$("joinError").textContent=res?.error||"Qoşulmaq mümkün olmadı";return;}pin=p;role="player";myName=n;$("playerName").textContent=n;show("playerWait");$("playerWaitText").textContent="Aparıcının oyunu başlatmasını gözləyirik...";});};
$("startBtn").onclick=()=>socket.emit("start-game",{pin});
$("buzzBtn").onclick=()=>{if(!pin)return;$("buzzBtn").disabled=true;$("buzzBtn").textContent="GÖZLƏYİN...";socket.emit("buzz",{pin});};
$("nextPlayerBtn").onclick=()=>socket.emit("next-player",{pin});
$("nextQuestionBtn").onclick=()=>socket.emit("next-question",{pin});
$("endBtn").onclick=()=>socket.emit("end-game",{pin});
socket.on("host-error",msg=>$("hostError").textContent=msg);
socket.on("state",state=>{
 if(role!=="player")return;
 if(state.status==="playing"){
   $("playerWaitText").textContent=state.phase==="buzzer"?"Hazır ol! İlk basan cavab verir.":state.buzzed?`${state.buzzed.name} cavab verir.`:"";
   if(state.phase==="buzzer"){myTurn=false;$("answerArea").classList.add("hidden");const alreadyTried=(state.excluded||[]).includes(socket.id);$("buzzBtn").disabled=alreadyTried;$("buzzBtn").textContent=alreadyTried?"BU SUALDA CAVAB VERMİSƏN":"CAVAB VER!";$("buzzBtn").classList.remove("hidden");$("playerMessage").textContent=alreadyTried?"Bu sualda ikinci dəfə cavab hüququ ala bilməzsən. Növbəti sualı gözlə.":"Sualı böyük ekrandan izlə və ilk sən bas!";}
   else if(state.buzzed?.id===socket.id && state.phase==="answering"){ $("buzzBtn").classList.add("hidden");}
   else {$("buzzBtn").classList.add("hidden");$("answerArea").classList.add("hidden");$("playerMessage").textContent=state.buzzed?`${state.buzzed.name} cavab seçir.`:"Cavab hüququ gözlənilir.";}
   if(state.phase==="answered-wrong"||state.phase==="answered-correct"){$("buzzBtn").classList.add("hidden");$("answerArea").classList.add("hidden");$("playerMessage").textContent=state.lastResult?.correct?"Düzgün cavab!":"Cavab qeydə alındı.";}
 }else if(state.status==="finished"){renderPlayers("finalScores",state.scores);show("finished");}
});
socket.on("your-turn",data=>{myTurn=true;$("buzzBtn").classList.add("hidden");$("answerArea").classList.remove("hidden");$("playerQuestion").textContent=data.question;$("playerMessage").textContent="Sən birinci oldun! Cavabını seç."; $("answerOptions").innerHTML="";data.options.forEach((opt,i)=>{const b=document.createElement("button");b.className="answer";b.textContent="ABCD"[i]+". "+opt;b.onclick=()=>{if(!myTurn)return;myTurn=false;[...$("answerOptions").children].forEach(x=>x.disabled=true);socket.emit("submit-answer",{pin,choice:i});$("playerMessage").textContent="Cavab göndərildi. Aparıcının nəticəsini gözlə.";};$("answerOptions").appendChild(b);});});
socket.on("answer-result",r=>{$("playerMessage").textContent=r.correct?"🎉 Düzgün cavab! +1000 xal":"Bu dəfə alınmadı. Aparıcı növbəti oyunçunu seçə bilər.";});
socket.on("host-state",s=>{
 if(role!=="host")return;hostState=s;
 if(s.status==="lobby"){show("hostRoom");$("playerCount").textContent=s.players.length;renderPlayers("players",s.players);return;}
 if(s.status==="finished"){renderPlayers("finalScores",s.scores);show("finished");return;}
 show("hostGame");$("gamePin").textContent=s.pin;$("progress").textContent=`Sual ${s.index+1} / ${s.total}`;$("hostQuestion").textContent=s.question;renderPlayers("hostPlayers",s.players);
 $("nextPlayerBtn").classList.toggle("hidden",s.phase!=="answered-wrong");$("nextQuestionBtn").classList.toggle("hidden",s.phase!=="answered-correct");
 if(s.phase==="buzzer"){$("hostStatus").textContent="İlk cavabı gözləyirik...";$("hostResult").textContent="";}
 if(s.phase==="answering"){$("hostStatus").textContent=`${s.buzzed?.name||"Oyunçu"} cavab seçir...`;$("hostResult").textContent="";}
 if(s.phase==="answered-wrong"){$("hostStatus").textContent="Yanlış cavab. Növbəti oyunçunu seçə bilərsiniz.";$("hostResult").textContent=`${s.lastResult.name} — yanlış cavab. Düzgün variant: ${"ABCD"[s.lastResult.correctIndex]}. ${s.options[s.lastResult.correctIndex]}`;}
 if(s.phase==="answered-correct"){$("hostStatus").textContent="Düzgün cavab! Növbəti suala keçə bilərsiniz.";$("hostResult").textContent=`${s.lastResult.name} +1000 xal`;}
});
const params=new URLSearchParams(location.search);if(params.get("room")){$("pinInput").value=params.get("room");show("joinPanel");}
