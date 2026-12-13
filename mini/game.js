"use strict";
const pads=[...document.querySelectorAll(".pad")],status=document.querySelector("#status"),round=document.querySelector("#round"),bestLabel=document.querySelector("#best");let seq=[],pos=0,mode="idle",token=0,best=0;
try{best=Math.max(0,Number(localStorage.getItem("signals-best"))||0)}catch{}
bestLabel.textContent=best;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function enabled(v){pads.forEach(p=>p.disabled=!v)}
async function flash(i,t){if(t!==token)return;pads[i].classList.add("lit");await wait(360);if(t===token)pads[i].classList.remove("lit")}
async function next(t){if(t!==token)return;mode="show";enabled(false);pos=0;seq.push(Math.floor(Math.random()*4));round.textContent=seq.length;status.textContent="Запоминайте…";await wait(450);for(const i of seq){if(t!==token)return;await flash(i,t);await wait(170)}if(t!==token)return;mode="input";enabled(true);status.textContent="Повторите последовательность."}
function choose(i){if(mode!=="input")return;if(seq[pos]!==i){mode="idle";enabled(false);status.textContent="Ошибка. Пройдено раундов: "+(seq.length-1)+". Попробуйте снова!";return}const t=token;flash(i,t);pos++;if(pos===seq.length){mode="show";enabled(false);best=Math.max(best,seq.length);bestLabel.textContent=best;try{localStorage.setItem("signals-best",String(best))}catch{}status.textContent="Верно! Следующий раунд.";setTimeout(()=>next(t),650)}}
document.querySelector("#start").addEventListener("click",()=>{token++;pads.forEach(p=>p.classList.remove("lit"));seq=[];pos=0;next(token)});
pads.forEach(p=>p.addEventListener("click",()=>choose(Number(p.dataset.i))));document.addEventListener("keydown",e=>{if(!e.repeat&&/^[1-4]$/.test(e.key))choose(Number(e.key)-1)});