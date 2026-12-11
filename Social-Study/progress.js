/* progress.js – Social Studies: "Submit my answers" on every part page, and HTML progress reports.
   - On a part page: adds a Submit button. Each submit is saved in this browser and, when GitHub saving is set up
     (Parent settings on the main page), as an HTML report + JSON in  Social-Study/answers/<part>/ .
   - report.html?ch=11 shows the chapter progress report, section by section, for every part.
   Needs chapters.js (list of chapters and parts). shared.js is optional (used for GitHub saving). */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);}, $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s));};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var txt=function(el){return el?(el.textContent||'').replace(/\s+/g,' ').trim():'';};
var W=window.W||null, LS='ss_progress';
var CH=window.SS_CHAPTERS||{};
var SSP=window.SSP={};

/* ---------- small helpers ---------- */
function fmtT(s){s=Math.max(0,Math.round(s||0));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+' hr ':'')+(h||m?m+' min ':'')+x+' sec';}
function starsFor(p){return p>=90?5:p>=75?4:p>=60?3:p>=40?2:1;}
function starTxt(n){return '⭐'.repeat(n)+'☆'.repeat(5-n);}
function pctOf(ok,max){return max?Math.round(ok/max*100):0;}
function color(p){return p>=90?'#2b9348':p>=75?'#7cb518':p>=60?'#e9a23b':'#d62828';}
var FEEL={easy:'😀 Easy',ok:'🙂 OK',hard:'😕 Hard'};
function chapOf(slug){var m=/^ch(\d+)-part(\d+)/.exec(slug||'');return m?{ch:+m[1],part:+m[2]}:{ch:0,part:0};}
function partInfo(slug){var c=chapOf(slug),C=CH[c.ch];if(!C)return null;for(var i=0;i<C.parts.length;i++)if(C.parts[i].slug===slug)return C.parts[i];return null;}
function store(){try{return JSON.parse(localStorage.getItem(LS)||'{}')||{};}catch(e){return {};}}
function saveStore(a){try{localStorage.setItem(LS,JSON.stringify(a));return true;}catch(e){return false;}}
function keep(rec){var a=store(),L=(a[rec.slug]||[]).filter(function(r){return r.id!==rec.id;});L.unshift(rec);L.sort(function(x,y){return y.id-x.id;});a[rec.slug]=L.slice(0,12);saveStore(a);}
SSP.local=function(slug){var a=store();return slug?(a[slug]||[]):a;};
function patch(slug,id,p){var a=store();(a[slug]||[]).forEach(function(r){if(r.id===id)for(var k in p)r[k]=p[k];});saveStore(a);}
function ghCfg(){return W&&W.gh&&W.gh.cfg?W.gh.cfg():null;}
function repoInfo(){var c=ghCfg(),d=(W&&W.CONFIG)||{owner:'kacharo',repo:'8thGrade',branch:'main'};return c||{owner:d.owner,repo:d.repo,branch:d.branch,token:''};}
function folder(){return (W&&W.dir)?W.dir('Social-Study'):'Social-Study';}
function stamp(d){var p=function(n){return (n<10?'0':'')+n;};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes());}
function download(html,fname){try{var b=new Blob([html],{type:'text/html'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fname;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},800);}catch(e){alert('Could not download the report.');}}
SSP.download=download;

