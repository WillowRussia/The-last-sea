"use strict";
// Original 128-second score; notes and reverb wrap around the loop.
const CinemaAudio=(()=>{
 const rate=22050,tau=2*Math.PI,beat=.5,bars=64,duration=bars*4*beat;
 const hz=n=>440*2**((n-69)/12);
 let music=null,enabled=false,pending=false,serial=0,effectsOn=false;
 const effects={},tracks={};
 let musicGain=.68,effectGain=.4;
 function wav(samples){
  const n=samples.length,buffer=new ArrayBuffer(44+n*2),view=new DataView(buffer);
  function put(offset,s){for(let i=0;i<s.length;i++)view.setUint8(offset+i,s.charCodeAt(i))}
  put(0,"RIFF");view.setUint32(4,36+n*2,true);put(8,"WAVE");put(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);put(36,"data");view.setUint32(40,n*2,true);
  for(let i=0;i<n;i++)view.setInt16(44+i*2,Math.round(32767*Math.max(-.95,Math.min(.95,samples[i]))),true);
  return URL.createObjectURL(new Blob([buffer],{type:"audio/wav"}));
 }
 function voice(buffer,at,midi,len,gain,type="piano"){
  const n=Math.round(len*rate),start=Math.round(at*rate),w=tau*hz(midi)/rate,L=buffer.length;
  const attack=Math.max(1,Math.round(rate*(type==="pad"?.22:type==="bass"?.035:.018))),release=Math.max(1,Math.round(rate*(type==="pad"?.6:.19)));
  for(let i=0;i<n;i++){
   const p=i*w,t=i/n,env=Math.min(1,i/attack,(n-i)/release)*(type==="pad"?.9:Math.exp(-2.2*t));
   const harmonic=type==="pad"?Math.sin(p)+.12*Math.sin(2*p)+.04*Math.sin(3*p):type==="bass"?Math.sin(p)+.16*Math.sin(2*p):Math.sin(p)+.25*Math.sin(2*p)*Math.exp(-3*t)+.07*Math.sin(3*p)*Math.exp(-5*t);
   buffer[(start+i)%L]+=gain*env*harmonic;
  }
 }
 function soundtrack(){
  const samples=new Float32Array(Math.round(duration*rate));
  // C major / A minor with a jazz-inflected, deliberately varied 8-part form.
  const C={r:48,n:[60,64,67,71]},Am={r:45,n:[60,64,67,69]},F={r:41,n:[60,64,65,69]},G={r:43,n:[59,62,65,67]},Dm={r:50,n:[60,62,65,69]},Em={r:40,n:[59,62,64,67]},E={r:40,n:[59,62,64,68]},Gm={r:43,n:[58,62,65,67]},Bb={r:46,n:[58,62,65,69]};
  const progression=[
   [C,Am,F,G,C,Em,Dm,G],
   [C,Am,Dm,G,Em,Am,F,G],
   [Am,Em,F,C,Dm,Am,F,E],
   [Am,F,C,G,Dm,Em,F,G],
   [F,G,Em,Am,Dm,G,C,C],
   [Dm,Gm,Bb,F,Dm,Am,E,Am],
   [F,C,Am,Em,Dm,F,G,G],
   [C,Em,Am,F,Dm,G,C,G]
  ];
  const motifs=[
   [[0,2],[1.5,1],[2.5,3],[3.5,2]],
   [[0,3],[.75,2],[1.5,1],[2.75,2]],
   [[0,1],[1,2],[2,3],[3,1]],
   [[0,2],[1.25,3],[2.5,1],[3.25,0]],
   [[0,3],[1.5,2],[2.5,3]],
   [[0,1],[.5,2],[1.75,3],[3,2]],
   [[0,2],[1.5,0],[2.25,1],[3,2]],
   [[0,3],[1,2],[2.5,1]]
  ];
  for(let bar=0;bar<bars;bar++){
   const section=bar>>3,k=bar%8,ch=progression[section][k],at=bar*4*beat;
   const dynamics=[.76,.94,.86,.96,1,.75,.9,.72][section];
   for(let j=0;j<ch.n.length;j++)voice(samples,at+j*.027,ch.n[j],2.65,.030*dynamics,"pad");
   voice(samples,at,ch.r,1.05,.105*dynamics,"bass");
   voice(samples,at+1,ch.r+7,.82,.078*dynamics,"bass");
   const arp=section===5?[0,2,1,3]:section%2?[1,2,0,3]:[0,1,2,3];
   for(let j=0;j<4;j++)voice(samples,at+j*.5+.09,ch.n[arp[j]],.72,.040*dynamics);
   if(section!==0||k>=2){
    const motif=motifs[(section+k%3)%motifs.length];
    motif.forEach(([b,i],j)=>{if((k===7&&j===motif.length-1)||(section===5&&k%2&&j===1))return;
     const high=section===4||section===6||(k%4===2&&section!==7),pitch=ch.n[i]+(high?12:0);
     voice(samples,at+b*beat,pitch,.62+(j===0?.12:0),.14*dynamics);
    });
   }
  }
  // Circular echo: the final phrase flows into the first instead of cutting its tail.
  const dry=samples.slice(),N=samples.length,d1=Math.round(.19*rate),d2=Math.round(.37*rate);
  let peak=0;
  for(let i=0;i<N;i++){samples[i]=dry[i]+.16*dry[(i+N-d1)%N]+.075*dry[(i+N-d2)%N];peak=Math.max(peak,Math.abs(samples[i]))}
  const scale=.72/Math.max(.15,peak);
  for(let i=0;i<N;i++)samples[i]*=scale;
  // Match endpoint samples without an audible silence or a hard amplitude jump.
  const seam=Math.round(rate*.035),difference=samples[0]-samples[N-1];
  for(let i=0;i<seam;i++){const weight=(1-i/seam)**2;samples[i]-=difference*.5*weight;samples[N-1-i]+=difference*.5*weight}
  return wav(samples);
 }
 function fxTrack(kind){
  const len=kind==="start"?.48:kind==="ticket"?.19:.075,buf=new Float32Array(Math.round(len*rate));
  if(kind==="start"){voice(buf,0,67,.24,.20);voice(buf,.15,74,.28,.16)}
  else if(kind==="ticket"){voice(buf,0,84,.16,.17)}
  else {for(let i=0;i<buf.length;i++){const t=i/rate;buf[i]=.16*Math.sin(tau*(500*t-900*t*t))*Math.min(1,t/.004)*Math.exp(-65*t)*Math.min(1,(len-t)/.008)}}
  return wav(buf);
 }
 function button(action,label,pressed){const b=document.querySelector('[data-action="'+action+'"]');if(b){b.textContent=label;b.setAttribute("aria-pressed",String(pressed))}}
 function message(value=""){const el=document.getElementById("audioStatus");if(el)el.textContent=value}
 function showMusic(){button("audio",pending?"Музыка: запуск…":enabled?"Музыка: вкл.":"Музыка: выкл.",enabled)}
 function showEffects(){button("effects",effectsOn?"Эффекты: вкл.":"Эффекты: выкл.",effectsOn)}
 function prepareMusic(){
  if(music)return;
  tracks.music=soundtrack();music=new Audio(tracks.music);music.loop=true;music.preload="auto";music.volume=musicGain;
  music.addEventListener("pause",()=>{if(enabled&&!pending){enabled=false;showMusic();message("Музыка прервана. Нажми кнопку, чтобы продолжить.")}});
  music.addEventListener("error",()=>{enabled=false;pending=false;showMusic();message("Не удалось воспроизвести музыку. Попробуй включить её снова.")});
 }
 function prepareEffects(){for(const k of ["click","start","ticket"])if(!effects[k]){tracks[k]=fxTrack(k);effects[k]=new Audio(tracks[k]);effects[k].preload="auto";effects[k].volume=effectGain}}
 async function toggle(){
  if(enabled||pending){serial++;enabled=false;pending=false;if(music)music.pause();showMusic();message();return}
  const attempt=++serial;pending=true;showMusic();message();
  let guard;
  try{
   prepareMusic();
   const started=music.play();await Promise.race([Promise.resolve(started),new Promise((_,reject)=>{guard=setTimeout(()=>reject(new Error("timeout")),6000)})]);
   if(attempt!==serial)return;if(music.paused)throw Error("paused");enabled=true;pending=false;showMusic();
  }catch{if(attempt!==serial)return;enabled=false;pending=false;if(music)music.pause();showMusic();message("Музыка не запустилась. Попробуй ещё раз и проверь звук вкладки.")}
  finally{if(guard)clearTimeout(guard)}
 }
 function effect(kind){
  if(!effectsOn)return;
  try{const a=effects[kind]||effects.click;if(!a)return;a.currentTime=0;const p=a.play();if(p&&p.catch)p.catch(()=>{});}catch{}
 }
 function toggleEffects(){
  effectsOn=!effectsOn;
  try{if(effectsOn){prepareEffects();effect("click")}else Object.values(effects).forEach(a=>a.pause())}
  catch{effectsOn=false;message("Не удалось включить звуковые эффекты.")}
  showEffects();
 }
 function volume(kind,value){const v=Math.max(0,Math.min(1,Number(value)/100));if(!Number.isFinite(v))return;if(kind==="music"){musicGain=v;if(music)music.volume=v}else if(kind==="effects"){effectGain=v;Object.values(effects).forEach(a=>a.volume=v)}}
 // Preparation may run during an idle period, but play is always a direct user action.
 if(typeof requestIdleCallback==="function")requestIdleCallback(()=>{try{prepareMusic()}catch{}},{timeout:2000});
 if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("input",ev=>{const kind=ev.target?.dataset?.volume;if(kind)volume(kind,ev.target.value)});
 return {toggle,toggleEffects,effect,volume};
})();