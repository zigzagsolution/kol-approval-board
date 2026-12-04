/* หน้า "ผลโพสต์ KOL" — ลิงก์โพสต์ + ยอดวิว/ไลก์/คอมเมนต์/แชร์ ของ KOL ทั้ง 53 คน
   ยอดมาจาก kolposts.json (Claude ดึงยอดสาธารณะผ่าน Apify แล้ว commit ไว้)
   ลิงก์ที่พนักงานเติมเอง → หลังบ้าน addKolLink / listKolLinks (แท็บ KolLinks) → แสดง "รอดึงยอด" จนกว่าจะดึงยอดเข้า kolposts.json */
(function(){
  const K=window.KOL||{}; const $=s=>document.querySelector(s);
  /* หน้าแยก (kol-results.html) ไม่มี app.js → โหลดรูปโปรไฟล์เอง */
  if(!K.avSrc){ let AV={}; const nn=s=>String(s||"").normalize("NFC").toLowerCase().replace(/[^a-z0-9ก-๙]/g,""); K.avSrc=d=>{ const f=AV[nn(d.name)]; return f?"avatars/"+f:""; }; fetch("avatars/map.json").then(r=>r.json()).then(m=>{ AV=m||{}; if(DB) render(); }).catch(()=>{}); }
  const APP_URL=(window.KOL_CONFIG&&window.KOL_CONFIG.APP_URL)||"";
  const VID=(()=>{ try{ return localStorage.getItem("kol_vid")||""; }catch(e){ return ""; } })();
  const api=K.api||((name,args)=>{ if(!APP_URL) return Promise.reject(new Error("ยังไม่ได้ตั้งค่า APP_URL"));
    args=(args||[{}]).map((a,i)=>i===0&&a&&typeof a==="object"?Object.assign({_vid:VID},a):a);
    return fetch(APP_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({name,args}),redirect:"follow"}).then(r=>r.json()).then(j=>{ if(j&&j.error) throw new Error(j.error); return j&&("result" in j)?j.result:j; }); });
  const esc=K.esc||(s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])));
  const PF={tt:{n:"TikTok",s:"TT",c:"#111"},fb:{n:"Facebook",s:"FB",c:"#1877f2"},ig:{n:"Instagram",s:"IG",c:"#d62976"},yt:{n:"YouTube",s:"YT",c:"#e62117"},x:{n:"X",s:"X",c:"#444"},other:{n:"อื่น ๆ",s:"•",c:"#888"}};
  const MON=["","ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
  const fmt=n=>n==null?"—":Number(n).toLocaleString("th-TH");
  const short=n=>{ if(n==null) return "—"; n=Number(n); if(n>=1e6) return (n/1e6).toFixed(n>=1e7?0:1).replace(/\.0$/,"")+"M"; if(n>=1e4) return (n/1e3).toFixed(0)+"K"; if(n>=1e3) return (n/1e3).toFixed(1).replace(/\.0$/,"")+"K"; return String(n); };
  const dTh=d=>{ if(!d) return ""; const [y,m,dd]=d.split("-"); return (+dd)+" "+MON[+m]; };
  const folN=s=>{ s=String(s||"").replace(/,/g,"").trim(); const m=s.match(/([\d.]+)\s*([KkMm]?)/); if(!m) return 0; return +m[1]*(/k/i.test(m[2])?1e3:/m/i.test(m[2])?1e6:1); };
  const eng=p=>(p.likes||0)+(p.comments||0)+(p.shares||0);
  const pfOf=u=>/tiktok\.com/i.test(u)?"tt":/(facebook\.com|fb\.watch)/i.test(u)?"fb":/instagram\.com/i.test(u)?"ig":/(youtube\.com|youtu\.be)/i.test(u)?"yt":/(x\.com|twitter\.com)/i.test(u)?"x":"other";
  const normU=u=>String(u||"").trim().replace(/[?#].*$/,"").replace(/\/+$/,"").toLowerCase();
  let MSG={c:"",t:""}, DB=null, LINKS=[], F={pf:"all",tier:"all",q:"",sort:"views"}, OPEN={}, ALL_OPEN=false;
  let WHO=""; try{ WHO=localStorage.getItem("kr_who")||localStorage.getItem("kol_reviewer")||""; }catch(e){}

  /* ลิงก์ที่พนักงานเติม ที่ยังไม่มีใน kolposts.json → แสดงเป็นโพสต์ "รอดึงยอด" */
  function pendingOf(k){ const have=new Set(k.posts.map(p=>normU(p.url)));
    return LINKS.filter(l=>(l.no&&l.no===k.no)||(!l.no&&l.name===k.name)).filter(l=>!have.has(normU(l.url))).filter((l,i,a)=>a.findIndex(x=>normU(x.url)===normU(l.url))===i)
      .map(l=>({pf:pfOf(l.url),url:l.url,date:"",text:"เพิ่มโดย "+l.by,views:null,likes:null,comments:null,shares:null,pending:true,at:l.at})); }
  function sumK(k){ const s={views:0,likes:0,comments:0,shares:0,eng:0}; k.posts.forEach(p=>{ ["views","likes","comments","shares"].forEach(f=>s[f]+=p[f]||0); s.eng+=eng(p); }); s.f=folN(k.fol); s.er=s.f?s.eng/s.f*100:0; s.last=k.posts.reduce((a,p)=>p.date>a?p.date:a,""); return s; }
  function prep(){ DB.kols.forEach(k=>{ k.pend=pendingOf(k); k.s=sumK(k); k.has=k.posts.length+k.pend.length; }); }
  function load(){ if(DB) return Promise.resolve(DB); return fetch("kolposts.json?v="+Date.now()).then(r=>r.json()).then(j=>{ DB=j; prep(); return DB; }); }
  function loadLinks(){ return api("listKolLinks",[{}]).then(l=>{ LINKS=Array.isArray(l)?l:[]; if(DB){ prep(); render(); } }).catch(()=>{}); }

  function avatar(k,cls){ const src=K.avSrc?K.avSrc({name:k.name}):""; const ini=esc(String(k.name).replace(/^[^a-zA-Zก-๙0-9]+/,"").slice(0,1).toUpperCase()); return src?`<img class="kr-av ${cls||""}" src="${src}" alt="" loading="lazy">`:`<span class="kr-av kr-ini ${cls||""}">${ini}</span>`; }
  const tier=t=>`<em class="kr-tier t-${esc(t)}">${esc(t)}</em>`;
  const pfTag=(k,n)=>`<span class="kr-pf" style="--pc:${PF[k].c}" title="${PF[k].n}">${PF[k].s}${n>1?`<small>×${n}</small>`:""}</span>`;
  const er=s=>s.er?s.er.toFixed(s.er<1?2:1)+"%":"—";

  /* ---------- การ์ดโพสต์ (ในแถวที่กางออก) — ความสูงเท่ากันทุกใบ ---------- */
  function tile(p){ const pf=PF[p.pf]||PF.other;
    const st=(ic,v,lab)=>`<span class="${v==null?"na":""}" title="${lab}${v==null?(p.pending?" — รอดึงยอด":" — แพลตฟอร์มไม่เปิดยอดนี้ให้ดึงได้"):": "+fmt(v)}"><i>${ic}</i>${v==null?"—":short(v)}</span>`;
    const tag=p.pending?`<span class="kr-badge pend">รอดึงยอด</span>`:p.asof&&p.asof!=="4 ธ.ค."?`<span class="kr-badge old">ยอด ณ ${esc(p.asof)}</span>`:"";
    return `<a class="kr-tile${p.pending?" is-pend":""}" href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(p.note||"เปิดโพสต์")}">
      <span class="kr-tl1"><span class="kr-pf" style="--pc:${pf.c}">${pf.n}</span><span class="kr-pd">${dTh(p.date)}</span>${tag}<span class="kr-go">↗</span></span>
      <span class="kr-tx">${esc(p.text||"(ไม่มีข้อความ)")}</span>
      <span class="kr-sts">${st("👁",p.views,"ยอดวิว")}${st("❤",p.likes,"ไลก์/รีแอคชัน")}${st("💬",p.comments,"คอมเมนต์")}${st("↗",p.shares,"แชร์")}</span>
      ${p.note?`<span class="kr-note">${esc(p.note)}</span>`:""}</a>`; }

  /* ---------- แถว KOL (ตารางอันดับ) ---------- */
  function row(k,i,maxV){ const s=k.s, open=ALL_OPEN||OPEN[k.no];
    const pfc={}; k.posts.concat(k.pend).forEach(p=>pfc[p.pf]=(pfc[p.pf]||0)+1);
    const miss=!k.has, pend=!k.posts.length&&k.pend.length;
    let ps=k.posts.slice(); if(F.pf!=="all") ps=ps.filter(p=>p.pf===F.pf); ps.sort((a,b)=>(b.views||0)-(a.views||0)||(b.date||"").localeCompare(a.date||""));
    ps=ps.concat(k.pend);
    const nums=miss||pend?`<span class="kr-c-miss">${miss?`ยังไม่มีลิงก์ · <a href="#kr-fill" data-fill="${k.no}">เติมลิงก์</a>`:`<span class="kr-badge pend">รอดึงยอด</span> ลิงก์เข้ามาแล้ว ${k.pend.length} โพสต์`}</span>`:
      `<span class="kr-c kr-c-v"><b>${short(s.views)}</b><i style="width:${maxV?Math.max(2,s.views/maxV*100):0}%"></i></span>
       <span class="kr-c" data-l="ไลก์">${short(s.likes)}</span><span class="kr-c" data-l="คอมเมนต์">${short(s.comments)}</span><span class="kr-c" data-l="แชร์">${short(s.shares)}</span><span class="kr-c kr-c-er" data-l="Eng.">${er(s)}</span>`;
    return `<div class="kr-row${miss?" is-miss":""}${open?" is-open":""}" data-no="${k.no}">
      <button type="button" class="kr-rh" data-tg="${k.no}" ${k.has?"":"disabled"} data-sub="${miss||pend?"":`❤ ${short(s.likes)} · 💬 ${short(s.comments)} · ↗ ${short(s.shares)} · Eng. ${er(s)}`}" aria-expanded="${open?"true":"false"}">
        <span class="kr-c-rk">${miss||pend?"–":i+1}</span>
        <span class="kr-c-k">${avatar(k)}<span class="kr-nm"><b>${esc(k.name)}</b><span>${tier(k.tier)}${esc(k.fol)} ผู้ติดตาม</span></span></span>
        <span class="kr-c-pf">${Object.keys(PF).filter(p=>pfc[p]).map(p=>pfTag(p,pfc[p])).join("")}</span>
        ${nums}
        <span class="kr-chev">${k.has?"▾":""}</span>
      </button>
      ${open&&k.has?`<div class="kr-rb">${ps.length?ps.map(tile).join(""):`<p class="kr-none">ไม่มีโพสต์ในช่องทางที่เลือก</p>`}</div>`:""}
    </div>`; }

  /* ---------- กล่องเติมลิงก์ ---------- */
  function fillBox(ks){ const miss=ks.filter(k=>!k.has), pendAll=LINKS.slice().sort((a,b)=>b.at-a.at);
    const opts=ks.slice().sort((a,b)=>a.no-b.no).map(k=>`<option value="${k.no}">${k.no}. ${esc(k.name)}${k.has?"":" (ยังไม่มีลิงก์)"}</option>`).join("");
    return `<section class="box kr-fill" id="kr-fill">
      <div class="kr-fh"><div><h2>🔗 เติมลิงก์โพสต์ที่ยังขาด</h2><p>วางลิงก์โพสต์ของ KOL ที่ยังไม่มีในหน้านี้ แล้วกดบันทึก · ทีม MIDI จะดึงยอดวิว/ไลก์ให้ภายหลัง ระหว่างนี้จะขึ้นว่า "รอดึงยอด"</p></div>
        <label class="kr-who">ชื่อผู้กรอก <input id="kr-who" value="${esc(WHO)}" placeholder="เช่น น้องไนซ์" maxlength="60"></label></div>
      ${miss.length?`<div class="kr-missl">${miss.map(k=>`<div class="kr-mi" data-no="${k.no}">
          <div class="kr-mi-k">${avatar(k)}<span class="kr-nm"><b>${esc(k.name)}</b><span>${tier(k.tier)}${esc(k.fol)}${k.profile&&/^https?:/.test(k.profile)?` · <a href="${esc(k.profile)}" target="_blank" rel="noopener">โปรไฟล์ ↗</a>`:""}</span></span></div>
          <div class="kr-mi-f"><input type="url" inputmode="url" placeholder="วางลิงก์โพสต์ เช่น https://www.tiktok.com/@…/video/…" data-url="${k.no}"><button type="button" class="kr-save" data-save="${k.no}">บันทึก</button></div>
        </div>`).join("")}</div>`:`<p class="kr-allok">✓ KOL ทุกคนมีลิงก์โพสต์แล้ว</p>`}
      <details class="kr-more"><summary>เพิ่มลิงก์โพสต์อื่นของ KOL ที่มีลิงก์แล้ว</summary>
        <div class="kr-mi-f kr-mi-any"><select id="kr-anyk">${opts}</select><input type="url" inputmode="url" placeholder="วางลิงก์โพสต์" id="kr-anyu"><button type="button" class="kr-save" data-save="any">บันทึก</button></div></details>
      ${pendAll.length?`<div class="kr-pl"><b>ลิงก์ที่เติมเข้ามา ${pendAll.length} ลิงก์</b>${pendAll.slice(0,30).map(l=>{ const inDB=DB.kols.some(k=>k.posts.some(p=>normU(p.url)===normU(l.url))); return `<a href="${esc(l.url)}" target="_blank" rel="noopener"><span class="kr-pf" style="--pc:${PF[pfOf(l.url)].c}">${PF[pfOf(l.url)].s}</span><span>${esc(l.name)}</span><span class="kr-pl-by">โดย ${esc(l.by)}${l.at?" · "+new Date(l.at).toLocaleString("th-TH",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):""}</span><span class="kr-badge ${inDB?"ok":"pend"}">${inDB?"ดึงยอดแล้ว":"รอดึงยอด"}</span></a>`; }).join("")}</div>`:""}
      <p class="kr-msg ${MSG.c}" id="kr-msg" role="status">${esc(MSG.t)}</p>
    </section>`; }

  function save(no,url,btn){ const who=($("#kr-who").value||"").trim(); const msg=$("#kr-msg"); MSG={c:"",t:""}; url=(url||"").trim();
    const k=DB.kols.find(x=>String(x.no)===String(no));
    if(!who){ msg.className="kr-msg err"; msg.textContent="ใส่ชื่อผู้กรอกก่อนนะคะ"; $("#kr-who").focus(); return; }
    if(!/^https:\/\//i.test(url)){ msg.className="kr-msg err"; msg.textContent="วางลิงก์โพสต์ที่ขึ้นต้นด้วย https:// ก่อนนะคะ"; return; }
    try{ localStorage.setItem("kr_who",who); }catch(e){} WHO=who;
    btn.disabled=true; btn.textContent="กำลังบันทึก…";
    api("addKolLink",[{no:k.no,name:k.name,url,by:who}]).then(r=>{ LINKS.push({at:Date.now(),no:k.no,name:k.name,url,by:who,status:"รอดึงยอด"}); prep(); render();
        MSG={c:"ok",t:(r&&r.dup?"ลิงก์นี้มีอยู่แล้ว · ":"บันทึกลิงก์ของ "+k.name+" แล้ว · ")+"ทีม MIDI จะดึงยอดให้ค่ะ"}; render(); loadLinks(); })
      .catch(e=>{ btn.disabled=false; btn.textContent="บันทึก"; msg.className="kr-msg err"; msg.textContent="บันทึกไม่สำเร็จ: "+(e&&e.message||e); }); }

  function render(){ const el=$("#kr"); if(!el) return; if(!DB){ el.innerHTML=`<div class="box">กำลังโหลดข้อมูลโพสต์…</div>`; return; }
    const keep=document.activeElement&&document.activeElement.id; const typed={}; el.querySelectorAll("input[data-url]").forEach(i=>{ if(i.value) typed[i.dataset.url]=i.value; });
    const ks=DB.kols, all=ks.flatMap(k=>k.posts), found=ks.filter(k=>k.has).length, pendN=ks.reduce((a,k)=>a+k.pend.length,0);
    const T={views:0,likes:0,comments:0,shares:0}; all.forEach(p=>Object.keys(T).forEach(f=>T[f]+=p[f]||0));
    const pfc={}; all.forEach(p=>pfc[p.pf]=(pfc[p.pf]||0)+1);
    const top=all.map(p=>Object.assign({k:ks.find(k=>k.posts.includes(p))},p)).filter(p=>p.views).sort((a,b)=>b.views-a.views).slice(0,5);
    let list=ks.slice();
    if(F.tier!=="all") list=list.filter(k=>k.tier===F.tier);
    if(F.pf!=="all") list=list.filter(k=>k.posts.concat(k.pend).some(p=>p.pf===F.pf));
    if(F.q){ const q=F.q.toLowerCase(); list=list.filter(k=>k.name.toLowerCase().includes(q)||k.posts.some(p=>(p.text||"").toLowerCase().includes(q))); }
    const by={views:k=>k.s.views,eng:k=>k.s.er,fol:k=>k.s.f,date:k=>k.s.last}[F.sort];
    const rank=k=>k.posts.length?2:k.pend.length?1:0;
    list.sort((a,b)=>{ if(rank(a)!==rank(b)) return rank(b)-rank(a); const x=by(a),y=by(b); return typeof x==="string"?y.localeCompare(x):y-x; });
    const maxV=Math.max(1,...list.map(k=>k.s.views));
    const chip=(g,v,l,n)=>`<button type="button" class="chip${F[g]===v?" active":""}" data-g="${g}" data-v="${v}">${l}${n!=null?` <b>${n}</b>`:""}</button>`;
    el.innerHTML=`
    <section class="box kr-top">
      <div class="kr-tt"><div><h2>ผลโพสต์ KOL · อวดเมืองโคราช</h2><span class="h-sub">ยอด ณ ${esc(DB.meta.asofTh)} · ยอดรวมนับเฉพาะโพสต์ที่ดึงยอดได้</span></div>
        <button class="btn" type="button" id="kr-xls">⬇ Excel ผลโพสต์</button></div>
      <div class="kr-kpis">
        <div class="kr-big good"><span>KOL โพสต์แล้ว</span><b>${DB.meta.reported}<small>/53 คน</small></b><em>เจ้าของสื่อยืนยัน</em></div>
        <div class="kr-big${53-found?" warn":""}"><span>มีลิงก์โพสต์</span><b>${found}<small>/53 คน</small></b><em>${all.length+pendN} โพสต์${53-found?` · <a href="#kr-fill">ขาด ${53-found} คน → เติมลิงก์</a>`:""}</em></div>
        <div class="kr-big hot"><span>ยอดวิวรวม</span><b>${short(T.views)}</b><em>${fmt(T.views)} ครั้ง</em></div>
        <div class="kr-big"><span>ไลก์ / รีแอคชัน</span><b>${short(T.likes)}</b><em>${fmt(T.likes)}</em></div>
        <div class="kr-big"><span>คอมเมนต์</span><b>${short(T.comments)}</b><em>${fmt(T.comments)}</em></div>
        <div class="kr-big"><span>แชร์</span><b>${short(T.shares)}</b><em>${fmt(T.shares)}</em></div>
      </div>
      <div class="kr-split">
        <div class="kr-pfw"><div class="kr-sh">ช่องทางที่โพสต์</div><div class="kr-pfbar">${Object.keys(PF).filter(k=>pfc[k]).map(k=>`<i style="flex:${pfc[k]};--pc:${PF[k].c}" title="${PF[k].n} ${pfc[k]} โพสต์"></i>`).join("")}</div>
          <div class="kr-pfl">${Object.keys(PF).filter(k=>pfc[k]).map(k=>`<span><i style="--pc:${PF[k].c}"></i>${PF[k].n} <b>${pfc[k]}</b></span>`).join("")}</div></div>
        <div class="kr-topw"><div class="kr-sh">5 โพสต์ยอดวิวสูงสุด</div><ol class="kr-tops">${top.map(p=>`<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${avatar(p.k,"sm")}<b>${esc(p.k.name)}</b><span class="kr-pf" style="--pc:${PF[p.pf].c}">${PF[p.pf].s}</span><i style="--w:${p.views/top[0].views*100}%"></i><strong>${short(p.views)}</strong></a></li>`).join("")}</ol></div>
      </div>
    </section>
    ${fillBox(ks)}
    <section class="box kr-list">
      <div class="kr-ctl">
        <input type="search" id="kr-q" placeholder="ค้นหาชื่อ KOL หรือข้อความในโพสต์" value="${esc(F.q)}">
        <label class="kr-sort">เรียงตาม <select id="kr-sort"><option value="views">ยอดวิวรวม</option><option value="eng">Engagement %</option><option value="fol">ผู้ติดตาม</option><option value="date">โพสต์ล่าสุด</option></select></label>
        <button type="button" class="btn" id="kr-all">${ALL_OPEN?"ยุบทั้งหมด":"กางดูโพสต์ทั้งหมด"}</button>
      </div>
      <div class="kr-ctl"><div class="chips">${chip("pf","all","ทุกช่องทาง")}${Object.keys(PF).filter(k=>pfc[k]).map(k=>chip("pf",k,PF[k].n,pfc[k])).join("")}</div>
        <div class="chips">${chip("tier","all","ทุกระดับ")}${["ระดับประเทศ","Micro","Nano"].map(t=>chip("tier",t,t,ks.filter(k=>k.tier===t).length)).join("")}</div></div>
      <div class="kr-tbl">
        <div class="kr-thead"><span>#</span><span>KOL</span><span>ช่องทาง</span><span class="r">วิวรวม</span><span class="r">ไลก์</span><span class="r">คอมเมนต์</span><span class="r">แชร์</span><span class="r" title="(ไลก์+คอมเมนต์+แชร์) ÷ ผู้ติดตาม">Eng.</span><span></span></div>
        ${list.map((k,i)=>row(k,i,maxV)).join("")||`<p class="kr-none">ไม่พบ KOL ตามที่ค้นหา</p>`}
      </div>
      <p class="kr-count">แสดง ${list.length} คน · กดที่แถวเพื่อดูโพสต์และเปิดลิงก์</p>
    </section>
    <p class="kr-src">ที่มา: ${esc(DB.meta.source)}</p>`;
    $("#kr-sort").value=F.sort;
    el.querySelectorAll(".chip[data-g]").forEach(b=>b.onclick=()=>{ F[b.dataset.g]=b.dataset.v; render(); });
    $("#kr-sort").onchange=e=>{ F.sort=e.target.value; render(); };
    $("#kr-all").onclick=()=>{ ALL_OPEN=!ALL_OPEN; if(!ALL_OPEN) OPEN={}; render(); };
    el.querySelectorAll("[data-tg]").forEach(b=>b.onclick=()=>{ const n=b.dataset.tg; if(ALL_OPEN){ ALL_OPEN=false; DB.kols.forEach(k=>OPEN[k.no]=k.has?1:0); } OPEN[n]=OPEN[n]?0:1; render(); });
    el.querySelectorAll("[data-fill]").forEach(a=>a.onclick=e=>{ e.preventDefault(); e.stopPropagation(); const i=el.querySelector(`input[data-url="${a.dataset.fill}"]`); if(i){ i.scrollIntoView({behavior:"smooth",block:"center"}); setTimeout(()=>i.focus(),350); } });
    el.querySelectorAll("input[data-url]").forEach(i=>{ if(typed[i.dataset.url]) i.value=typed[i.dataset.url]; i.onkeydown=e=>{ if(e.key==="Enter") el.querySelector(`[data-save="${i.dataset.url}"]`).click(); }; });
    el.querySelectorAll("[data-save]").forEach(b=>b.onclick=()=>{ const n=b.dataset.save; if(n==="any") save($("#kr-anyk").value,$("#kr-anyu").value,b); else save(n,el.querySelector(`input[data-url="${n}"]`).value,b); });
    $("#kr-who").oninput=e=>{ WHO=e.target.value; };
    const q=$("#kr-q"); let t; q.oninput=()=>{ clearTimeout(t); t=setTimeout(()=>{ F.q=q.value.trim(); render(); const n=$("#kr-q"); n.focus(); n.setSelectionRange(n.value.length,n.value.length); },250); };
    if(keep==="kr-who"){ const w=$("#kr-who"); w.focus(); }
    $("#kr-xls").onclick=xls;
  }

  function xls(){ const rows=[]; DB.kols.forEach(k=>{ if(!k.has) rows.push({"KOL":k.name,"ระดับ":k.tier,"ผู้ติดตาม":k.fol,"ช่องทาง":"","วันที่โพสต์":"","ลิงก์":"","ข้อความ":"ยังไม่พบลิงก์ (เจ้าของสื่อแจ้งว่าโพสต์แล้ว)","ยอดวิว":"","ไลก์":"","คอมเมนต์":"","แชร์":"","ยอด ณ วันที่":"","หมายเหตุ":""});
      k.posts.concat(k.pend).forEach(p=>rows.push({"KOL":k.name,"ระดับ":k.tier,"ผู้ติดตาม":k.fol,"ช่องทาง":(PF[p.pf]||PF.other).n,"วันที่โพสต์":p.date||"","ลิงก์":p.url,"ข้อความ":p.pending?"":p.text||"","ยอดวิว":p.pending?"รอดึงยอด":p.views==null?"ดึงไม่ได้":p.views,"ไลก์":p.pending?"":p.likes==null?"ดึงไม่ได้":p.likes,"คอมเมนต์":p.pending?"":p.comments==null?"ดึงไม่ได้":p.comments,"แชร์":p.pending?"":p.shares==null?"ดึงไม่ได้":p.shares,"ยอด ณ วันที่":p.asof||"","หมายเหตุ":p.pending?p.text:p.note||""})); });
    const fn="ผลโพสต์-KOL-อวดเมืองโคราช-"+DB.meta.asof.slice(0,10);
    (K.xlsxLib?K.xlsxLib():Promise.reject()).then(X=>{ const wb=X.utils.book_new(), ws=X.utils.json_to_sheet(rows); ws["!autofilter"]={ref:ws["!ref"]}; ws["!cols"]=[18,12,10,10,12,40,50,10,10,10,10,12,30].map(w=>({wch:w})); X.utils.book_append_sheet(wb,ws,"ผลโพสต์ KOL"); X.writeFile(wb,fn+".xlsx"); })
      .catch(()=>{ const h=Object.keys(rows[0]); const csv="﻿"+[h].concat(rows.map(r=>h.map(c=>r[c]))).map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n"); const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"})); a.download=fn+".csv"; a.click(); });
    try{ K.logEv&&K.logEv("export","kolresults"); }catch(e){} }

  const badge=()=>{ const b=$("#t-kr"); if(b&&DB) b.textContent=DB.meta.reported+"/53"; };
  window.renderKR=function(){ render(); load().then(()=>{ render(); badge(); loadLinks(); }).catch(()=>{ const el=$("#kr"); if(el) el.innerHTML=`<div class="box">โหลดข้อมูลโพสต์ไม่สำเร็จ ลองกดรีเฟรช</div>`; }); };
  load().then(()=>{ badge(); if((K.tab&&K.tab()==="kr")||document.body.dataset.standalone){ render(); loadLinks(); } }).catch(()=>{ const el=$("#kr"); if(el&&document.body.dataset.standalone) el.innerHTML=`<div class="box">โหลดข้อมูลโพสต์ไม่สำเร็จ ลองกดรีเฟรช</div>`; });
})();