/* ---------- report look (shared by part reports and the chapter report) ---------- */
var CSS='*{box-sizing:border-box}body{margin:0;font-family:"Lexend","Segoe UI",Verdana,Arial,sans-serif;background:#f6f7fb;color:#222;font-size:16px;line-height:1.45}'+
'.rp{max-width:960px;margin:0 auto;padding:16px 14px 60px}.rh{color:#fff;border-radius:18px;padding:18px 20px;margin-bottom:14px}.rh h1{margin:4px 0;font-size:26px}.rh .k{font-size:13px;letter-spacing:.06em;text-transform:uppercase;opacity:.9}'+
'.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:12px 0}.tile{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 1px 5px rgba(0,0,0,.07)}.tile .l{font-size:13px;color:#666}.tile .v{font-size:22px;font-weight:800}'+
'.box{background:#fff;border-radius:16px;padding:14px 16px;margin:14px 0;box-shadow:0 1px 6px rgba(0,0,0,.07)}.box h2{margin:0 0 10px;font-size:20px}'+
'table{border-collapse:collapse;width:100%;font-size:15px}th,td{padding:7px 8px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}th{background:#f1f3f8;font-size:13px}'+
'.bar{background:#eee;border-radius:99px;height:14px;min-width:90px;overflow:hidden}.bar i{display:block;height:100%;border-radius:99px;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
'.pill{display:inline-block;border-radius:99px;padding:2px 10px;font-weight:700;font-size:13px;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
'.sec{margin:12px 0;border:1px solid #eee;border-radius:12px;overflow:hidden}.sec h3{margin:0;padding:8px 12px;background:#f1f3f8;font-size:16px;display:flex;gap:8px;align-items:center}.sec h3 .s{margin-left:auto;font-size:14px}'+
'.q{padding:7px 12px;border-top:1px solid #f2f2f2}.q .a{margin-top:2px}.ok{color:#1b7a3a}.no{color:#c1121f}.mut{color:#777;font-size:14px}.wr{background:#fffbea;border-radius:8px;padding:6px 9px;margin-top:4px;white-space:pre-wrap}'+
'.heat td,.heat th{text-align:center}.heat td:first-child,.heat th:first-child{text-align:left}.cell{border-radius:8px;padding:4px 2px;font-weight:800;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
'details{background:#fff;border-radius:14px;margin:10px 0;box-shadow:0 1px 5px rgba(0,0,0,.07)}summary{cursor:pointer;padding:12px 14px;font-weight:700;font-size:17px}details>div{padding:0 14px 12px}'+
'.btn{font:inherit;border:none;border-radius:12px;padding:9px 14px;font-weight:700;background:#1f7a5c;color:#fff;cursor:pointer;font-size:15px;text-decoration:none;display:inline-block}.btn.g{background:#fff;color:#1f7a5c;border:2px solid #1f7a5c}'+
'.bar-row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}'+
'@media print{body{background:#fff}.np{display:none!important}details{box-shadow:none}details:not([open])>div{display:block}.box,.tile{box-shadow:none;border:1px solid #ddd}}';
SSP.CSS=CSS;

function bar(p){return '<div class="bar"><i style="width:'+Math.max(3,p)+'%;background:'+color(p)+'"></i></div>';}
function scoredSecs(rec){return (rec.sections||[]).filter(function(s){return s.max>0;});}

/* summary table + every answer, for one submission */
function partBody(rec){
  var h='<div class="tiles">'+
    '<div class="tile"><div class="l">Score</div><div class="v" style="color:'+color(rec.pct)+'">'+rec.pct+'%</div><div class="mut">'+rec.pts+' of '+rec.max+' right</div></div>'+
    '<div class="tile"><div class="l">Stars</div><div class="v" style="font-size:18px">'+starTxt(rec.stars)+'</div></div>'+
    '<div class="tile"><div class="l">⏱ Time spent</div><div class="v" style="font-size:18px">'+esc(fmtT(rec.secs))+'</div></div>'+
    '<div class="tile"><div class="l">👀 Left the page</div><div class="v" style="font-size:18px">'+(rec.left&&rec.left.n?rec.left.n+' time'+(rec.left.n>1?'s':''):'0 times')+'</div>'+(rec.left&&rec.left.n?'<div class="mut">away '+esc(fmtT(rec.left.ms/1000))+'</div>':'')+'</div>'+
    '<div class="tile"><div class="l">How it felt</div><div class="v" style="font-size:18px">'+esc(FEEL[rec.feel]||'—')+'</div></div></div>';
  h+='<div class="box"><h2>📊 Score by section</h2><table><tr><th>Section</th><th>Right</th><th style="width:40%">Progress</th><th>%</th></tr>';
  (rec.sections||[]).forEach(function(s){
    if(s.max>0){var p=pctOf(s.ok,s.max);h+='<tr><td>'+esc(s.title)+'</td><td>'+s.ok+' / '+s.max+'</td><td>'+bar(p)+'</td><td><b style="color:'+color(p)+'">'+p+'%</b></td></tr>';}
    else if(s.written!=null){h+='<tr><td>'+esc(s.title)+'</td><td colspan="3" class="mut">Written answers — '+s.written+' of '+s.items.length+' answered (parent to review below)</td></tr>';}
  });
  h+='</table></div><div class="box"><h2>📝 Her answers</h2>';
  (rec.sections||[]).forEach(function(s){
    if(!s.items||!s.items.length)return;
    h+='<div class="sec"><h3>'+esc(s.title)+'<span class="s">'+(s.max>0?s.ok+' / '+s.max:'')+'</span></h3>';
    s.items.forEach(function(it){
      if(it.type==='pick'){
        h+='<div class="q"><div>'+(it.ok?'<span class="ok">✅</span>':'<span class="no">❌</span>')+' '+esc(it.q)+'</div><div class="a mut">Her answer: <b class="'+(it.ok?'ok':'no')+'">'+(it.a?esc(it.a):'(no answer)')+'</b>'+(it.ok?'':' &nbsp;•&nbsp; Correct: <b class="ok">'+esc(it.right)+'</b>')+'</div></div>';
      }else{
        h+='<div class="q"><div>'+(it.type==='write'?(it.ok?'<span class="ok">✅</span> ':'<span class="no">⚠️</span> '):'💬 ')+esc(it.q)+'</div><div class="wr">'+(it.a?esc(it.a):'<span class="mut">(left blank)</span>')+'</div></div>';
      }
    });
    h+='</div>';
  });
  return h+'</div>';
}
SSP.partBody=partBody;

