const fs=require('fs'),vm=require('vm');
const code=['data1.js','data2.js','data3.js','data4.js','i18n.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n')+';this.out={CASES,SOURCES,CHAPTERS,UI};';
const ctx={};vm.createContext(ctx);vm.runInContext(code,ctx);
const {CASES,SOURCES,CHAPTERS,UI}=ctx.out;let err=0;const e=m=>{err++;console.log('ERR',m)};
const ids=new Set();
for(const c of CASES){ if(ids.has(c.id))e('dup '+c.id); ids.add(c.id);
 if(!(c.ch>=1&&c.ch<=13))e('ch '+c.id); if(!c.pdf||!c.pdf.length)e('pdf '+c.id);
 c.pdf.forEach(p=>{const ch=CHAPTERS[c.ch-1]; if(p<5||p>243) e('pdf range '+c.id+' '+p);});
 for(const k of ['title','summary','date','place']) if(!c[k]||!c[k].tr||c[k].en===undefined) e(k+' '+c.id);
 if(!['historical','natural','thought','hypothetical','fiction'].includes(c.type)) e('type '+c.id);
 if(c.scenes&&c.scenes.length){ if(c.scenes.length<2) e('scenes<2 '+c.id);
  c.scenes.forEach((s,i)=>{ ['date','place','observed','then','now'].forEach(k=>{if(!s[k]||!s[k].tr||!s[k].en)e(`scene ${c.id}#${i} ${k}`)});
   s.refs.forEach(r=>{if(!SOURCES[r.s])e('src '+r.s+' in '+c.id)}); s.claims.forEach(cl=>{cl.s.forEach(x=>{if(!SOURCES[x])e('claim src '+x+' '+c.id)}); if(!['event','klaas','assume','conflict'].includes(cl.tag))e('tag '+c.id)});
   if(!s.refs.some(r=>r.s==='book'&&r.pdf)) e('no book pdf ref '+c.id+'#'+i);
   s.refs.filter(r=>r.pdf).forEach(r=>{ if(!c.pdf.includes(r.pdf)) e(`scene pdf ${r.pdf} not in case pdf list ${c.id}`)});
  });
  if(!c.causes) e('no causes '+c.id); else { const nids=new Set(c.causes.nodes.map(n=>n.id)); c.causes.nodes.forEach(n=>{if(n.scene!=null&&(n.scene<0||n.scene>=c.scenes.length))e('node scene '+c.id+' '+n.id)}); c.causes.edges.forEach(x=>{if(!nids.has(x.a)||!nids.has(x.b))e('edge '+c.id+' '+x.id); x.s.forEach(s=>{if(!SOURCES[s])e('edge src '+s)}); if(!x.why.tr||!x.why.en)e('why '+c.id)}); }
  if(!c.branchPoints||!c.branchPoints.length) e('no bp '+c.id); else c.branchPoints.forEach(bp=>{ if(bp.scene<0||bp.scene>=c.scenes.length)e('bp scene '+c.id); if(bp.branches.length<2)e('bp branches<2 '+c.id); bp.branches.forEach(b=>{['title','firstEffect','extra','why'].forEach(k=>{if(!b[k]||!b[k].tr||!b[k].en)e(`branch ${c.id} ${b.id} ${k}`)})})});
 }
}
const trk=Object.keys(UI.tr),enk=Object.keys(UI.en); trk.forEach(k=>{if(!(k in UI.en))e('en missing '+k)}); enk.forEach(k=>{if(!(k in UI.tr))e('tr missing '+k)});
const hist=CASES.filter(c=>c.type==='historical'||c.type==='natural');
console.log({cases:CASES.length,hist:hist.length,playable:CASES.filter(c=>c.scenes&&c.scenes.length>=2).length,scenes:CASES.reduce((a,c)=>a+(c.scenes?c.scenes.length:0),0),byType:CASES.reduce((m,c)=>(m[c.type]=(m[c.type]||0)+1,m),{}),pending:hist.filter(c=>c.status==='book').length,conflict:CASES.filter(c=>c.status==='conflict').length,errors:err});
