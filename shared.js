/* shared.js - used by every page of the 8th Grade Learning Hub.
   Login, storage, stars, saved answers and GitHub saving live here. */
(function(){
'use strict';

/* ================= SETTINGS YOU MAY CHANGE ================= */
var CONFIG={owner:'kacharo',repo:'8thGrade',branch:'main'};   // where answers are saved
// Login: replace this whole line with the one made by "Change login" on the main page (Parent settings).
var AUTH={user:'raina',salt:'8thgrade-v1',hash:'a8ca0b1e830bf613fedfa9e183780c525c72af95d12772406221529e19a164f2'};
var SUBJECTS=[
  {key:'Science',label:'Science',icon:'🔬',color:'#1f9d63',href:'Science/index.html',blurb:'Genetics, matter, Earth'},
  {key:'ELA',label:'ELA',icon:'📖',color:'#2f6fed',href:'ELA/index.html',blurb:'Reading and vocabulary'},
  {key:'Math',label:'Math',icon:'➗',color:'#d9822b',href:'Math/index.html',blurb:'Practice and problem solving'},
  {key:'Social-Study',label:'Social Studies',icon:'🌍',color:'#6a4c93',href:'Social-Study/index.html',blurb:'History and the world'},
  {key:'Writing',label:'Writing',icon:'✍️',color:'#c2185b',href:'Writing/index.html',blurb:'Picture clue sentences'},
  {key:'Geography',label:'Geography',icon:'🗺️',color:'#0077b6',href:'Geography/index.html',blurb:'Map games: states, countries, rivers'}
];
/* =========================================================== */

/* ---- SHA-256 (works on any page, even without https) ---- */
function sha256(ascii){
  function rr(v,a){return (v>>>a)|(v<<(32-a));}
  var mp=Math.pow,mw=mp(2,32),i,j,result='',words=[],bl=ascii.length*8;
  var hash=sha256.h=sha256.h||[],k=sha256.k=sha256.k||[],pc=k.length,comp={};
  for(var c=2;pc<64;c++){if(!comp[c]){for(i=0;i<313;i+=c)comp[i]=c;hash[pc]=(mp(c,.5)*mw)|0;k[pc++]=(mp(c,1/3)*mw)|0;}}
  ascii+='\x80';while(ascii.length%64-56)ascii+='\x00';
  for(i=0;i<ascii.length;i++){j=ascii.charCodeAt(i);if(j>>8)return '';words[i>>2]|=j<<((3-i)%4)*8;}
  words[words.length]=((bl/mw)|0);words[words.length]=bl;
  for(j=0;j<words.length;){
    var w=words.slice(j,j+=16),old=hash;hash=hash.slice(0,8);
    for(i=0;i<64;i++){
      var w15=w[i-15],w2=w[i-2],a=hash[0],e=hash[4];
      var t1=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]+(w[i]=(i<16)?w[i]:(w[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
      var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash=[(t1+t2)|0].concat(hash);hash[4]=(hash[4]+t1)|0;
    }
    for(i=0;i<8;i++)hash[i]=(hash[i]+old[i])|0;
  }
  for(i=0;i<8;i++)for(j=3;j+1;j--){var b=(hash[i]>>(j*8))&255;result+=((b<16)?0:'')+b.toString(16);}
  return result;
}

var W=window.W={CONFIG:CONFIG,SUBJECTS:SUBJECTS,AUTH:AUTH,VERSION:'20261211a'};
var esc=W.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};

/* ---- storage (browser) ---- */
W.store={
  get:function(k,d){try{var v=localStorage.getItem('we_'+k);return v?JSON.parse(v):d;}catch(e){return d;}},
  set:function(k,v){try{localStorage.setItem('we_'+k,JSON.stringify(v));return true;}catch(e){return false;}}
};

/* ---- login ---- */
W.hashLogin=function(user,pass,salt){return sha256(unescape(encodeURIComponent(String(user).trim().toLowerCase()+':'+pass+':'+(salt||AUTH.salt))));};
W.auth={
  ok:function(){try{return sessionStorage.getItem('we_auth')===AUTH.hash||localStorage.getItem('we_auth')===AUTH.hash;}catch(e){return false;}},
  login:function(u,p,keep){
    if(W.hashLogin(u,p)!==AUTH.hash)return false;
    try{sessionStorage.setItem('we_auth',AUTH.hash);if(keep)localStorage.setItem('we_auth',AUTH.hash);}catch(e){}
    return true;
  },
  logout:function(){try{sessionStorage.removeItem('we_auth');localStorage.removeItem('we_auth');}catch(e){}}
};
// Pages inside a subject folder load this file with data-home="../index.html" and are locked until signed in.
var cs=document.currentScript;
W.home=(cs&&cs.getAttribute('data-home'))||'index.html';
if(cs&&cs.getAttribute('data-home')&&!W.auth.ok()){document.documentElement.style.visibility='hidden';location.replace(W.home);}

/* ---- stars (shared by every page) ---- */
W.xp={
  get:function(){var s=W.store.get('stats',{xp:0});return (s&&s.xp)||0;},
  add:function(n){var s=W.store.get('stats',{xp:0})||{xp:0};s.xp=(s.xp||0)+n;W.store.set('stats',s);}
};

/* ---- practice words: words she could not say after two tries.
   They are remembered here AND added to "My Words" in the ELA reading app. ---- */
W.practice={
  list:function(){return W.store.get('practice',{})||{};},
  add:function(word,info){
    info=info||{};var k=String(word).toLowerCase(),p=W.practice.list(),e=p[k]||{word:word,count:0};
    e.count++;e.when=new Date().toISOString();e.from=info.from||'';p[k]=e;W.store.set('practice',p);
    var v=W.store.get('vocab',{})||{},x=v[k];
    if(!x){x=v[k]={w:k,pos:'',def:info.def||'',ex:info.ex||'',ctx:info.ex||'',phonetic:info.phonetic||'',mastery:0,added:Date.now(),helped:0,sv:1};}
    x.helped=(x.helped||0)+1;x.mastery=0;W.store.set('vocab',v);
  },
  clear:function(word){var p=W.practice.list(),k=String(word).toLowerCase();if(p[k]){delete p[k];W.store.set('practice',p);}}
};

/* ---- saved answers (kept in this browser until they are safely on GitHub) ---- */
W.subs={
  list:function(subject){var a=W.store.get('subs',[])||[];return subject?a.filter(function(r){return r.subject===subject;}):a;},
  add:function(rec){var a=W.store.get('subs',[])||[];a.unshift(rec);W.store.set('subs',a.slice(0,80));},
  patch:function(id,p){var a=W.store.get('subs',[])||[];a.forEach(function(r){if(r.id===id)for(var k in p)r[k]=p[k];});W.store.set('subs',a);},
  remove:function(id){W.store.set('subs',(W.store.get('subs',[])||[]).filter(function(r){return r.id!==id;}));}
};
W.saveTextFile=function(text,fname){
  try{var bl=new Blob([text],{type:'text/plain'});var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=fname;
    document.body.appendChild(a);a.click();setTimeout(function(){try{URL.revokeObjectURL(a.href);}catch(e){}a.remove();},800);return true;}catch(e){return false;}
};

/* ---- which repository folder is this page in?  (answers are saved next to the page, in <folder>/answers/) ---- */
W.dir=function(subjectKey){
  var host=location.hostname;
  if(/\.github\.io$/i.test(host)){
    var p=location.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    if(p.length&&p[0].toLowerCase()===CONFIG.repo.toLowerCase())p=p.slice(1);
    p.pop();                                  // drop the file name
    if(p.length)return p.join('/');
  }
  return subjectKey||'';
};

/* ---- GitHub ---- */
function b64(t){return btoa(unescape(encodeURIComponent(t)));}
W.gh={
  // On the Cloudflare website (any https address that is not github.io) answers go through the website's own
  // save service (/api/save), which keeps the GitHub token in Cloudflare. Nothing to set up on the device.
  server:location.protocol==='https:'&&!/\.github\.io$/i.test(location.hostname),
  raw:function(){return W.store.get('gh',null)||{};},
  cfg:function(){
    if(W.gh.server)return {server:true,owner:CONFIG.owner,repo:CONFIG.repo,branch:CONFIG.branch,token:''};
    var c=W.gh.raw();if(!c.token)return null;return {owner:c.owner||CONFIG.owner,repo:c.repo||CONFIG.repo,branch:c.branch||CONFIG.branch,token:c.token};},
  // where to read saved answers back from (the website's /api/read, or GitHub directly)
  treeUrl:function(c){return c.server?'/api/read?tree=1':'https://api.github.com/repos/'+c.owner+'/'+c.repo+'/git/trees/'+encodeURIComponent(c.branch)+'?recursive=1';},
  dirUrl:function(c,path){return c.server?'/api/read?path='+encodeURIComponent(path):'https://api.github.com/repos/'+c.owner+'/'+c.repo+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(c.branch);},
  fileUrl:function(c,path){return c.server?'/api/read?raw=1&path='+encodeURIComponent(path):(c.token?'https://api.github.com/repos/'+c.owner+'/'+c.repo+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(c.branch):'https://raw.githubusercontent.com/'+c.owner+'/'+c.repo+'/'+c.branch+'/'+path.split('/').map(encodeURIComponent).join('/'));},
  msg:function(r){
    if(r.status===503)return 'Saving is not switched on for this website yet. (Parent: add the GITHUB_TOKEN secret in Cloudflare.)';
    if(r.status===-2)return 'This website’s save service is missing (the worker code was not deployed).';
    if(r.status===400)return 'The website refused this file ('+(r.msg||'not allowed')+').';
    if(r.status===401)return 'GitHub did not accept the token (it may be expired or mistyped).';
    if(r.status===403)return 'The token is not allowed to write to this repository (it needs Contents: Read and write).';
    if(r.status===404)return 'Repository, branch or folder not found, or the token does not have access to it.';
    if(r.status===0)return 'No internet connection right now.';
    if(r.status===-1)return 'GitHub saving is not set up yet.';
    return 'GitHub said: '+(r.msg||('error '+r.status));
  },
  put:function(c,path,text){
    if(c.server)return fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path:path,text:text})})
      .then(function(r){return r.json().then(function(j){return j.ok?{ok:true}:{ok:false,status:j.status||r.status,msg:j.msg||''};},function(){return {ok:false,status:-2};});})
      .catch(function(){return {ok:false,status:0,msg:'offline'};});
    var url='https://api.github.com/repos/'+encodeURIComponent(c.owner)+'/'+encodeURIComponent(c.repo)+'/contents/'+path.split('/').map(encodeURIComponent).join('/');
    var body={message:'Add answers: '+path,content:b64(text),branch:c.branch};
    return fetch(url,{method:'PUT',headers:{'Authorization':'Bearer '+c.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify(body)})
      .then(function(r){
        if(r.status===200||r.status===201||r.status===422)return {ok:true};     // 422 = that exact file is already there
        return r.json().catch(function(){return {};}).then(function(j){return {ok:false,status:r.status,msg:(j&&j.message)||''};});
      }).catch(function(){return {ok:false,status:0,msg:'offline'};});
  },
  // rec needs: dir, exercise, file (.txt name), report, name, when, pts, max, pct, log
  saveRecord:function(rec){
    var c=W.gh.cfg();if(!c)return Promise.resolve({ok:false,status:-1});
    var dir=(rec.dir||'').replace(/^\/+|\/+$/g,'');
    var base=(dir?dir+'/':'')+'answers/'+rec.exercise+'/'+rec.file.replace(/\.txt$/,'');
    var data=JSON.stringify({subject:rec.subject||'',title:rec.title||'',exercise:rec.exercise,name:rec.name,when:rec.when,points:rec.pts,outOf:rec.max,percent:rec.pct,seconds:rec.secs||null,timeSpent:rec.secs?W.fmtTime(rec.secs):null,timeByPart:rec.parts||null,leftPage:rec.leaves?{times:rec.leaves.length,secondsAway:rec.leaves.reduce(function(a,x){return a+x.seconds;},0),each:rec.leaves}:null,answers:rec.log},null,2);
    return W.gh.put(c,base+'.txt',rec.report).then(function(r1){if(!r1.ok)return r1;
      var html='';try{html=W.report.doc(W.report.norm(rec,'local'));}catch(e){}
      return (html?W.gh.put(c,base+'.html',html):Promise.resolve({ok:true})).then(function(r2){if(!r2.ok)return r2;return W.gh.put(c,base+'.json',data);});});
  },
  test:function(c){
    if(c.server)return fetch('/api/save',{cache:'no-store'}).then(function(r){return r.json().catch(function(){return {ok:false,status:-2};});}).catch(function(){return {ok:false,status:0,msg:'offline'};});
    return fetch('https://api.github.com/repos/'+encodeURIComponent(c.owner)+'/'+encodeURIComponent(c.repo),{headers:{'Authorization':'Bearer '+c.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})
      .then(function(r){
        if(!r.ok)return r.json().catch(function(){return {};}).then(function(j){return {ok:false,status:r.status,msg:j.message||''};});
        return r.json().then(function(j){return {ok:true,priv:j.private,push:j.permissions?j.permissions.push:undefined};});
      }).catch(function(){return {ok:false,status:0,msg:'offline'};});
  },
  busy:false,last:0,
  // send anything still waiting (optionally only one subject). Calls done(sentCount) when finished.
  flush:function(subject,done){
    if(!W.gh.cfg()||W.gh.busy||Date.now()-W.gh.last<20000){return;}
    var todo=W.subs.list(subject).filter(function(r){return r.ghStatus==='pending';});if(!todo.length)return;
    W.gh.busy=true;W.gh.last=Date.now();var sent=0,i=0;
    (function next(){
      if(i>=todo.length){W.gh.busy=false;done&&done(sent);return;}
      var r=todo[i++];
      W.gh.saveRecord(r).then(function(res){
        if(res.ok){W.subs.patch(r.id,{ghStatus:'sent',ghErr:''});sent++;next();}
        else{W.subs.patch(r.id,{ghErr:W.gh.msg(res)});W.gh.busy=false;done&&done(sent);}
      });
    })();
  }
};

/* ---- work timer: counts only active time (pauses when the page is hidden or after 3 idle minutes) ---- */
W.fmtTime=function(sec){sec=Math.max(0,Math.round(sec||0));var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
  return (h?h+' hr ':'')+(h||m?m+' min ':'')+s+' sec';};
W.clockText=function(sec){sec=Math.max(0,Math.floor(sec||0));var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60,p=function(n){return (n<10?'0':'')+n;};
  return h?h+':'+p(m)+':'+p(s):m+':'+p(s);};
W.timer={
  IDLE:180000,
  make:function(el){
    var T={ms:0,on:true,last:Date.now(),act:Date.now(),parts:[],cur:null,curMs:0,leaves:[],hidAt:0,hidPart:''};
    function wake(){T.act=Date.now();}
    ['pointerdown','keydown','touchstart','scroll','input','wheel'].forEach(function(ev){window.addEventListener(ev,wake,{passive:true,capture:true});});
    function tick(){
      var now=Date.now(),d=Math.min(now-T.last,2000);T.last=now;
      if(T.on&&!document.hidden&&now-T.act<W.timer.IDLE){T.ms+=d;if(T.cur)T.curMs+=d;}
      if(el)el.textContent='⏱ '+W.clockText(T.ms/1000);
    }
    // every time the page is hidden (other app, other tab, home screen, screen locked) counts as leaving the page
    document.addEventListener('visibilitychange',function(){var now=Date.now();T.last=now;
      if(document.hidden){if(T.on&&!T.hidAt){T.hidAt=now;T.hidPart=T.cur||'';}}
      else{wake();if(T.hidAt){T.leaves.push({part:T.hidPart,seconds:Math.round((now-T.hidAt)/1000)});T.hidAt=0;}}});
    setInterval(tick,1000);tick();
    function close(){if(T.cur){T.parts.push({part:T.cur,seconds:Math.round(T.curMs/1000)});T.cur=null;T.curMs=0;}}
    return {
      secs:function(){tick();return Math.round(T.ms/1000);},
      lap:function(name){tick();close();if(name){T.cur=name;T.curMs=0;}},
      stop:function(){tick();close();T.on=false;if(el)el.classList.add('stopped');},
      reset:function(){T.ms=0;T.parts=[];T.leaves=[];T.hidAt=0;T.cur=null;T.curMs=0;T.on=true;T.last=T.act=Date.now();if(el)el.classList.remove('stopped');tick();},
      parts:function(){return T.parts.slice();},
      leaves:function(){return T.leaves.slice();}
    };
  }
};

/* ---- "My saved answers" card used by every subject page ---- */
W.ui={
  toast:function(m){var t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('on');setTimeout(function(){t.classList.remove('on');},2200);},
  saved:function(el,subject){
    var subs=W.subs.list(subject),cfg=W.gh.cfg();
    var stat=function(r){return r.ghStatus==='sent'?'<span class="badge ok">☁ Saved to GitHub</span>':(r.ghStatus==='pending'?'<span class="badge wait">⏳ Waiting to send</span>':'<span class="muted">On this device only</span>');};
    el.innerHTML='<h2>📝 My saved answers</h2>'+(subs.length?subs.map(function(r){
      return '<div class="wc" style="margin-bottom:10px"><b>'+W.esc(r.title||r.exercise)+'</b>'+(r.name?' &middot; '+W.esc(r.name):'')+' &middot; '+stat(r)+
        '<div class="muted">'+W.esc(new Date(r.when).toLocaleString())+' &middot; '+r.pts+' of '+r.max+' points ('+r.pct+'%)'+(r.secs?' &middot; ⏱ '+W.fmtTime(r.secs):'')+'</div>'+
        (r.ghStatus==='pending'&&r.ghErr?'<div class="def" style="color:var(--warn)">'+W.esc(r.ghErr)+'</div>':'')+
        '<div class="row" style="margin-top:8px"><button class="b alt" data-dl="'+r.id+'">📊 Report (HTML)</button>'+
        (r.ghStatus==='pending'&&cfg?'<button class="b" data-send="'+r.id+'">↻ Send to GitHub</button>':'')+
        '<button class="b red" data-rm="'+r.id+'">Delete from this device</button></div></div>';}).join('')
      :'<p class="muted">Nothing saved yet. Finish an exercise and press Submit.</p>');
    var find=function(id){return subs.filter(function(r){return String(r.id)===String(id);})[0];};
    el.querySelectorAll('[data-dl]').forEach(function(b){b.onclick=function(){var r=find(b.dataset.dl);if(r&&!W.saveReport(r.report,r.file||'answers.txt'))W.ui.toast('Could not download');};});
    el.querySelectorAll('[data-send]').forEach(function(b){b.onclick=function(){var r=find(b.dataset.send);if(!r)return;b.disabled=true;
      W.gh.saveRecord(r).then(function(res){if(res.ok){W.subs.patch(r.id,{ghStatus:'sent',ghErr:''});W.ui.toast('Sent to GitHub');}else{W.subs.patch(r.id,{ghErr:W.gh.msg(res)});W.ui.toast('Not sent');}W.ui.saved(el,subject);});};});
    el.querySelectorAll('[data-rm]').forEach(function(b){b.onclick=function(){var r=find(b.dataset.rm);if(r&&confirm(r.ghStatus==='pending'?'These answers have NOT reached GitHub yet. Delete them anyway?':'Delete this copy from this device? (The copy on GitHub stays.)')){W.subs.remove(r.id);W.ui.saved(el,subject);}};});
    W.gh.flush(subject,function(n){if(n)W.ui.toast('Sent '+n+' saved answer'+(n>1?'s':'')+' to GitHub');W.ui.saved(el,subject);});
  }
};

/* ---- HTML progress reports (every subject) ----
   W.report.norm(record)  -> one common shape for any saved record (this device or GitHub)
   W.report.body(n)       -> summary + section scores + every answer (HTML fragment)
   W.report.doc(n)        -> a complete HTML page for one submit
   W.report.CSS           -> the report look */
W.report=(function(){
  function subj(k){for(var i=0;i<SUBJECTS.length;i++)if(SUBJECTS[i].key===k)return SUBJECTS[i];return {key:k,label:k,icon:'📘',color:'#1f7a5c'};}
  function pc(p){return p>=90?'#2b9348':p>=75?'#7cb518':p>=60?'#e9a23b':'#d62828';}
  function pct(a,b){return b?Math.round(a/b*100):0;}
  function bar(p){return '<div class="bar"><i style="width:'+Math.max(3,p)+'%;background:'+pc(p)+'"></i></div>';}
  function stars(p){var n=p>=90?5:p>=75?4:p>=60?3:p>=40?2:1;return new Array(n+1).join('⭐')+new Array(6-n).join('☆');}
  function pretty(s){s=String(s||'').replace(/[-_]+/g,' ');return s.charAt(0).toUpperCase()+s.slice(1);}
  var FEEL={easy:'😀 Easy',ok:'🙂 OK',hard:'😕 Hard'};
  var CSS='*{box-sizing:border-box}body{margin:0;font-family:"Lexend","Segoe UI",Verdana,Arial,sans-serif;background:#f6f7fb;color:#222;font-size:16px;line-height:1.45}'+
  '.rp{max-width:980px;margin:0 auto;padding:16px 14px 60px}.rh{color:#fff;border-radius:18px;padding:18px 20px;margin-bottom:14px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.rh h1{margin:4px 0;font-size:26px}.rh .k{font-size:13px;letter-spacing:.06em;text-transform:uppercase;opacity:.9}'+
  '.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:12px 0}.tile{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 1px 5px rgba(0,0,0,.07)}.tile .l{font-size:13px;color:#666}.tile .v{font-size:20px;font-weight:800}'+
  '.box{background:#fff;border-radius:16px;padding:14px 16px;margin:14px 0;box-shadow:0 1px 6px rgba(0,0,0,.07)}.box h2{margin:0 0 10px;font-size:20px}'+
  'table{border-collapse:collapse;width:100%;font-size:15px}th,td{padding:7px 8px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}th{background:#f1f3f8;font-size:13px}'+
  '.bar{background:#eee;border-radius:99px;height:14px;min-width:80px;overflow:hidden}.bar i{display:block;height:100%;border-radius:99px;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
  '.sec{margin:12px 0;border:1px solid #eee;border-radius:12px;overflow:hidden}.sec h3{margin:0;padding:8px 12px;background:#f1f3f8;font-size:16px;display:flex;gap:8px}.sec h3 .s{margin-left:auto;font-size:14px}'+
  '.q{padding:7px 12px;border-top:1px solid #f2f2f2}.ok{color:#1b7a3a}.no{color:#c1121f}.mut{color:#777;font-size:14px}.wr{background:#fffbea;border-radius:8px;padding:6px 9px;margin-top:4px;white-space:pre-wrap}'+
  '.chip{display:inline-block;background:#fff1b8;border-radius:99px;padding:2px 10px;margin:2px;font-weight:700}'+
  'details{background:#fff;border-radius:14px;margin:8px 0;border:1px solid #eee}summary{cursor:pointer;padding:10px 12px;font-weight:700}details>div{padding:0 12px 10px}'+
  '.btn{font:inherit;border:none;border-radius:12px;padding:9px 14px;font-weight:700;background:#1f7a5c;color:#fff;cursor:pointer;font-size:15px;text-decoration:none;display:inline-block}.btn.g{background:#fff;color:#1f7a5c;border:2px solid #1f7a5c}'+
  '.row2{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}'+
  '@media print{body{background:#fff}.np{display:none!important}details:not([open])>div{display:block}.box,.tile{box-shadow:none;border:1px solid #ddd}}';

  function sections(log){
    var out=[],by={};
    (log||[]).forEach(function(e){if(e.unscored||e.practice||e.notTested)return;var t=e.sec||'Questions';
      if(!by[t]){by[t]={title:t,ok:0,max:0};out.push(by[t]);}by[t].max++;if(e.first)by[t].ok++;});
    return out;
  }
  // any saved record -> one shape. path = where it is on GitHub (for remote records)
  function norm(x,src,path){
    if(!x)return null;
    var fromPath=path?path.split('/answers/')[0].split('/').pop():'';
    if(x.sections&&x.slug){
      return {subject:'Social-Study',exercise:x.slug,title:x.title||pretty(x.slug),name:x.name,when:x.when,id:Date.parse(x.when),pts:x.pts,max:x.max,pct:x.pct,
        secs:x.secs||0,leftN:x.left?x.left.n:0,leftSecs:x.left?Math.round((x.left.ms||0)/1000):0,feel:x.feel||'',parts:[],
        sections:x.sections.filter(function(s){return s.max>0;}).map(function(s){return {title:s.title,ok:s.ok,max:s.max};}),ss:x,src:src,path:path||''};
    }
    var log=x.log||x.answers||[],lv=x.leaves||(x.leftPage&&x.leftPage.each)||[];
    var n={subject:x.subject||fromPath||'',exercise:x.exercise||'',title:x.title||pretty(x.exercise),name:x.name||'',when:x.when,id:Date.parse(x.when),
      pts:x.pts!=null?x.pts:x.points,max:x.max!=null?x.max:x.outOf,pct:x.pct!=null?x.pct:x.percent,secs:x.secs!=null?x.secs:(x.seconds||0),
      parts:x.parts||x.timeByPart||[],leaves:lv,leftN:lv.length,leftSecs:lv.reduce(function(a,y){return a+(y.seconds||0);},0),feel:x.feel||'',log:log,src:src,path:path||''};
    n.sections=sections(log);
    return n;
  }
  function tiles(n){
    var sc=(n.log||[]).filter(function(e){return !e.unscored&&!e.practice&&!e.notTested;}),first=sc.filter(function(e){return e.first;}).length;
    var h='<div class="tiles"><div class="tile"><div class="l">Score</div><div class="v" style="color:'+pc(n.pct)+'">'+n.pct+'%</div><div class="mut">'+n.pts+' of '+n.max+' points</div></div>'+
      '<div class="tile"><div class="l">Stars</div><div class="v" style="font-size:17px">'+stars(n.pct)+'</div></div>';
    if(n.log)h+='<div class="tile"><div class="l">Right on the 1st try</div><div class="v">'+first+' / '+sc.length+'</div></div>';
    h+='<div class="tile"><div class="l">⏱ Time spent</div><div class="v" style="font-size:17px">'+esc(W.fmtTime(n.secs))+'</div></div>'+
      '<div class="tile"><div class="l">👀 Left the page</div><div class="v" style="font-size:17px">'+n.leftN+' time'+(n.leftN===1?'':'s')+'</div>'+(n.leftN?'<div class="mut">away '+esc(W.fmtTime(n.leftSecs))+'</div>':'')+'</div>';
    if(n.feel)h+='<div class="tile"><div class="l">How it felt</div><div class="v" style="font-size:17px">'+esc(FEEL[n.feel]||n.feel)+'</div></div>';
    return h+'</div>';
  }
  function body(n){
    if(n.ss&&window.SSP&&window.SSP.partBody)return window.SSP.partBody(n.ss);
    var h=tiles(n);
    if(n.sections.length){
      h+='<div class="box"><h2>📊 Score by section</h2><table><tr><th>Section</th><th>Right 1st try</th><th style="width:40%">Progress</th><th>%</th></tr>';
      n.sections.forEach(function(s){var p=pct(s.ok,s.max);h+='<tr><td>'+esc(s.title)+'</td><td>'+s.ok+' / '+s.max+'</td><td>'+bar(p)+'</td><td><b style="color:'+pc(p)+'">'+p+'%</b></td></tr>';});
      h+='</table></div>';
    }
    var pw=(n.log||[]).filter(function(e){return e.practice;}).map(function(e){return String(e.q).replace(/^Say the word:\s*/,'');});
    if(pw.length)h+='<div class="box"><h2>🗣️ Words to practice saying</h2>'+pw.map(function(w){return '<span class="chip">'+esc(w)+'</span>';}).join('')+'</div>';
    var tp=(n.parts||[]).filter(function(p){return p.seconds>0;});
    if(tp.length)h+='<div class="box"><h2>⏱ Time on each part</h2><table>'+tp.map(function(p){return '<tr><td>'+esc(p.part)+'</td><td>'+esc(W.fmtTime(p.seconds))+'</td></tr>';}).join('')+'</table></div>';
    if(n.log&&n.log.length){
      h+='<div class="box"><h2>📝 Her answers</h2><p class="mut">✅ right on the first try &nbsp; 🔁 needed more tries &nbsp; 🗣️ practice word &nbsp; 🎤 not tested</p>';
      var cur=null;
      n.log.forEach(function(e){
        if(e.sec!==cur){if(cur!==null)h+='</div>';cur=e.sec;var s=null;n.sections.forEach(function(x){if(x.title===cur)s=x;});
          h+='<div class="sec"><h3>'+esc(cur||'Questions')+'<span class="s">'+(s?s.ok+' / '+s.max:'')+'</span></h3>';}
        var ic=e.practice?'🗣️':e.notTested?'🎤':e.first?'✅':'🔁',tr=(e.tried||[]).map(String);
        var long=tr.length===1&&tr[0].length>35;
        h+='<div class="q"><div>'+ic+' '+esc(e.q)+'</div>'+
          (long?'<div class="wr">'+esc(tr[0])+'</div>':'<div class="mut">Her answer'+(tr.length>1?'s':'')+': <b class="'+(e.first?'ok':'no')+'">'+(tr.length?tr.map(esc).join(' → '):'(none)')+'</b>'+
          (!e.first&&!e.practice&&!e.notTested&&e.answer!=null&&String(e.answer)!==tr[tr.length-1]?' &nbsp;•&nbsp; Correct: <b class="ok">'+esc(e.answer)+'</b>':'')+'</div>')+'</div>';
      });
      if(cur!==null)h+='</div>';h+='</div>';
    }
    if(n.leaves&&n.leaves.length)h+='<div class="box"><h2>👀 Times she left the page</h2><table>'+n.leaves.map(function(x,k){return '<tr><td>'+(k+1)+'. During '+esc(x.part||'the start')+'</td><td>away '+esc(W.fmtTime(x.seconds))+'</td></tr>';}).join('')+'</table></div>';
    return h;
  }
  function header(color,kicker,title,sub){return '<div class="rh" style="background:linear-gradient(135deg,'+color+',#222c)"><div class="k">'+esc(kicker)+'</div><h1>'+esc(title)+'</h1><div>'+sub+'</div></div>';}
  function page(title,inner){return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>'+CSS+'</style></head><body><div class="rp">'+inner+'</div></body></html>';}
  function doc(n){
    var s=subj(n.subject);
    return page('Progress Report – '+n.title,header(s.color,'Progress report • '+s.icon+' '+s.label,n.title,'👤 '+esc(n.name||'—')+' &nbsp;•&nbsp; 📅 '+esc(new Date(n.when).toLocaleString()))+body(n));
  }
  return {norm:norm,body:body,doc:doc,page:page,header:header,CSS:CSS,pc:pc,pct:pct,bar:bar,subj:subj,
    download:function(html,fname){try{var b=new Blob([html],{type:'text/html'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fname;document.body.appendChild(a);a.click();setTimeout(function(){try{URL.revokeObjectURL(a.href);}catch(e){}a.remove();},800);return true;}catch(e){return false;}}};
})();
// Download buttons on the exercise pages: give the HTML report when we know the submit, otherwise the text file.
W.saveReport=function(text,fname){
  var r=W.subs.list().filter(function(x){return x.report===text;})[0];
  if(r)return W.report.download(W.report.doc(W.report.norm(r,'local')),String(fname||r.file||'report').replace(/\.txt$/,'')+'.html');
  return W.saveTextFile(text,fname);
};
})();