function head(color_,kicker,title,sub){return '<div class="rh" style="background:linear-gradient(135deg,'+color_+',#222c)"><div class="k">'+esc(kicker)+'</div><h1>'+esc(title)+'</h1><div>'+sub+'</div></div>';}
function doc(title,body){return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>'+CSS+'</style></head><body><div class="rp">'+body+'</div></body></html>';}
function partDoc(rec){
  var C=CH[rec.chapter]||{};
  return doc('Progress Report – '+rec.title,
    head(C.color||'#1f7a5c','Progress report • Chapter '+rec.chapter+(C.title?': '+C.title:'')+' • Part '+rec.part,rec.title,
      '👤 '+esc(rec.name)+' &nbsp;•&nbsp; 📅 Submitted '+esc(new Date(rec.when).toLocaleString())+(rec.pages?' &nbsp;•&nbsp; 📚 pages '+esc(rec.pages):''))+partBody(rec));
}
SSP.partDoc=partDoc;

/* ---------- GitHub ---------- */
function fileBase(rec){return folder()+'/answers/'+rec.slug+'/'+rec.file;}
function send(rec){
  var c=ghCfg();if(!c)return Promise.resolve({ok:false,status:-1});
  return W.gh.put(c,fileBase(rec)+'.html',partDoc(rec)).then(function(r){if(!r.ok)return r;return W.gh.put(c,fileBase(rec)+'.json',JSON.stringify(rec,null,1));});
}
SSP.flush=function(done){
  if(!ghCfg())return;var a=store(),todo=[];Object.keys(a).forEach(function(k){a[k].forEach(function(r){if(r.gh!=='sent')todo.push(r);});});
  var i=0,sent=0;(function next(){if(i>=todo.length){done&&done(sent);return;}var r=todo[i++];
    send(r).then(function(res){if(res.ok){patch(r.slug,r.id,{gh:'sent',ghErr:''});sent++;next();}else{patch(r.slug,r.id,{ghErr:W.gh.msg(res)});done&&done(sent);}});})();
};
// newest submissions of a part that are on GitHub (works from any device; the repository is public)
SSP.remote=function(slug){
  var c=repoInfo(),hd={'Accept':'application/vnd.github+json'};if(c.token)hd.Authorization='Bearer '+c.token;
  var url=(W&&W.gh&&W.gh.dirUrl)?W.gh.dirUrl(c,folder()+'/answers/'+slug):'https://api.github.com/repos/'+c.owner+'/'+c.repo+'/contents/'+folder().split('/').map(encodeURIComponent).join('/')+'/answers/'+encodeURIComponent(slug)+'?ref='+encodeURIComponent(c.branch);
  return fetch(url,{headers:hd}).then(function(r){return r.ok?r.json():[];}).then(function(list){
    var js=(Array.isArray(list)?list:[]).filter(function(f){return /\.json$/.test(f.name);}).sort(function(a,b){return a.name<b.name?1:-1;}).slice(0,5);
    return Promise.all(js.map(function(f){return fetch(f.download_url).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});}));
  }).then(function(L){return (L||[]).filter(function(r){return r&&r.slug===slug&&r.sections;}).map(function(r){r.gh='sent';return r;});}).catch(function(){return [];});
};

