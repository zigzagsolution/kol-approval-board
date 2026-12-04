/* แท็บ "ผลโพสต์ KOL" — ลิงก์โพสต์ + ยอดวิว/ไลก์/คอมเมนต์/แชร์ ของ KOL ทั้ง 53 คน
   ข้อมูลมาจาก kolposts.json (Claude ดึงยอดสาธารณะผ่าน Apify แล้ว commit ไว้) — ไม่แตะหลังบ้าน/ชีต */
(function(){
  const K=window.KOL||{}; const $=s=>document.querySelector(s);
  /* หน้าแยก (kol-results.html) ไม่มี app.js → โหลดรูปโปรไฟล์เอง */
  if(!K.avSrc){ let AV={}; const nn=s=>String(s||"").normalize("NFC").toLowerCase().replace(/[^a-z0-9ก-๙]/g,""); K.avSrc=d=>{ const f=AV[nn(d.name)]; return f?"avatars/"+f:""; }; fetch("avatars/map.json").then(r=>r.json()).then(m=>{ AV=m||{}; if(DB) render(); }).catch(()=>{}); }
  const esc=K.esc||(s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])));
  const PF={tt:{n:"TikTok",c:"#111"},fb:{n:"Facebook",c:"#1877f2"},ig:{n:"Instagram",c:"#d62976"},yt:{n:"YouTube",c:"#e62117"},x:{n:"X",c:"#444"},other:{n:"อื่น ๆ",c:"#888"}};
  const TIER={"ระดับประเทศ":"ระดับประเทศ","Micro":"Micro","Nano":"Nano"};
  const MON=["","ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
  const fmt=n=>n==null?"—":Number(n).toLocaleString("th-TH");
  const short=n=>{ if(n==null) return "—"; n=Number(n); if(n>=1e6) return (n/1e6).toFixed(n>=1e7?0:1).replace(/\.0$/,"")+"M"; if(n>=1e4) return (n/1e3).toFixed(0)+"K"; if(n>=1e3) return (n/1e3).toFixed(1).replace(/\.0$/,"")+"K"; return String(n); };
  const dTh=d=>{ if(!d) return ""; const [y,m,dd]=d.split("-"); return (+dd)+" "+MON[+m]; };
  const folN=s=>{ s=String(s||"").replace(/,/g,"").trim(); const m=s.match(/([\d.]+)\s*([KkMm]?)/); if(!m) return 0; return +m[1]*(/k/i.test(m[2])?1e3:/m/i.test(m[2])?1e6:1); };
  const eng=p=>(p.likes||0)+(p.comments||0)+(p.shares||0);
  let DB=null, F={pf:"all",tier:"all",q:"",sort:"views"};

  function sumK(k){ const s={views:0,likes:0,comments:0,shares:0,n:k.posts.length,eng:0}; k.posts.forEach(p=>{ ["views","likes","comments","shares"].forEach(f=>s[f]+=p[f]||0); s.eng+=eng(p); }); s.f=folN(k.fol); s.er=s.f?s.eng/s.f*100:0; s.last=k.posts.reduce((a,p)=>p.date>a?p.date:a,""); return s; }

  function load(){ if(DB) return Promise.resolve(DB); return fetch("kolposts.json?v="+Date.now()).then(r=>r.json()).then(j=>{ DB=j; DB.kols.forEach(k=>k.s=sumK(k)); return DB; }); }

  function avatar(k){ const src=K.avSrc?K.avSrc({name:k.name}):""; const ini=esc(String(k.name).replace(/^[^a-zA-Zก-๙0-9]+/,"").slice(0,1).toUpperCase()); return src?`<img class="kr-av" src="${src}" alt="" loading="lazy">`:`<span class="kr-av kr-ini">${ini}</span>`; }

  function stat(ic,v,lab){ return `<span class="kr-st${v==null?" na":""}" title="${lab}${v==null?" — แพลตฟอร์มไม่เปิดยอดนี้ให้ดึงได้":": "+fmt(v)}"><i>${ic}</i>${v==null?"—":short(v)}</span>`; }

  function postRow(p){ const pf=PF[p.pf]||PF.other;
    const stale=p.asof&&p.asof!=="4 ธ.ค."?`<span class="kr-asof">ยอด ณ ${esc(p.asof)}</span>`:"";
    return `<a class="kr-post" href="${esc(p.url)}" target="_blank" rel="noopener">
      <span class="kr-pf" style="--pc:${pf.c}">${pf.n}</span>
      <span class="kr-pd">${dTh(p.date)}</span>
      <span class="kr-tx">${esc(p.text||"(ไม่มีข้อความ)")}</span>
      <span class="kr-sts">${stat("👁",p.views,"ยอดวิว")}${stat("❤",p.likes,"ไลก์/รีแอคชัน")}${stat("💬",p.comments,"คอมเมนต์")}${stat("↗",p.shares,"แชร์")}${stale}</span>
      ${p.note?`<span class="kr-note">${esc(p.note)}</span>`:""}
      <span class="kr-open">เปิดโพสต์ ↗</span></a>`; }

  function card(k){ const s=k.s;
    const head=`<div class="kr-h">${avatar(k)}<div class="kr-nm"><b>${esc(k.name)}</b><span><em class="kr-tier t-${esc(k.tier)}">${esc(TIER[k.tier]||k.tier)}</em> ผู้ติดตาม ${esc(k.fol)}</span></div>
      ${k.posts.length?`<div class="kr-tot"><b>${short(s.views)}</b><span>วิวรวม · ${k.posts.length} โพสต์</span></div>`:""}</div>`;
    if(!k.posts.length) return `<article class="kr-card kr-miss">${head}<div class="kr-missbox">ยังไม่พบลิงก์โพสต์ในช่องทางสาธารณะ · เจ้าของสื่อแจ้งว่าโพสต์แล้ว → ขอลิงก์จาก KOL เพื่อเติมยอด${k.profile&&/^https?:/.test(k.profile)?` · <a href="${esc(k.profile)}" target="_blank" rel="noopener">เปิดโปรไฟล์ ↗</a>`:""}</div></article>`;
    const kpi=`<div class="kr-kpi"><span>❤ <b>${fmt(s.likes)}</b></span><span>💬 <b>${fmt(s.comments)}</b></span><span>↗ <b>${fmt(s.shares)}</b></span><span title="(ไลก์+คอมเมนต์+แชร์) ÷ ผู้ติดตาม">Engagement <b>${s.er?s.er.toFixed(s.er<1?2:1)+"%":"—"}</b></span></div>`;
    let ps=k.posts.slice(); if(F.pf!=="all") ps=ps.filter(p=>p.pf===F.pf); ps.sort((a,b)=>(b.views||0)-(a.views||0)||(b.date||"").localeCompare(a.date||""));
    return `<article class="kr-card">${head}${kpi}<div class="kr-posts">${ps.map(postRow).join("")}</div></article>`; }

  function render(){ const el=$("#kr"); if(!el) return; if(!DB){ el.innerHTML=`<div class="box">กำลังโหลดข้อมูลโพสต์…</div>`; return; }
    const ks=DB.kols, all=ks.flatMap(k=>k.posts), found=ks.filter(k=>k.posts.length).length;
    const T={views:0,likes:0,comments:0,shares:0}; all.forEach(p=>Object.keys(T).forEach(f=>T[f]+=p[f]||0));
    const pfc={}; all.forEach(p=>pfc[p.pf]=(pfc[p.pf]||0)+1);
    const top=all.map(p=>Object.assign({k:ks.find(k=>k.posts.includes(p))},p)).filter(p=>p.views).sort((a,b)=>b.views-a.views).slice(0,5);
    let list=ks.slice();
    if(F.tier!=="all") list=list.filter(k=>k.tier===F.tier);
    if(F.pf!=="all") list=list.filter(k=>k.posts.some(p=>p.pf===F.pf));
    if(F.q){ const q=F.q.toLowerCase(); list=list.filter(k=>k.name.toLowerCase().includes(q)||k.posts.some(p=>(p.text||"").toLowerCase().includes(q))); }
    const by={views:k=>k.s.views,eng:k=>k.s.er,fol:k=>k.s.f,date:k=>k.s.last}[F.sort];
    list.sort((a,b)=>{ if(!!b.posts.length!==!!a.posts.length) return b.posts.length?1:-1; const x=by(a),y=by(b); return typeof x==="string"?y.localeCompare(x):y-x; });
    const chip=(g,v,l,n)=>`<button type="button" class="chip${F[g]===v?" active":""}" data-g="${g}" data-v="${v}">${l}${n!=null?` <b>${n}</b>`:""}</button>`;
    el.innerHTML=`
    <section class="box kr-top">
      <div class="kr-tt"><h2>ผลโพสต์ KOL · อวดเมืองโคราช <span class="h-sub">ยอด ณ ${esc(DB.meta.asofTh)}</span></h2>
        <button class="btn" type="button" id="kr-xls">⬇ Excel ผลโพสต์</button></div>
      <div class="kr-kpis">
        <div class="kr-big good"><span>KOL โพสต์แล้ว</span><b>${DB.meta.reported}<small>/53 คน</small></b><em>เจ้าของสื่อยืนยัน</em></div>
        <div class="kr-big"><span>เจอลิงก์โพสต์</span><b>${found}<small> คน</small></b><em>${all.length} โพสต์ · ขาดลิงก์ ${53-found} คน</em></div>
        <div class="kr-big hot"><span>ยอดวิวรวม</span><b>${short(T.views)}</b><em>${fmt(T.views)} ครั้ง</em></div>
        <div class="kr-big"><span>ไลก์ / รีแอคชัน</span><b>${short(T.likes)}</b><em>${fmt(T.likes)}</em></div>
        <div class="kr-big"><span>คอมเมนต์</span><b>${short(T.comments)}</b><em>${fmt(T.comments)}</em></div>
        <div class="kr-big"><span>แชร์</span><b>${short(T.shares)}</b><em>${fmt(T.shares)}</em></div>
      </div>
      <div class="kr-pfbar">${Object.keys(PF).filter(k=>pfc[k]).map(k=>`<i style="flex:${pfc[k]};--pc:${PF[k].c}" title="${PF[k].n} ${pfc[k]} โพสต์"></i>`).join("")}</div>
      <div class="kr-pfl">${Object.keys(PF).filter(k=>pfc[k]).map(k=>`<span><i style="--pc:${PF[k].c}"></i>${PF[k].n} <b>${pfc[k]}</b></span>`).join("")}<span class="kr-sumnote">ยอดรวมนับเฉพาะโพสต์ที่ดึงยอดได้</span></div>
    </section>
    <section class="box"><h2>5 โพสต์ยอดวิวสูงสุด</h2><div class="kr-tops">${top.map((p,i)=>`<a class="kr-tc" href="${esc(p.url)}" target="_blank" rel="noopener"><span class="kr-rank">${i+1}</span>${avatar(p.k)}<div><b>${esc(p.k.name)}</b><span><em class="kr-pf" style="--pc:${PF[p.pf].c}">${PF[p.pf].n}</em> ${dTh(p.date)}</span></div><strong>${short(p.views)}<small>วิว</small></strong></a>`).join("")}</div></section>
    <section class="box kr-ctl">
      <input type="search" id="kr-q" placeholder="ค้นหาชื่อ KOL หรือข้อความในโพสต์" value="${esc(F.q)}">
      <div class="chips">${chip("pf","all","ทุกช่องทาง")}${Object.keys(PF).filter(k=>pfc[k]).map(k=>chip("pf",k,PF[k].n,pfc[k])).join("")}</div>
      <div class="chips">${chip("tier","all","ทุกระดับ")}${["ระดับประเทศ","Micro","Nano"].map(t=>chip("tier",t,t,ks.filter(k=>k.tier===t).length)).join("")}</div>
      <label class="kr-sort">เรียงตาม <select id="kr-sort"><option value="views">ยอดวิวรวม</option><option value="eng">Engagement %</option><option value="fol">ผู้ติดตาม</option><option value="date">โพสต์ล่าสุด</option></select></label>
    </section>
    <p class="kr-count">แสดง ${list.length} คน</p>
    <section class="kr-grid">${list.map(card).join("")}</section>
    <p class="kr-src">ที่มา: ${esc(DB.meta.source)}</p>`;
    $("#kr-sort").value=F.sort;
    el.querySelectorAll(".chip[data-g]").forEach(b=>b.onclick=()=>{ F[b.dataset.g]=b.dataset.v; render(); });
    $("#kr-sort").onchange=e=>{ F.sort=e.target.value; render(); };
    const q=$("#kr-q"); let t; q.oninput=()=>{ clearTimeout(t); t=setTimeout(()=>{ F.q=q.value.trim(); render(); const n=$("#kr-q"); n.focus(); n.setSelectionRange(n.value.length,n.value.length); },250); };
    $("#kr-xls").onclick=xls;
  }

  function xls(){ const rows=[]; DB.kols.forEach(k=>{ if(!k.posts.length) rows.push({"KOL":k.name,"ระดับ":k.tier,"ผู้ติดตาม":k.fol,"ช่องทาง":"","วันที่โพสต์":"","ลิงก์":"","ข้อความ":"ยังไม่พบลิงก์ (เจ้าของสื่อแจ้งว่าโพสต์แล้ว)","ยอดวิว":"","ไลก์":"","คอมเมนต์":"","แชร์":"","ยอด ณ วันที่":"","หมายเหตุ":""});
      k.posts.forEach(p=>rows.push({"KOL":k.name,"ระดับ":k.tier,"ผู้ติดตาม":k.fol,"ช่องทาง":(PF[p.pf]||PF.other).n,"วันที่โพสต์":p.date||"","ลิงก์":p.url,"ข้อความ":p.text||"","ยอดวิว":p.views==null?"ดึงไม่ได้":p.views,"ไลก์":p.likes==null?"ดึงไม่ได้":p.likes,"คอมเมนต์":p.comments==null?"ดึงไม่ได้":p.comments,"แชร์":p.shares==null?"ดึงไม่ได้":p.shares,"ยอด ณ วันที่":p.asof||"","หมายเหตุ":p.note||""})); });
    const fn="ผลโพสต์-KOL-อวดเมืองโคราช-"+DB.meta.asof.slice(0,10);
    (K.xlsxLib?K.xlsxLib():Promise.reject()).then(X=>{ const wb=X.utils.book_new(), ws=X.utils.json_to_sheet(rows); ws["!autofilter"]={ref:ws["!ref"]}; ws["!cols"]=[18,12,10,10,12,40,50,10,10,10,10,12,30].map(w=>({wch:w})); X.utils.book_append_sheet(wb,ws,"ผลโพสต์ KOL"); X.writeFile(wb,fn+".xlsx"); })
      .catch(()=>{ const h=Object.keys(rows[0]); const csv="﻿"+[h].concat(rows.map(r=>h.map(c=>r[c]))).map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n"); const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"})); a.download=fn+".csv"; a.click(); });
    try{ K.logEv&&K.logEv("export","kolresults"); }catch(e){} }

  window.renderKR=function(){ render(); load().then(()=>{ render(); const b=$("#t-kr"); if(b) b.textContent=DB.meta.reported+"/53"; }).catch(()=>{ const el=$("#kr"); if(el) el.innerHTML=`<div class="box">โหลดข้อมูลโพสต์ไม่สำเร็จ ลองกดรีเฟรช</div>`; }); };
  load().then(()=>{ const b=$("#t-kr"); if(b) b.textContent=DB.meta.reported+"/53"; if((K.tab&&K.tab()==="kr")||document.body.dataset.standalone) render(); }).catch(()=>{});
})();
