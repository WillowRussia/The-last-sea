"use strict";
// Original synthesized soundtrack, played through HTMLAudioElement (no autoplay).
const CinemaAudio=(()=>{
 const rate=22050,tau=Math.PI*2;
 let music=null,fx=null,enabled=false,pending=false,serial=0;
 const tracks={};
 function wave(seconds,paint){
  const n=Math.round(seconds*rate),buffer=new ArrayBuffer(44+n*2),view=new DataView(buffer);
  const write=(offset,s)=>{for(let i=0;i<s.length;i++)view.setUint8(offset+i,s.charCodeAt(i))};
  write(0,"RIFF");view.setUint32(4,36+n*2,true);write(8,"WAVE");write(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);write(36,"data");view.setUint32(40,n*2,true);
  for(let i=0;i<n;i++)view.setInt16(44+i*2,Math.round(32767*Math.max(-.95,Math.min(.95,paint(i/rate)))),true);
  return URL.createObjectURL(new Blob([buffer],{type:"audio/wav"}));
 }
 const hz=n=>440*2**((n-69)/12);
 function note(t,n,d){if(t<0||t>=d)return 0;const p=tau*hz(n)*t,e=Math.min(1,t/Math.min(.025,d*.15))*Math.min(1,(d-t)/Math.min(.14,d*.35))*Math.exp(-1.6*t/d);return e*(Math.sin(p)+.27*Math.sin(2*p)+.09*Math.sin(3*p))/1.36}
 function soundtrack(){
  const beat=.48,melody=[64,67,71,69,67,64,62,64,65,69,72,71,69,65,64,62,67,71,74,72,71,67,65,64,62,65,69,67,65,64,62,60],roots=[48,53,55,50,48,53,55,48],chords=[[0,4,7],[0,4,7],[0,4,7],[0,3,7],[0,4,7],[0,4,7],[0,4,7],[0,4,7]];
  return wave(beat*melody.length,t=>{
   const i=Math.floor(t/beat),local=t-i*beat,bar=Math.floor(i/4),barT=t-bar*4*beat;
   return .27*note(local,melody[i],beat*.97)+.13*note(barT,roots[bar],beat*3.9)+chords[bar].reduce((v,k)=>v+.035*note(barT,roots[bar]+12+k,beat*3.9),0);
  });
 }
 function effectTrack(kind){
  if(kind==="start")return wave(.48,t=>.32*note(t,72,.25)+.30*note(t-.14,79,.32));
  if(kind==="ticket")return wave(.25,t=>.32*note(t,84,.22)+.12*note(t-.05,88,.18));
  return wave(.11,t=>.35*note(t,76,.1));
 }
 function status(label,message,pressed=false){
  const b=document.querySelector('[data-action="audio"]'),s=document.getElementById("audioStatus");
  if(b){b.textContent=label;b.setAttribute("aria-pressed",String(pressed));b.title=message||"Включить или выключить музыку и звуки";}
  if(s)s.textContent=message||"";
 }
 function prepare(){
  if(!music){
   tracks.music=soundtrack();music=new Audio(tracks.music);music.loop=true;music.preload="auto";music.volume=.65;
   music.addEventListener("pause",()=>{if(enabled&&!pending){enabled=false;status("Звук: повторить","Воспроизведение прервано. Нажми кнопку снова.");}});
   music.addEventListener("error",()=>{enabled=false;pending=false;status("Звук: повторить","Не удалось воспроизвести музыку. Попробуй включить звук снова.");});
  }
  if(!fx){for(const k of ["click","start","ticket"])tracks[k]=effectTrack(k);fx=new Audio(tracks.click);fx.preload="auto";fx.volume=.8;}
 }
 async function toggle(){
  if(enabled||pending){serial++;enabled=false;pending=false;if(music)music.pause();if(fx)fx.pause();status("Звук: выкл.","");return}
  const attempt=++serial;pending=true;status("Звук: запуск…","");
  let guard;
  try{
   prepare();
   const started=music.play();
   await Promise.race([Promise.resolve(started),new Promise((_,reject)=>{guard=setTimeout(()=>reject(new Error("timeout")),4000)})]);
   if(attempt!==serial)return;
   if(music.paused)throw new Error("paused");
   enabled=true;pending=false;status("Звук: вкл.","",true);
  }catch(err){
   if(attempt!==serial)return;
   enabled=false;pending=false;if(music)music.pause();
   status("Звук: повторить","Звук не запустился. Нажми ещё раз; проверь, не отключён ли звук вкладки.");
  }finally{if(guard)clearTimeout(guard)}
 }
 function effect(kind){
  if(!enabled||!fx)return;
  try{const source=tracks[kind]||tracks.click;if(fx.src!==source)fx.src=source;else fx.currentTime=0;const p=fx.play();if(p&&p.catch)p.catch(()=>{});}catch{}
 }
 return {toggle,effect};
})();