/* ---------- part page: collect answers + Submit ---------- */
function collect(){
  if(window.__wcheck)window.__wcheck();
  var secs=[];
  $$('section.card').forEach(function(sec){
    var h=sec.querySelector('h2'),hc=h.cloneNode(true);$$('.num,.hint',hc).forEach(function(x){x.remove();});
    var S={num:txt(h.querySelector('.num')),title:txt(hc),items:[],ok:0,max:0};
    $$('select[data-ans]',sec).forEach(function(s){
      var row=s.closest('.row')||s.parentNode,c=row.cloneNode(true);$$('.ans,.mark',c).forEach(function(x){x.remove();});
      var cs=c.querySelector('select');if(cs){var b=document.createElement('span');b.textContent=' ____ ';cs.parentNode.replaceChild(b,cs);}
      var ok=!!s.value&&s.value===s.dataset.ans;S.items.push({type:'pick',q:txt(c),a:s.value,right:s.dataset.ans,ok:ok});S.max++;if(ok)S.ok++;
    });
    $$('.q-click',sec).forEach(function(q){
      var c=q.querySelector('.q').cloneNode(true);$$('.choices,.why,.ans,.mark',c).forEach(function(x){x.remove();});
      var bt=$$('.choice',q),p=q.dataset.picked,pk=(p!==undefined&&p!=='')?+p:-1,cor=+q.dataset.correct;
      S.items.push({type:'pick',q:txt(c),a:pk>=0?txt(bt[pk]):'',right:txt(bt[cor]),ok:pk===cor});S.max++;if(pk===cor)S.ok++;
    });
    $$('.wsent',sec).forEach(function(b){
      var w=((b.querySelector('.ww')||{}).childNodes||[{textContent:''}])[0].textContent.trim(),ok=b.dataset.ok==='1';
      S.items.push({type:'write',q:'Sentence with “'+w+'”',a:($('textarea',b)||{}).value||'',ok:ok});S.max++;if(ok)S.ok++;
    });
    var tas=$$('textarea',sec).filter(function(t){return !t.closest('.wsent');});
    if(tas.length){S.written=0;tas.forEach(function(t){
      var q=txt(t.parentNode.querySelector('b')),ph=(t.getAttribute('placeholder')||'').trim(),v=t.value.trim(),done=v&&v!==ph;
      if(done)S.written++;S.items.push({type:'text',q:q,a:done?v:'',ok:null});});}
    if(S.items.length)secs.push(S);
  });
  return secs;
}
SSP.collect=collect;

