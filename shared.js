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

var W=window.W={CONFIG:CONFIG,SUBJECTS:SUBJECTS,AUTH:AUTH,VERSION:'20261210a'};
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
  var html=W.isHtml(text);if(html)fname=W.htmlName(fname);
  try{var bl=new Blob([text],{type:html?'text/html':'text/plain'});var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=fname;
    document.body.appendChild(a);a.click();setTimeout(function(){try{URL.revokeObjectURL(a.href);}catch(e){}a.remove();},800);return true;}catch(e){return false;}
};

/* ---- progress report as a web page (HTML) ----
   Every exercise still writes its report as plain lines of text; W.reportHtml turns those lines
   into a styled page that opens in any browser. Old text reports (saved before Dec 2026) are converted too. */
W.isHtml=function(t){return /^\s*<!doctype html/i.test(String(t||''));};
W.htmlName=function(f){f=String(f||'answers');return /\.html?$/i.test(f)?f:f.replace(/\.txt$/i,'')+'.html';};
W.reportHtml=function(text){
  if(W.isHtml(text))return text;
  var lines=String(text||'').replace(/\r/g,'').split('\n');
  var title=(lines.shift()||'Student answers').replace(/\s*-\s*STUDENT ANSWERS\s*$/i,'').trim()||'Student answers';
  var info={},order=[],legend=[],notes=[],sections=[],cur=null,item=null,m;
  var TAG=/^\[(OK|RETRY|PRACTICE|NOT TESTED)\]\s*/;
  function sec(n){cur={name:n,items:[],rows:[]};sections.push(cur);item=null;}
  lines.forEach(function(l){
    if(!l.trim())return;
    if((m=l.match(/^==\s*(.*?)\s*==\s*$/))){sec(m[1]);return;}
    if(/^\[[A-Z ]+\] = /.test(l)){l.split(/\s{3,}/).forEach(function(p){var k=p.match(/^\[([A-Z ]+)\] = (.*)$/);if(k)legend.push([k[1],k[2]]);});return;}
    if((m=l.match(TAG))){if(!cur)sec('');item={st:m[1],q:l.replace(TAG,''),d:[]};cur.items.push(item);return;}
    if((m=l.match(/^(\d+)\.\s+(.*)$/))){if(!cur)sec('');item={st:'',n:m[1],q:m[2],d:[]};cur.items.push(item);return;}
    if(/^\s/.test(l)){
      var t=l.trim();
      if(item){var k=t.match(/^([A-Za-z][A-Za-z ]{1,24}):\s*(.*)$/);item.d.push(k?{k:k[1],v:k[2]}:{k:'',v:t});}
      else if(cur)cur.rows.push(t.replace(/^\d+\.\s*/,''));
      else notes.push(t);
      return;
    }
    if(!cur){var kv=l.match(/^([A-Za-z][A-Za-z ]{1,30}):\s*(.*)$/);if(kv){info[kv[1]]=kv[2];order.push(kv[1]);}else notes.push(l);return;}
    cur.rows.push(l.trim());
  });
  var e=esc,count={OK:0,RETRY:0,PRACTICE:0,'NOT TESTED':0},total=0;
  sections.forEach(function(s){s.items.forEach(function(it){if(it.st){count[it.st]++;total++;}});});
  var sc=(info.Score||'').match(/(\d+)\s+of\s+(\d+)\s+points\s*\((\d+)%\)/),pct=sc?+sc[3]:null;
  var tone=pct==null?'#64748b':(pct>=85?'#15803d':(pct>=65?'#b45309':'#b91c1c'));
  var praiseLine=pct==null?'':(pct>=85?'Great work!':(pct>=65?'Good effort. A few things to practice.':'Keep practicing. Look at the orange and purple ones below.'));
  var shown={Name:1,Date:1,Score:1},tiles='';
  function tile(label,val,sub){return '<div class="tile"><div class="tl">'+e(label)+'</div><div class="tv">'+val+'</div>'+(sub?'<div class="ts">'+e(sub)+'</div>':'')+'</div>';}
  if(sc)tiles+=tile('Score',e(sc[1])+' <small>of '+e(sc[2])+'</small>',sc[3]+'%');
  order.forEach(function(k){
    if(shown[k]||/practice/i.test(k))return;shown[k]=1;
    var v=info[k],mm=v.match(/^(\d+)\s+of\s+(\d+)\s*(.*)$/),pm=v.match(/^(.*?)\s*\((.*)\)\s*$/);
    if(mm)tiles+=tile(k,e(mm[1])+' <small>of '+e(mm[2])+'</small>',mm[3]);
    else if(pm)tiles+=tile(k,e(pm[1]),pm[2]);
    else if(v.length<=28)tiles+=tile(k,e(v),'');
    else notes.push(k+': '+v);
  });
  var practice=order.filter(function(k){return /practice/i.test(k);}).map(function(k){
    return '<div class="practice"><b>📌 '+e(k)+':</b> '+info[k].split(/\s*,\s*/).filter(Boolean).map(function(w){return '<span class="pw">'+e(w)+'</span>';}).join(' ')+'</div>';}).join('');
  var LBL={OK:'✓ First try',RETRY:'↻ Needed retries',PRACTICE:'🗣 Practice word','NOT TESTED':'– Not tested'},CLS={OK:'ok',RETRY:'re',PRACTICE:'pr','NOT TESTED':'nt'};
  var chips=total?'<div class="filters" id="flt"><button class="f on" data-f="all">All ('+total+')</button>'+
    ['OK','RETRY','PRACTICE','NOT TESTED'].filter(function(s){return count[s];}).map(function(s){return '<button class="f '+CLS[s]+'" data-f="'+CLS[s]+'">'+LBL[s]+' ('+count[s]+')</button>';}).join('')+'</div>':'';
  function norm(s){return String(s||'').trim().toLowerCase();}
  function details(it){
    var ans=it.d.filter(function(d){return /^correct answer$/i.test(d.k);})[0];
    return it.d.map(function(d){
      if(/^her answers$/i.test(d.k)){
        var parts=d.v.split(/\s+>\s+/);
        return '<div class="dl"><span class="dk">Her answers</span><span class="tries">'+parts.map(function(p,i){
          var c=(ans&&norm(p)===norm(ans.v))?'good':(i<parts.length-1||it.st==='RETRY'?'miss':'');
          return '<span class="try '+c+'">'+e(p)+'</span>';}).join('<span class="arr">→</span>')+'</span></div>';
      }
      if(/^correct answer$/i.test(d.k))return '<div class="dl"><span class="dk">Correct answer</span><span class="ans">'+e(d.v)+'</span></div>';
      return '<div class="dl">'+(d.k?'<span class="dk">'+e(d.k)+'</span>':'')+'<span>'+e(d.v).replace(/\[x\]/g,'<b style="color:#15803d">✓</b>').replace(/\[ \]/g,'<b style="color:#b91c1c">✗</b>')+'</span></div>';
    }).join('');
  }
  var body=sections.map(function(s){
    var h=s.name?'<h2>'+e(s.name)+'</h2>':'';
    var its=s.items.map(function(it){
      var c=it.st?CLS[it.st]:'plain';
      return '<div class="item '+c+'">'+(it.st?'<span class="badge '+c+'">'+LBL[it.st]+'</span>':'<span class="num">'+e(it.n)+'</span>')+
        '<div class="q">'+e(it.q)+'</div>'+details(it)+'</div>';}).join('');
    var rows=s.rows.length?'<ul class="rows">'+s.rows.map(function(r){return '<li>'+e(r)+'</li>';}).join('')+'</ul>':'';
    return '<section class="card">'+h+its+rows+'</section>';
  }).join('');
  var leg=legend.length?'<div class="legend">'+legend.map(function(x){return '<span><span class="badge '+(CLS[x[0]]||'nt')+'">'+(LBL[x[0]]||e(x[0]))+'</span> '+e(x[1])+'</span>';}).join('')+'</div>':'';
  var css='*{box-sizing:border-box}body{margin:0;background:#f4f6fb;color:#1e293b;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'+
    '.wrap{max-width:900px;margin:0 auto;padding:20px 16px 48px}'+
    'header{background:linear-gradient(135deg,#2f6fed,#6a4c93);color:#fff;border-radius:18px;padding:22px 24px;display:flex;gap:20px;align-items:center;flex-wrap:wrap}'+
    'header h1{margin:0 0 4px;font-size:24px;line-height:1.25}header .who{opacity:.92}'+
    '.ring{--p:0;width:96px;height:96px;border-radius:50%;flex:none;display:grid;place-items:center;background:conic-gradient(#fff calc(var(--p)*1%),rgba(255,255,255,.25) 0)}'+
    '.ring div{width:76px;height:76px;border-radius:50%;background:'+tone+';display:grid;place-items:center;font-weight:800;font-size:22px}'+
    '.praise{margin-top:6px;font-weight:600}'+
    '.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:16px 0}'+
    '.tile{background:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 1px 3px rgba(15,23,42,.08)}.tl{font-size:13px;color:#64748b;text-transform:uppercase;letter-spacing:.04em}.tv{font-size:22px;font-weight:700}.tv small{font-size:14px;color:#64748b;font-weight:500}.ts{font-size:13px;color:#64748b}'+
    '.practice{background:#f3e8ff;border-radius:12px;padding:10px 14px;margin:10px 0}.pw{display:inline-block;background:#fff;border:1px solid #c4b5fd;border-radius:999px;padding:1px 10px;margin:2px}'+
    '.note{color:#475569;margin:6px 2px}.legend{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:13px;color:#475569;margin:8px 2px}'+
    '.filters{position:sticky;top:0;z-index:2;background:#f4f6fb;padding:8px 0;display:flex;flex-wrap:wrap;gap:8px}'+
    '.f{border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:6px 12px;font:inherit;font-size:14px;cursor:pointer}.f.on{background:#1e293b;color:#fff;border-color:#1e293b}'+
    '.card{background:#fff;border-radius:16px;padding:16px 18px;margin:14px 0;box-shadow:0 1px 3px rgba(15,23,42,.08)}.card h2{margin:0 0 10px;font-size:19px;color:#334155}'+
    '.item{border-left:5px solid #cbd5e1;border-radius:10px;background:#f8fafc;padding:10px 12px;margin:10px 0}.item.ok{border-color:#16a34a}.item.re{border-color:#f59e0b;background:#fffbeb}.item.pr{border-color:#9333ea;background:#faf5ff}.item.nt{border-color:#94a3b8}'+
    '.badge{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px;color:#fff;background:#94a3b8;white-space:nowrap}.badge.ok{background:#16a34a}.badge.re{background:#d97706}.badge.pr{background:#9333ea}'+
    '.num{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#2f6fed;color:#fff;font-weight:700;font-size:13px}'+
    '.q{font-weight:600;margin:4px 0 6px}.dl{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin:3px 0}.dk{font-size:13px;color:#64748b;min-width:110px}'+
    '.tries{display:inline-flex;flex-wrap:wrap;gap:4px;align-items:center}.try{border-radius:8px;padding:1px 8px;background:#e2e8f0}.try.miss{background:#fee2e2;color:#991b1b;text-decoration:line-through}.try.good{background:#dcfce7;color:#166534}.arr{color:#94a3b8}'+
    '.ans{font-weight:700;color:#166534}.rows{margin:0;padding-left:20px}.rows li{margin:4px 0}'+
    '.bar{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.bar button{border:0;border-radius:10px;padding:8px 14px;font:inherit;background:#1e293b;color:#fff;cursor:pointer}'+
    'footer{color:#94a3b8;font-size:13px;text-align:center;margin-top:24px}'+
    '@media print{body{background:#fff}.filters,.bar{display:none}.card,.tile{box-shadow:none;border:1px solid #e2e8f0}.item{break-inside:avoid}header{-webkit-print-color-adjust:exact;print-color-adjust:exact}}';
  var js='(function(){var b=document.querySelectorAll("#flt .f");for(var i=0;i<b.length;i++)b[i].onclick=function(){var f=this.getAttribute("data-f");'+
    'for(var j=0;j<b.length;j++)b[j].className=b[j].className.replace(" on","");this.className+=" on";'+
    'var it=document.querySelectorAll(".item");for(var k=0;k<it.length;k++)it[k].style.display=(f==="all"||it[k].classList.contains(f))?"":"none";'+
    'var s=document.querySelectorAll("section.card");for(var n=0;n<s.length;n++){var v=s[n].querySelectorAll(".item"),any=!v.length;for(var q=0;q<v.length;q++)if(v[q].style.display!=="none")any=true;s[n].style.display=any?"":"none";}};})();';
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+e(title)+' - Progress report'+(info.Name&&!/not entered/.test(info.Name)?' - '+e(info.Name):'')+'</title><style>'+css+'</style></head><body><div class="wrap">'+
    '<header>'+(sc?'<div class="ring" style="--p:'+pct+'"><div>'+pct+'%</div></div>':'')+'<div><h1>'+e(title)+'</h1>'+
    '<div class="who">'+e(info.Name||'')+(info.Date?' &middot; '+e(info.Date):'')+'</div>'+(praiseLine?'<div class="praise">'+e(praiseLine)+'</div>':'')+'</div></header>'+
    '<div class="tiles">'+tiles+'</div>'+practice+notes.map(function(n){return '<p class="note">'+e(n)+'</p>';}).join('')+leg+chips+body+
    '<div class="bar"><button onclick="window.print()">🖨 Print</button></div><footer>8th Grade Learning Hub &middot; progress report</footer></div><script>'+js+'<\/script></body></html>\n';
};
W.openReport=function(text){
  try{var u=URL.createObjectURL(new Blob([W.reportHtml(text)],{type:'text/html'}));var w=window.open(u,'_blank');if(!w)location.href=u;setTimeout(function(){try{URL.revokeObjectURL(u);}catch(e){}},60000);return true;}catch(e){return false;}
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
  raw:function(){return W.store.get('gh',null)||{};},
  cfg:function(){var c=W.gh.raw();if(!c.token)return null;return {owner:c.owner||CONFIG.owner,repo:c.repo||CONFIG.repo,branch:c.branch||CONFIG.branch,token:c.token};},
  msg:function(r){
    if(r.status===401)return 'GitHub did not accept the token (it may be expired or mistyped).';
    if(r.status===403)return 'The token is not allowed to write to this repository (it needs Contents: Read and write).';
    if(r.status===404)return 'Repository, branch or folder not found, or the token does not have access to it.';
    if(r.status===0)return 'No internet connection right now.';
    if(r.status===-1)return 'GitHub saving is not set up yet.';
    return 'GitHub said: '+(r.msg||('error '+r.status));
  },
  put:function(c,path,text){
    var url='https://api.github.com/repos/'+encodeURIComponent(c.owner)+'/'+encodeURIComponent(c.repo)+'/contents/'+path.split('/').map(encodeURIComponent).join('/');
    var body={message:'Add answers: '+path,content:b64(text),branch:c.branch};
    return fetch(url,{method:'PUT',headers:{'Authorization':'Bearer '+c.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify(body)})
      .then(function(r){
        if(r.status===200||r.status===201||r.status===422)return {ok:true};     // 422 = that exact file is already there
        return r.json().catch(function(){return {};}).then(function(j){return {ok:false,status:r.status,msg:(j&&j.message)||''};});
      }).catch(function(){return {ok:false,status:0,msg:'offline'};});
  },
  // rec needs: dir, exercise, file name, report (text; saved as an .html page), name, when, pts, max, pct, log
  saveRecord:function(rec){
    var c=W.gh.cfg();if(!c)return Promise.resolve({ok:false,status:-1});
    var dir=(rec.dir||'').replace(/^\/+|\/+$/g,'');
    var base=(dir?dir+'/':'')+'answers/'+rec.exercise+'/'+String(rec.file||'answers').replace(/\.(txt|html?)$/i,'');
    var data=JSON.stringify({exercise:rec.exercise,name:rec.name,when:rec.when,points:rec.pts,outOf:rec.max,percent:rec.pct,seconds:rec.secs||null,timeSpent:rec.secs?W.fmtTime(rec.secs):null,timeByPart:rec.parts||null,leftPage:rec.leaves?{times:rec.leaves.length,secondsAway:rec.leaves.reduce(function(a,x){return a+x.seconds;},0),each:rec.leaves}:null,answers:rec.log},null,2);
    return W.gh.put(c,base+'.html',W.reportHtml(rec.report)).then(function(r1){if(!r1.ok)return r1;return W.gh.put(c,base+'.json',data);});
  },
  test:function(c){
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
        '<div class="row" style="margin-top:8px"><button class="b" data-view="'+r.id+'">📊 View report</button><button class="b alt" data-dl="'+r.id+'">⬇ Download</button>'+
        (r.ghStatus==='pending'&&cfg?'<button class="b" data-send="'+r.id+'">↻ Send to GitHub</button>':'')+
        '<button class="b red" data-rm="'+r.id+'">Delete from this device</button></div></div>';}).join('')
      :'<p class="muted">Nothing saved yet. Finish an exercise and press Submit.</p>');
    var find=function(id){return subs.filter(function(r){return String(r.id)===String(id);})[0];};
    el.querySelectorAll('[data-view]').forEach(function(b){b.onclick=function(){var r=find(b.dataset.view);if(r&&!W.openReport(r.report))W.ui.toast('Could not open the report');};});
    el.querySelectorAll('[data-dl]').forEach(function(b){b.onclick=function(){var r=find(b.dataset.dl);if(r&&!W.saveTextFile(W.reportHtml(r.report),W.htmlName(r.file||'answers')))W.ui.toast('Could not download');};});
    el.querySelectorAll('[data-send]').forEach(function(b){b.onclick=function(){var r=find(b.dataset.send);if(!r)return;b.disabled=true;
      W.gh.saveRecord(r).then(function(res){if(res.ok){W.subs.patch(r.id,{ghStatus:'sent',ghErr:''});W.ui.toast('Sent to GitHub');}else{W.subs.patch(r.id,{ghErr:W.gh.msg(res)});W.ui.toast('Not sent');}W.ui.saved(el,subject);});};});
    el.querySelectorAll('[data-rm]').forEach(function(b){b.onclick=function(){var r=find(b.dataset.rm);if(r&&confirm(r.ghStatus==='pending'?'These answers have NOT reached GitHub yet. Delete them anyway?':'Delete this copy from this device? (The copy on GitHub stays.)')){W.subs.remove(r.id);W.ui.saved(el,subject);}};});
    W.gh.flush(subject,function(n){if(n)W.ui.toast('Sent '+n+' saved answer'+(n>1?'s':'')+' to GitHub');W.ui.saved(el,subject);});
  }
};
})();
