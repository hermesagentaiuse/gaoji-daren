{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const D=window.DDIA||{};
if($('qlist')&&D.quiz) $('qlist').innerHTML=D.quiz.map(([q,a],i)=>`<details><summary>${i+1}. ${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
if($('card')&&D.cards){
 let ci=0,flip=false;
 const show=()=>{const [t,a]=D.cards[ci];$('card').innerHTML=flip?`<div class="ans">${esc(a)}</div>`:`<div class="term">${esc(t)}</div>`;$('cnum').textContent=`${ci+1} / ${D.cards.length}`};
 const go=d=>{ci=(ci+d+D.cards.length)%D.cards.length;flip=false;show()};
 $('card').addEventListener('click',()=>{flip=!flip;show()});
 $('card').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip=!flip;show()}else if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1)});
 $('prev').addEventListener('click',()=>go(-1));$('next').addEventListener('click',()=>go(1));
 show();
}
}