function initPart(){
  var slug=document.body.dataset.slug;if(!slug)return;
  var info=partInfo(slug)||{},cp=chapOf(slug),C=CH[cp.ch]||{};
  var tools=$('.score .tools');if(!tools)return;
  var btn=document.createElement('button');btn.className='btn';btn.id='submitBtn';btn.style.cssText='background:#ffd166;color:#222';btn.textContent='📤 Submit my answers';
  tools.appendChild(btn);
  var box=document.createElement('div');box.id='submitBox';box.style.cssText='background:#fff;color:#222;border-radius:14px;padding:12px;margin-top:12px;text-align:left;display:none';
  tools.parentNode.insertBefore(box,tools.nextSibling);
  function show(rec,msg){
    box.style.display='block';
    box.innerHTML='<b>✅ Submitted!</b> '+rec.pts+' / '+rec.max+' ('+rec.pct+'%) '+starTxt(rec.stars)+'<div style="font-size:15px;margin:6px 0" id="ghMsg">'+msg+'</div>'+
      '<div class="tools" style="justify-content:flex-start"><a class="btn" href="report.html?ch='+rec.chapter+'#'+rec.slug+'">📊 Chapter progress report</a><button class="btn ghost" id="dlRep">⬇ This part’s report (HTML)</button></div>';
    $('#dlRep').onclick=function(){download(partDoc(rec),rec.file+'.html');};
  }
  var last=SSP.local(slug)[0];
  if(last){var note=document.createElement('div');note.style.cssText='font-size:14px;margin-top:6px';note.innerHTML='Last submitted '+esc(new Date(last.when).toLocaleDateString())+': '+last.pct+'% • <a style="color:#fff" href="report.html?ch='+cp.ch+'#'+slug+'">see report</a>';tools.parentNode.insertBefore(note,box);}
  btn.onclick=function(){
    var secs=collect(),miss=0,pts=0,max=0;
    secs.forEach(function(s){pts+=s.ok;max+=s.max;s.items.forEach(function(it){if(it.type==='pick'&&!it.a)miss++;});});
    if(miss&&!confirm(miss+' question'+(miss>1?'s are':' is')+' not answered yet. Submit anyway?'))return;
    if(typeof tick==='function')try{tick();}catch(e){}
    var now=new Date(),name=(($('#nm')||{}).value||'').trim()||(W&&W.AUTH&&W.AUTH.user)||'Student',pct=pctOf(pts,max);
    var rec={v:1,id:now.getTime(),slug:slug,chapter:cp.ch,part:cp.part,title:txt($('header.top h1'))||info.title||slug,pages:(txt($('header.top .pages')).match(/[\d–-]+$/)||[''])[0],
      name:name,date:(($('#dt')||{}).value||''),when:now.toISOString(),pts:pts,max:max,pct:pct,stars:starsFor(pct),
      secs:typeof tMs!=='undefined'?Math.round(tMs/1000):0,left:typeof tLeft!=='undefined'?{n:tLeft.n,ms:tLeft.ms}:{n:0,ms:0},
      feel:document.body.dataset.feel||'',sections:secs,file:slug+'_'+name.replace(/[^A-Za-z0-9]+/g,'-')+'_'+stamp(now),gh:'pending'};
    keep(rec);
    if($('#scoreBtn'))$('#scoreBtn').click();
    if(!ghCfg()){show(rec,'💾 Saved on this device. (GitHub saving is not set up — a parent can turn it on in Parent settings on the main page. You can also download the report.)');return;}
    show(rec,'☁️ Sending to GitHub…');btn.disabled=true;
    send(rec).then(function(r){btn.disabled=false;
      if(r.ok){patch(slug,rec.id,{gh:'sent',ghErr:''});$('#ghMsg').textContent='☁️ Saved to GitHub: '+fileBase(rec)+'.html';}
      else{var m=W.gh.msg(r);patch(slug,rec.id,{ghErr:m});$('#ghMsg').textContent='💾 Saved on this device. Not sent to GitHub yet: '+m+' It will be sent automatically next time.';}
    });
  };
  SSP.flush();
}

/* ---------- index page: badges on part cards ---------- */
function initIndex(){
  $$('h2').forEach(function(h){var m=/Chapter (\d+)/.exec(h.textContent);if(!m||!CH[m[1]])return;
    var a=document.createElement('a');a.href='report.html?ch='+m[1];a.textContent='📊 Progress report';
    a.style.cssText='float:right;background:#fff;color:#222;border-radius:10px;padding:3px 10px;font-size:15px;text-decoration:none;font-weight:700';h.appendChild(a);});
  $$('a.pc').forEach(function(a){var slug=(a.getAttribute('href')||'').replace(/\.html$/,''),L=SSP.local(slug);if(!L.length)return;
    var b=document.createElement('span');b.className='pill';b.style.cssText='background:'+color(L[0].pct)+';align-self:flex-start;margin-top:6px';b.textContent='✅ '+L[0].pct+'%';a.appendChild(b);});
  SSP.flush();
}

