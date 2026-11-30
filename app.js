const $=s=>document.querySelector(s),KEY='vocab-state-v2',PER_DAY=5,GAPS=[1,3,7,14];
const dn=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch{}};
let cards=[],byId={},st={},today=[],idx=0,flipped=false;

// 처음 본 카드는 1·3·7·14일 뒤에 다시 나온다(복습). 남는 자리는 가장 오래 못 본 카드로 채운다.
function compose(n){
  const ids=cards.map(c=>c.id),cs=st.cs;
  const fresh=ids.filter(id=>!cs[id]);
  const due=ids.filter(id=>cs[id]&&!cs[id].m&&cs[id].d<=n).sort((a,b)=>cs[a].d-cs[b].d);
  const pick=[],take=l=>{for(const id of l){if(pick.length>=PER_DAY)break;if(!pick.includes(id))pick.push(id)}};
  take(due.slice(0,PER_DAY-Math.min(2,fresh.length)));
  take(fresh);take(due);
  take(shuffle(ids.filter(id=>cs[id])).sort((a,b)=>cs[a].l-cs[b].l));
  return pick;
}
function markSeen(id){
  if(st.seen.includes(id))return;
  st.seen.push(id);
  const n=dn(),x=st.cs[id]||{s:0},y={...x,l:n};
  if(!x.m&&(!x.s||x.d<=n)){y.s=(x.s||0)+1;if(y.s>GAPS.length){y.m=1;delete y.d}else y.d=n+GAPS[y.s-1]}
  st.cs[id]=y;save();
}
function start(){
  st=load();st.cs=st.cs||{};const n=dn();
  today=(st.today||[]).filter(id=>byId[id]);
  if(st.day!==n||!today.length){st.day=n;today=shuffle(compose(n));st.today=today;st.seen=[]}
  st.seen=(st.seen||[]).filter(id=>today.includes(id));save();
  idx=Math.max(0,today.findIndex(id=>!st.seen.includes(id)));
  flipped=st.seen.includes(today[idx]);render();
}
function show(i){idx=i;flipped=st.seen.includes(today[idx]);render()}
function render(){
  const c=byId[today[idx]];
  $('#card').className=flipped?'pic':'';
  $('#date').textContent=new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'});
  $('#dots').innerHTML=today.map((t,i)=>`<button class="dot${i===idx?' on':''}${st.seen.includes(t)?' done':''}" data-i="${i}" aria-label="${i+1}번째 단어"></button>`).join('');
  $('#card').innerHTML=flipped
    ?`<img src="${c.image}" alt="${c.words.join(', ')} 카드"><div class="row">${c.words.map(w=>`<button class="chip" data-w="${w}">🔊 ${w}</button>`).join('')}</div><p class="zh">그림을 누르면 크게 볼 수 있어요 🔍</p>`
    :c.words.map(w=>`<div class="w">${w}<button class="spk" data-w="${w}" aria-label="${w} 듣기">🔊</button></div>`).join('')+'<p class="ask">무슨 뜻일까? 생각해 보고 카드를 열어 봐요</p>';
  $('#go').textContent=!flipped?'카드 보기 👀':idx<today.length-1?'다음 단어 →':'오늘 끝! 🎉';
  $('#prev').disabled=idx===0;
  $('#done').hidden=!today.every(t=>st.seen.includes(t));
}
let voices=[];
const loadVoices=()=>{try{voices=speechSynthesis.getVoices().filter(v=>/^en[-_]US/i.test(v.lang))}catch{}};
loadVoices();try{speechSynthesis.onvoiceschanged=loadVoices}catch{}
const rank=v=>/natural|online|premium|enhanced/i.test(v.name)?0:/Google US English/i.test(v.name)?1:/Samantha|Ava|Allison|Zira|Aria|Jenny/i.test(v.name)?2:5;
function speak(w){try{
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(w);u.lang='en-US';u.rate=.85;
  const v=[...voices].sort((a,b)=>rank(a)-rank(b))[0];if(v)u.voice=v;
  setTimeout(()=>speechSynthesis.speak(u),50);
}catch{}}
document.addEventListener('click',e=>{
  if(e.target.matches('#card img'))return openZoom(e.target);
  const w=e.target.closest('[data-w]');if(w)return speak(w.dataset.w);
  const d=e.target.closest('.dot');if(d)return show(+d.dataset.i);
});
const ZL=[1,1.6,2.4,3.2];let zi=2;
const setZ=i=>{zi=Math.max(0,Math.min(ZL.length-1,i));$('#zoom').style.setProperty('--z',ZL[zi])};
function openZoom(img){$('#zimg').src=img.src;$('#zimg').alt=img.alt;setZ(img.naturalWidth/img.naturalHeight>1.2?2:1);$('#zscroll').scrollTo(0,0);$('#zoom').hidden=false}
$('#zin').onclick=()=>setZ(zi+1);$('#zout').onclick=()=>setZ(zi-1);$('#zx').onclick=()=>{$('#zoom').hidden=true};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#zoom').hidden=true});
$('#go').onclick=()=>{
  if(!flipped){flipped=true;markSeen(today[idx]);render()}
  else if(idx<today.length-1)show(idx+1);
};
$('#prev').onclick=()=>{if(idx>0)show(idx-1)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cards.length&&st.day!==dn())start()});
(async()=>{
  try{cards=await (await fetch('words.json',{cache:'no-cache'})).json();cards.forEach(c=>byId[c.id]=c);start()}
  catch{$('#card').textContent='단어 목록을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.'}
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
