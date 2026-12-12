const fs=require('fs'),vm=require('vm');const ctx={};vm.createContext(ctx);
vm.runInContext(['data1.js','data2.js','data3.js','data4.js','i18n.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n')+';this.o={CASES,SOURCES,CHAPTERS,UI}',ctx);
const {CASES,SOURCES,CHAPTERS,UI}=ctx.o; const out=process.argv[2];
const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
const pages=a=>{if(!a||!a.length)return'';const s=[...new Set(a)].sort((x,y)=>x-y);const o=[];let st=s[0],p=s[0];for(let i=1;i<=s.length;i++){if(s[i]===p+1){p=s[i];continue}o.push(st===p?''+st:st+'-'+p);st=p=s[i]}return o.join(', ')};
const pl=c=>!!(c.scenes&&c.scenes.length>=2);
const rows=[['id','tur','bolum','bolum_adi','baslik_tr','title_en','tarih_donem','yer','pdf_sayfalari','basili_sayfa_dizinden','oynatilabilir','sahne_sayisi','kaynak_durumu','hassas','ozet_tr']];
CASES.slice().sort((a,b)=>a.ch-b.ch||a.pdf[0]-b.pdf[0]).forEach(c=>rows.push([c.id,UI.tr['t_'+c.type],c.ch,CHAPTERS[c.ch-1].title.tr,c.title.tr,c.title.en,c.date.tr,c.place.tr,pages(c.pdf),c.print?c.print.tr:'',pl(c)?'evet':'hayir',c.scenes?c.scenes.length:0,UI.tr['st_'+c.status],c.sensitive?'evet':'',c.summary.tr]));
fs.writeFileSync(out+'/vaka_envanteri.csv','﻿'+rows.map(r=>r.map(q).join(',')).join('\r\n'));
const sr=[['id','tur','durum','baslik','baglanti']];Object.entries(SOURCES).forEach(([k,s])=>sr.push([k,s.kind,UI.tr['src_'+s.status],s.title,s.url]));
fs.writeFileSync(out+'/kaynaklar.csv','﻿'+sr.map(r=>r.map(q).join(',')).join('\r\n'));
const hist=CASES.filter(c=>c.type==='historical'||c.type==='natural');
const byType={};CASES.forEach(c=>byType[c.type]=(byType[c.type]||0)+1);
const srcSt={};Object.values(SOURCES).forEach(s=>srcSt[s.status]=(srcSt[s.status]||0)+1);
const playable=CASES.filter(pl);
const stats={chapters:CHAPTERS.length,cases:CASES.length,hist:hist.length,byType,playable:playable.length,scenes:playable.reduce((a,c)=>a+c.scenes.length,0),edges:playable.reduce((a,c)=>a+c.causes.edges.length,0),branchPoints:playable.reduce((a,c)=>a+c.branchPoints.length,0),branches:playable.reduce((a,c)=>a+c.branchPoints.reduce((x,b)=>x+b.branches.length,0),0),pending:hist.filter(c=>c.status==='book').length,conflict:CASES.filter(c=>c.status==='conflict').length,checked:CASES.filter(c=>c.status==='checked').length,sources:Object.keys(SOURCES).length,srcSt,
 playableList:playable.map(c=>({t:c.title.tr,ch:c.ch,n:c.scenes.length,st:UI.tr['st_'+c.status],d:c.date.tr})),
 byChapter:CHAPTERS.map(ch=>({n:ch.n,t:ch.title.tr,pdf:ch.pdf,cases:CASES.filter(c=>c.ch===ch.n).length,pl:CASES.filter(c=>c.ch===ch.n&&pl(c)).length}))};
fs.writeFileSync(out+'/stats.json',JSON.stringify(stats,null,1));
console.log(JSON.stringify({...stats,playableList:undefined,byChapter:undefined}));