/* ---------- chapter report page ---------- */
function initReport(root){
  document.head.insertAdjacentHTML('beforeend','<style>'+CSS+'</style>');
  var ch=+(new URLSearchParams(location.search).get('ch')||0),C=CH[ch];
  var pick='<div class="bar-row np">'+Object.keys(CH).map(function(k){return '<a class="btn'+(+k===ch?'':' g')+'" href="?ch='+k+'">Ch '+k+'</a>';}).join('')+'<a class="btn g" href="index.html">🏠 Worksheets</a></div>';
  if(!C){root.innerHTML=pick+'<div class="box"><h2>📊 Progress reports</h2><p>Pick a chapter above.</p></div>';return;}
  root.innerHTML=pick+'<div class="box">⏳ Loading…</div>';
  var data={};C.parts.forEach(function(p){data[p.slug]=SSP.local(p.slug).slice();});
  function merge(slug,L){var have={};data[slug].forEach(function(r){have[r.id]=1;});L.forEach(function(r){if(!have[r.id])data[slug].push(r);});data[slug].sort(function(a,b){return b.id-a.id;});}
  function draw(note){
    var done=0,sum=0,time=0,name='';
    C.parts.forEach(function(p){var L=data[p.slug];if(L.length){done++;sum+=L[0].pct;L.forEach(function(r){time+=r.secs||0;});name=name||L[0].name;}});
    var avg=done?Math.round(sum/done):0;
    var h=head(C.color,'Progress report • Social Studies','Chapter '+ch+': '+C.title,'👤 '+esc(name||'—')+' &nbsp;•&nbsp; 📅 Report made '+esc(new Date().toLocaleString()));
    h+='<div class="tiles"><div class="tile"><div class="l">Parts finished</div><div class="v">'+done+' / '+C.parts.length+'</div>'+bar(pctOf(done,C.parts.length))+'</div>'+
      '<div class="tile"><div class="l">Average score (latest tries)</div><div class="v" style="color:'+(done?color(avg):'#999')+'">'+(done?avg+'%':'—')+'</div></div>'+
      '<div class="tile"><div class="l">⏱ Total time (all tries)</div><div class="v" style="font-size:18px">'+esc(fmtT(time))+'</div></div></div>';
    // per part
    h+='<div class="box"><h2>📚 Parts</h2><table><tr><th>Part</th><th>Latest</th><th style="width:22%">Score</th><th>Best</th><th>Tries</th><th>Time</th><th>Left page</th><th>Felt</th></tr>';
    C.parts.forEach(function(p,i){var L=data[p.slug],r=L[0];
      if(!r){h+='<tr><td>'+p.icon+' '+(i+1)+'. <a href="'+p.slug+'.html">'+esc(p.title)+'</a></td><td colspan="7" class="mut">Not submitted yet</td></tr>';return;}
      var best=Math.max.apply(null,L.map(function(x){return x.pct;}));
      h+='<tr><td>'+p.icon+' '+(i+1)+'. <a href="#'+p.slug+'">'+esc(p.title)+'</a></td><td>'+esc(new Date(r.when).toLocaleDateString())+'</td><td>'+bar(r.pct)+'<b style="color:'+color(r.pct)+'">'+r.pct+'%</b> <span class="mut">('+r.pts+'/'+r.max+')</span></td><td>'+best+'%</td><td>'+L.length+'</td><td>'+esc(fmtT(r.secs))+'</td><td>'+(r.left?r.left.n:0)+'×</td><td>'+esc((FEEL[r.feel]||'—').split(' ')[0])+'</td></tr>';});
    h+='</table></div>';
    // section heat map
    var cols=[],lab={},clean=function(t){return t.replace(/^[^A-Za-z]+/,'');};
    C.parts.forEach(function(p){var r=data[p.slug][0];if(r)scoredSecs(r).forEach(function(s){var k=s.num;if(cols.indexOf(k)<0){cols.push(k);lab[k]=[];}if(lab[k].indexOf(clean(s.title))<0)lab[k].push(clean(s.title));});});
    cols.sort(function(a,b){return a-b;});
    if(cols.length){
      h+='<div class="box"><h2>🧩 Score by section (latest try)</h2><div style="overflow-x:auto"><table class="heat"><tr><th>Part</th>'+cols.map(function(c){return '<th>'+esc(lab[c].join(' / '))+'</th>';}).join('')+'</tr>';
      var tot={};
      C.parts.forEach(function(p,i){var r=data[p.slug][0];if(!r)return;var by={};scoredSecs(r).forEach(function(s){by[s.num]=s;});
        h+='<tr><td>'+p.icon+' Part '+(i+1)+'</td>'+cols.map(function(c){var s=by[c];if(!s)return '<td class="mut">—</td>';var q=pctOf(s.ok,s.max);tot[c]=tot[c]||[0,0];tot[c][0]+=s.ok;tot[c][1]+=s.max;
          return '<td><div class="cell" style="background:'+color(q)+'" title="'+s.ok+' / '+s.max+'">'+q+'%</div></td>';}).join('')+'</tr>';});
      h+='<tr><th>All parts</th>'+cols.map(function(c){var t=tot[c]||[0,0],q=pctOf(t[0],t[1]);return '<th><div class="cell" style="background:'+color(q)+'">'+q+'%</div></th>';}).join('')+'</tr></table></div>';
      var weak=cols.filter(function(c){var t=tot[c];return t&&pctOf(t[0],t[1])<70;});
      h+='<p>'+(weak.length?'💡 <b>Needs practice:</b> '+weak.map(function(c){return esc(lab[c].join(' / '));}).join(', '):'🎉 Every section is at 70% or better!')+'</p></div>';
    }
    // details
    h+='<h2 style="margin:20px 4px 6px">📝 Details for each part</h2>';
    C.parts.forEach(function(p,i){var L=data[p.slug],r=L[0];if(!r)return;
      h+='<details id="'+p.slug+'"'+(location.hash==='#'+p.slug?' open':'')+'><summary>'+p.icon+' Part '+(i+1)+': '+esc(p.title)+' — <span style="color:'+color(r.pct)+'">'+r.pct+'%</span> <span class="mut">('+esc(new Date(r.when).toLocaleString())+')</span></summary><div>'+partBody(r)+
        (L.length>1?'<p class="mut">Earlier tries: '+L.slice(1).map(function(x){return esc(new Date(x.when).toLocaleDateString())+' – '+x.pct+'%';}).join(' • ')+'</p>':'')+
        '<p class="np"><button class="btn g" data-dl="'+p.slug+'">⬇ This part’s report (HTML)</button></p></div></details>';});
    h+='<div class="bar-row np" style="margin-top:18px"><button class="btn" id="prt">🖨️ Print</button><button class="btn g" id="dlAll">⬇ Download chapter report (HTML)</button>'+(ghCfg()?'<button class="btn g" id="ghAll">☁️ Save chapter report to GitHub</button>':'')+'</div><p class="mut np" id="rnote">'+(note||'')+'</p>';
    root.innerHTML=pick+h;
    $$('[data-dl]',root).forEach(function(b){b.onclick=function(){var r=data[b.dataset.dl][0];download(partDoc(r),r.file+'.html');};});
    var snap=function(){var c=root.cloneNode(true);$$('.np',c).forEach(function(x){x.remove();});$$('details',c).forEach(function(d){d.setAttribute('open','');});return doc('Progress Report – Chapter '+ch,c.innerHTML);};
    $('#prt').onclick=function(){$$('details',root).forEach(function(d){d.open=true;});window.print();};
    $('#dlAll').onclick=function(){download(snap(),'ch'+ch+'-progress-report_'+stamp(new Date())+'.html');};
    if($('#ghAll'))$('#ghAll').onclick=function(){var b=this;b.disabled=true;var path=folder()+'/reports/ch'+ch+'-progress-report_'+stamp(new Date())+'.html';
      W.gh.put(ghCfg(),path,snap()).then(function(r){b.disabled=false;$('#rnote').textContent=r.ok?'☁️ Saved to GitHub: '+path:'Not saved: '+W.gh.msg(r);});};
    if(location.hash){var t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView();}
  }
  window.addEventListener('hashchange',function(){var t=document.getElementById(location.hash.slice(1));if(t){t.open=true;t.scrollIntoView();}});
  draw('Checking GitHub for answers sent from other devices…');
  SSP.flush(function(){});
  Promise.all(C.parts.map(function(p){return SSP.remote(p.slug).then(function(L){merge(p.slug,L);});})).then(function(){draw('Includes answers saved on this device and on GitHub.');});
}

/* ---------- start ---------- */
function start(){
  var rr=document.getElementById('report');
  if(rr)initReport(rr);else if(document.body.dataset.slug)initPart();else if($('a.pc'))initIndex();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
