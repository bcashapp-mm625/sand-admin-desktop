/* SAND storefront widgets v2: WhatsApp-like customer chat (grouped bubbles, stable scroll, keyboard safe, WebAudio sounds) + live notification toasts. */
(function(){
var API='https://sand-api-bcashapp-mm625.vercel.app/api';
var tok=function(){return localStorage.getItem('sand-token')};
var css=document.createElement('style');
css.textContent=[
'.sw-fab{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:900;width:58px;height:58px;border-radius:50%;border:0;background:linear-gradient(135deg,var(--gold-2,#d4a24c),var(--gold,#ad7a3b));color:#fff;box-shadow:0 10px 26px rgba(80,50,10,.35);display:flex;align-items:center;justify-content:center;cursor:pointer}',
'@media(max-width:760px){.sw-fab{bottom:calc(84px + env(safe-area-inset-bottom));width:52px;height:52px}}',
'.sw-fab .bd{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;border-radius:11px;background:#d23b2f;color:#fff;font-size:.75rem;font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 5px}',
'.sw-panel{position:fixed;z-index:9990;left:0;right:0;top:var(--sw-top,0px);height:var(--sw-h,100dvh);display:none;flex-direction:column;background:var(--paper,#fffaf2);color:var(--brown,#3a2616);overscroll-behavior:contain;font-family:inherit;min-height:0}',
'.sw-panel.open{display:flex}',
'@media(min-width:640px){.sw-panel{left:16px;right:auto;top:auto;bottom:16px;width:390px;height:min(620px,calc(100dvh - 32px));border-radius:22px;border:1px solid var(--line-2,#e3cfae);box-shadow:0 20px 60px rgba(60,35,5,.35);overflow:hidden}}',
'.sw-hd{flex:none;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;background:linear-gradient(135deg,var(--gold-2,#d4a24c),var(--gold,#ad7a3b));color:#fff}',
'@media(min-width:640px){.sw-hd{padding-top:10px}}',
'.sw-hd b{font-size:1.02rem}.sw-hd small{display:block;opacity:.9;font-size:.76rem}',
'.sw-hd .hb{margin-inline-start:auto;display:flex;gap:6px}',
'.sw-hd .hb button{border:0;background:rgba(255,255,255,.2);color:#fff;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer}',
'.sw-ms{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px;display:flex;flex-direction:column;gap:8px;background:var(--card-2,#f6ead7);overflow-anchor:auto}',
'.sw-b{max-width:82%;padding:8px 12px 6px;border-radius:16px;white-space:pre-wrap;word-break:break-word;font-size:.95rem;line-height:1.55;box-shadow:0 1px 1px rgba(60,35,5,.08)}',
'.sw-b.grp{margin-top:-4px}',
'.sw-b.user{align-self:flex-start;background:#d4a24f;color:#2b1a08}',
'.sw-b.user.tail{border-end-start-radius:4px}',
'.sw-b.bot,.sw-b.admin{align-self:flex-end;background:#fffaf3;color:#2b1a08;border:1px solid #efe0c4}',
'.sw-b.admin{border-color:#d4a24f}',
'.sw-b.bot.tail,.sw-b.admin.tail{border-end-end-radius:4px}',
'[data-theme="dark"] .sw-b.user{background:#ad7a3b;color:#fff}',
'[data-theme="dark"] .sw-b.bot,[data-theme="dark"] .sw-b.admin{background:#3a2712;color:#f4e7d3;border-color:#4a3319}',
'.sw-b .who{display:block;font-size:.7rem;font-weight:700;opacity:.65;margin-bottom:2px}',
'.sw-b .meta{display:flex;justify-content:flex-end;align-items:center;gap:4px;font-size:.68rem;opacity:.65;margin-top:1px;min-height:14px}',
'.sw-b .meta svg{width:13px;height:13px}',
'.sw-b.pend{opacity:.75}.sw-b.failed{outline:2px solid #d23b2f}',
'.sw-day{align-self:center;background:var(--card,#fff);border:1px solid var(--line-2,#e3cfae);border-radius:999px;padding:3px 12px;font-size:.72rem;color:var(--muted,#8a7660)}',
'[data-theme="dark"] .sw-day{background:#241708;color:#c9b191;border-color:#3a2712}',
'.sw-jump{position:absolute;bottom:86px;inset-inline-start:14px;z-index:6;border-radius:999px;background:var(--card,#fff);color:var(--brown,#3a2616);border:1px solid var(--line-2,#e3cfae);box-shadow:0 6px 18px rgba(60,35,5,.22);padding:8px 14px;font-size:.82rem;display:none;align-items:center;gap:6px;cursor:pointer;font-family:inherit}',
'[data-theme="dark"] .sw-jump{background:#241708;color:#f4e7d3;border-color:#3a2712}',
'.sw-jump.on{display:flex}',
'.sw-jump .n{background:var(--gold,#ad7a3b);color:#fff;border-radius:999px;min-width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:.72rem;font-weight:700;padding:0 5px}',
'.sw-ch{scrollbar-width:none;flex:none;display:flex;gap:6px;overflow-x:auto;padding:8px 10px;background:var(--paper,#fffaf2);border-top:1px solid var(--line,#ecdcc0);-webkit-overflow-scrolling:touch}',
'.sw-ch button{flex:none;border:1px solid var(--line-2,#e3cfae);background:var(--card,#fff);color:var(--brown,#3a2616);border-radius:999px;padding:8px 14px;font-size:.88rem;font-family:inherit;cursor:pointer}',
'[data-theme="dark"] .sw-ch button{background:#241708;color:#f4e7d3;border-color:#3a2712}',
'.sw-ib{flex:none;display:flex;gap:8px;align-items:flex-end;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:var(--paper,#fffaf2);border-top:1px solid var(--line,#ecdcc0)}',
'[data-theme="dark"] .sw-ib,[data-theme="dark"] .sw-ch{background:#17100a;border-color:#3a2712}',
'.sw-ib textarea{flex:1;min-width:0;height:48px;max-height:120px;border-radius:24px;border:1.5px solid var(--line-2,#e3cfae);background:var(--card,#fff);color:var(--brown,#3a2616);padding:12px 16px;font-size:16px!important;font-family:inherit;resize:none;line-height:1.4}',
'[data-theme="dark"] .sw-ib textarea{background:#241708;color:#f4e7d3;border-color:#3a2712}',
'.sw-ib button{flex:none;width:48px;height:48px;border-radius:50%;border:0;background:var(--gold,#ad7a3b);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}',
'.sw-note{text-align:center;color:var(--muted,#8a7660);font-size:.85rem;padding:24px 16px}.sw-note a{display:inline-block;margin-top:10px;background:var(--gold,#ad7a3b);color:#fff;padding:10px 18px;border-radius:12px;text-decoration:none;font-weight:700}',
'.sw-toasts{position:fixed;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;z-index:99999;display:flex;flex-direction:column;gap:8px;pointer-events:none;align-items:center}',
'.sw-t{pointer-events:auto;max-width:420px;width:100%;background:var(--card,#fff);color:var(--brown,#3a2616);border:1px solid var(--gold,#ad7a3b);border-radius:14px;padding:10px 14px;box-shadow:0 10px 30px rgba(60,35,5,.25);font-size:.92rem;animation:swin .25s ease}',
'.sw-t b{display:block}@keyframes swin{from{transform:translateY(-12px);opacity:0}to{opacity:1}}',
'body.sw-lock{overflow:hidden!important}'
].join('\n');
document.head.appendChild(css);
function el(h){var d=document.createElement('div');d.innerHTML=h;return d.firstElementChild}
var IC={
 chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
 x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
 send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>',
 down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
 check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
 clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
 vol:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:19px;height:19px" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
 mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:19px;height:19px" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg>'
};
var fab=el('<button class="sw-fab" type="button" aria-label="الدعم والدردشة">'+IC.chat+'</button>');
var panel=el('<div class="sw-panel" role="dialog" aria-label="خدمة العملاء"><div class="sw-hd"><div style="display:flex">'+IC.chat+'</div><div><b>خدمة عملاء سند</b><small id="swSt">بنرد عليك هنا</small></div><div class="hb"><button id="swMute" type="button" aria-label="كتم الصوت"></button><button class="x" type="button" aria-label="إغلاق">'+IC.x+'</button></div></div><div class="sw-ms" id="swMs"></div><button class="sw-jump" id="swJump" type="button">'+IC.down+' رسائل جديدة <span class="n" id="swJumpN"></span></button><div class="sw-ch" id="swCh"></div><form class="sw-ib" id="swF" autocomplete="off"><textarea id="swI" placeholder="اكتب رسالتك…" maxlength="1000" rows="1" enterkeyhint="send" autocomplete="off"></textarea><button type="submit" aria-label="إرسال">'+IC.send+'</button></form></div>');
var toasts=el('<div class="sw-toasts"></div>');
document.body.appendChild(toasts);document.body.appendChild(fab);document.body.appendChild(panel);
var ms=panel.querySelector('#swMs'),inp=panel.querySelector('#swI'),form=panel.querySelector('#swF'),chips=panel.querySelector('#swCh'),st=panel.querySelector('#swSt'),jump=panel.querySelector('#swJump'),jumpN=panel.querySelector('#swJumpN'),muteBtn=panel.querySelector('#swMute');
var CH=['فين طلبي؟','الشحن بكام؟','طرق الدفع','سياسة الإرجاع','كلّم موظف'];
chips.innerHTML=CH.map(function(c){return '<button type="button">'+c+'</button>'}).join('');
var last=0,open=false,badge=0,timer=null,pendingNew=0,prevS='',prevT=0,firstLoad=true,sentAt=0;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function api(p,o){o=o||{};o.headers=Object.assign({'content-type':'application/json'},tok()?{authorization:'Bearer '+tok()}:{});return fetch(API+p,o).then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok){var e=new Error(d.error||'err');e.status=r.status;throw e}return d})})}
function setBadge(n){badge=n;var b=fab.querySelector('.bd');if(!n){if(b)b.remove();return}if(!b){b=document.createElement('span');b.className='bd';fab.appendChild(b)}b.textContent=n}
function toast(title,body){var t=el('<div class="sw-t"><b>'+esc(title)+'</b>'+(body?esc(body):'')+'</div>');toasts.appendChild(t);setTimeout(function(){t.remove()},6000)}
/* sounds (WebAudio, unlocked by first gesture, mutable) */
var AC=null,muted=localStorage.getItem('sand-chat-mute')==='1';
function unlockAudio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume()}
document.addEventListener('pointerdown',unlockAudio,{once:true});
function tone(f,t0,dur,vol){if(muted||!AC)return;try{var o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+t0;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur+0.02)}catch(e){}}
function sSend(){tone(880,0,0.07,0.08)}
function sRecv(){tone(523,0,0.08,0.06);tone(784,0.09,0.08,0.06)}
function drawMute(){muteBtn.innerHTML=muted?IC.mute:IC.vol;muteBtn.setAttribute('aria-label',muted?'تشغيل الصوت':'كتم الصوت')}
drawMute();
muteBtn.onclick=function(){muted=!muted;localStorage.setItem('sand-chat-mute',muted?'1':'0');drawMute();if(!muted){unlockAudio();sRecv()}};
/* time helpers (Latin digits for his phone font) */
function fmtT(ts){try{return new Date(ts).toLocaleTimeString('ar-EG-u-nu-latn',{hour:'numeric',minute:'2-digit'})}catch(e){return ''}}
function fmtD(ts){var d=new Date(ts),n=new Date(),y=new Date(n.getTime()-864e5);
 function k(x){return x.getFullYear()+'-'+x.getMonth()+'-'+x.getDate()}
 if(k(d)===k(n))return 'اليوم';if(k(d)===k(y))return 'أمس';
 try{return d.toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long'})}catch(e){return d.toLocaleDateString()}}
function nearBottom(){return ms.scrollHeight-ms.scrollTop-ms.clientHeight<80}
function scrollDown(){ms.scrollTop=ms.scrollHeight}
function updateJump(){jumpN.textContent=pendingNew;jump.classList.toggle('on',pendingNew>0)}
jump.onclick=function(){pendingNew=0;updateJump();scrollDown()};
ms.addEventListener('scroll',function(){if(nearBottom()){pendingNew=0;updateJump()}});
function bubble(m,grp){var d=document.createElement('div');d.className='sw-b '+m.sender+(grp?' grp':' tail');
 var who='';if(!grp&&m.sender==='bot')who='<span class="who">بوت سند</span>';if(!grp&&m.sender==='admin')who='<span class="who">فريق سند</span>';
 var ticks=m.sender==='user'?IC.check:'';
 d.innerHTML=who+esc(m.body)+'<span class="meta">'+fmtT(m.created_at||new Date().toISOString())+ticks+'</span>';
 return d}
function render(list,opts){opts=opts||{};var got=false,incoming=false;
 list.forEach(function(m){if(m.id<=last)return;got=true;last=m.id;
  var ts=Date.parse(m.created_at||'')||Date.now();
  var d0=new Date(prevT),d1=new Date(ts),sameDay=prevT&&d0.getFullYear()===d1.getFullYear()&&d0.getMonth()===d1.getMonth()&&d0.getDate()===d1.getDate();
  if(prevT&&!sameDay)ms.appendChild(el('<div class="sw-day">'+fmtD(ts)+'</div>'));
  var grp=m.sender===prevS&&sameDay&&(ts-prevT)<5*60e3;
  if(!grp){var p=ms.querySelector('.sw-b.tail');if(p)p.classList.remove('tail')}
  ms.appendChild(bubble(m,grp));
  prevS=m.sender;prevT=ts;
  if(m.sender!=='user')incoming=true});
 if(!got)return;
 if(opts.stick||Date.now()-sentAt<4000||nearBottom()||list.length&&list[list.length-1].sender==='user'){pendingNew=0;updateJump();scrollDown()}else{pendingNew+=list.filter(function(m){return m.sender!=='user'}).length;updateJump()}
 if(incoming&&!opts.first){sRecv();if(!open)setBadge(badge+list.filter(function(m){return m.sender!=='user'}).length)}}
function needLogin(){ms.innerHTML='<div class="sw-note">سجّل دخولك عشان تبدأ محادثة مع خدمة العملاء.<br><a href="account.html">تسجيل الدخول</a></div>';form.style.display='none';chips.style.display='none'}
async function load(first){if(!tok())return needLogin();form.style.display='';chips.style.display='';try{var d=await api('/chat?after='+(first?0:last));if(first){ms.innerHTML='';last=0;prevS='';prevT=0;pendingNew=0;updateJump();
   if(!d.messages.length){ms.innerHTML='<div class="sw-note">أهلاً بيك! اسألني عن طلباتك، الشحن، الدفع، الإرجاع أو أسعار المنتجات. ولو عايز موظف اضغط «كلّم موظف».</div>'}else{ms.appendChild(el('<div class="sw-day">'+fmtD(Date.parse(d.messages[0].created_at)||Date.now())+'</div>'))}}
  if(d.messages.length){var n=ms.querySelector('.sw-note');if(n)n.remove();render(d.messages,{first:!!first,stick:!!first})}
  st.textContent=d.thread&&d.thread.status==='human'?'بانتظار رد موظف':(d.bot===false?'فريقنا هيرد عليك':'المساعد الآلي شغّال')}catch(e){if(e.status===401){localStorage.removeItem('sand-token');needLogin()}}}
function sizeFix(){var v=window.visualViewport;if(!v)return;panel.style.setProperty('--sw-h',v.height+'px');panel.style.setProperty('--sw-top',v.offsetTop+'px');if(open&&nearBottom())scrollDown()}
if(window.visualViewport){visualViewport.addEventListener('resize',sizeFix);visualViewport.addEventListener('scroll',sizeFix)}
function openP(){open=true;unlockAudio();panel.classList.add('open');document.body.classList.add('sw-lock');fab.style.display='none';setBadge(0);pendingNew=0;updateJump();sizeFix();load(true);clearInterval(timer);timer=setInterval(function(){if(open)load(false)},6000)}
function closeP(){open=false;panel.classList.remove('open');document.body.classList.remove('sw-lock');fab.style.display='';clearInterval(timer);inp.blur()}
fab.onclick=openP;panel.querySelector('.x').onclick=closeP;
async function send(text){text=(text||'').trim();if(!text)return;if(!tok())return needLogin();
 sentAt=Date.now();inp.value='';inp.style.height='48px';var n=ms.querySelector('.sw-note');if(n)n.remove();
 unlockAudio();sSend();
 var tmp=bubble({sender:'user',body:text,created_at:new Date().toISOString()},prevS==='user'&&(Date.now()-prevT)<5*60e3);
 tmp.classList.add('pend');if(prevS==='user')tmp.classList.add('grp');tmp.querySelector('.meta').innerHTML=fmtT(new Date().toISOString())+IC.clock;
 var pt=ms.querySelector('.sw-b.tail');if(pt)pt.classList.remove('tail');tmp.classList.add('tail');
 ms.appendChild(tmp);scrollDown();
 try{var d=await api('/chat/messages',{method:'POST',body:JSON.stringify({body:text})});tmp.remove();render(d.messages);st.textContent=d.status==='human'?'بانتظار رد موظف':'المساعد الآلي شغّال'}catch(e){tmp.classList.remove('pend');tmp.classList.add('failed');tmp.querySelector('.meta').innerHTML='لم تُرسل — اضغط للمحاولة';tmp.style.cursor='pointer';tmp.onclick=function(){tmp.remove();send(text)}}}
form.onsubmit=function(e){e.preventDefault();send(inp.value)};
inp.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(inp.value)}});
inp.addEventListener('input',function(){this.style.height='48px';this.style.height=Math.min(this.scrollHeight,120)+'px'});
inp.addEventListener('focus',function(){setTimeout(function(){if(open)scrollDown()},300)});
chips.onclick=function(e){if(e.target.tagName==='BUTTON')send(e.target.textContent)};
/* live order/notification toasts + push prompt */
var since=null,running=false;
async function loop(){if(running||!tok())return;running=true;try{if(since===null){var r0=await api('/events');since=r0.last_id}
 while(tok()){try{var r=await api('/events?since='+since+'&wait=8');since=r.last_id;r.events.forEach(function(ev){
  if(ev.type==='notification'){var p=ev.payload||{};toast(p.title||'إشعار جديد',p.body||'');window.dispatchEvent(new CustomEvent('sand-refresh'))}
  if(ev.type==='chat'){if(open)load(false);else{setBadge(badge+1);sRecv()}}
  if(ev.type==='order_status'){window.dispatchEvent(new CustomEvent('sand-order',{detail:ev.payload}))}
  if(ev.type==='return'||ev.type==='ticket')window.dispatchEvent(new CustomEvent('sand-refresh'))})}catch(e){if(e.status===401)break;await new Promise(function(r){setTimeout(r,4000)})}}}catch(e){}running=false}
if(window.SandPush&&tok())setTimeout(function(){SandPush.init({api:API,token:tok,scope:'user',immediate:true})},1500);
loop();window.addEventListener('storage',function(){loop()});window.SandWidgets={open:openP,toast:toast,start:loop};
})();
