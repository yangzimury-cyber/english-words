const $=s=>document.querySelector(s),KEY='vocab-state-v1',PER_DAY=5;
const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch{}};
let cards=[],byId={},st={},today=[],idx=0,flipped=false;

function draw(ids){
  let drawn=(st.drawn||[]).filter(id=>ids.includes(id));
  let pick=shuffle(ids.filter(id=>!drawn.includes(id))).slice(0,PER_DAY);
  if(pick.length<PER_DAY){
    const rest=shuffle(ids.filter(id=>!pick.includes(id))).slice(0,PER_DAY-pick.length);
    drawn=rest.slice();pick=pick.concat(rest);
  }else drawn=drawn.concat(pick);
  st.drawn=drawn;return pick;
}
function start(){
  st=load();const ids=cards.map(c=>c.id);
  today=(st.today||[]).filter(id=>byId[id]);
  if(st.day!==dayKey()||!today.length){st.day=dayKey();today=draw(ids);st.today=today;st.seen=[]}
  st.seen=(st.seen||[]).filter(id=>today.includes(id));save();
  idx=Math.max(0,today.findIndex(id=>!st.seen.includes(id)));
  flipped=st.seen.includes(today[idx]);render();
}
function show(i){idx=i;flipped=st.seen.includes(today[idx]);render()}
function render(){
  const c=byId[today[idx]];
  $('#date').textContent=new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'});
  $('#dots').innerHTML=today.map((t,i)=>`<button class="dot${i===idx?' on':''}${st.seen.includes(t)?' done':''}" data-i="${i}" aria-label="${i+1}번째 단어"></button>`).join('');
  $('#card').innerHTML=flipped
    ?`<img src="${c.image}" alt="${c.words.join(', ')} 카드"><div class="row">${c.words.map(w=>`<button class="chip" data-w="${w}">🔊 ${w}</button>`).join('')}</div>`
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
  const w=e.target.closest('[data-w]');if(w)return speak(w.dataset.w);
  const d=e.target.closest('.dot');if(d)return show(+d.dataset.i);
});
$('#go').onclick=()=>{
  if(!flipped){flipped=true;if(!st.seen.includes(today[idx]))st.seen.push(today[idx]);save();render()}
  else if(idx<today.length-1)show(idx+1);
};
$('#prev').onclick=()=>{if(idx>0)show(idx-1)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cards.length&&st.day!==dayKey())start()});
(async()=>{
  try{cards=await (await fetch('words.json',{cache:'no-cache'})).json();cards.forEach(c=>byId[c.id]=c);start()}
  catch{$('#card').textContent='단어 목록을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.'}
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
