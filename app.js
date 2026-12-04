/* KOL Approval Board — หน้าเว็บ (GitHub Pages) · หลังบ้าน = Google Apps Script (server.js) */
(function(){
const TIERS=[
  {k:"mega", n:"Mega", d:"1M+", min:1e6, c:"var(--h5)"},
  {k:"macro",n:"Macro",d:"100K–999K", min:1e5, c:"var(--h4)"},
  {k:"mid",  n:"Mid", d:"50K–99K", min:5e4, c:"var(--h3)"},
  {k:"micro",n:"Micro",d:"10K–49K", min:1e4, c:"var(--h2)"},
  {k:"nano", n:"Nano", d:"<10K", min:0, c:"var(--h1)"},
];
const $=s=>document.querySelector(s);
/* ===== API: คุยกับ Apps Script (ตั้งค่า URL ใน config.js) ===== */
const APP_URL=(window.KOL_CONFIG&&window.KOL_CONFIG.APP_URL)||"";
const TARGET=Number(window.KOL_CONFIG&&window.KOL_CONFIG.TARGET)||50;
const PHASES=(window.KOL_CONFIG&&window.KOL_CONFIG.PHASES)||[
  {n:"1",title:"Build Festival Desire",d:"6–13 พ.ย. 2569 · Awareness",goal:"Teaser \"SAVE THE DATE 20–29 พ.ย.\" · Reel #น่าลงทุน #น่าเที่ยว #น่าอยู่ · ต่อยอดงานบุกสยาม 8 พ.ย. · Caravan 3 เส้นทาง · ลานย่าโม / Korat Neighborhood",brief:"เป้า: ให้คนจำวันงานและจองวันไว้ — บอกวัน/สถานที่/3 ประสบการณ์ ชี้ไปเว็บอวดเมืองโคราช + LINE KORAT POINT รับสิทธิ์ Early Bird",c:"#6f6f75"},
  {n:"2",title:"Drive Attendance",d:"13–19 พ.ย. 2569 · Consideration",goal:"Vlog \"โคราชหนึ่งวัน\" เลือก 4 จุดจาก 4 Pillars (งานออกแบบ → Local Food → Street Art → Creative Space) จบด้วยแผนที่ตามรอย · Guide จุดจอดรถ/ร้านอาหาร · Line-up สายเต้น/เพลง/ช้อป/กิน · นับถอยหลัง",brief:"เป้า: ให้ตัดสินใจเดินทาง — เส้นทาง ที่พัก ที่จอดรถ แพ็กเกจ/คูปอง ชวนนัดเพื่อน ปิดท้าย \"จองวันเสาร์นี้\"",c:"#f05a85"},
  {n:"3",title:"Festival Experience",d:"20–29 พ.ย. 2569 · Conversion",goal:"20–22 เปิดเมือง K-Street/K-Sounder · 23–26 จุดกิจกรรม 7 จุดช่วงเย็น · 27 เปิดงานทางการ · 27–29 K-BATx Expo / K-Battle รอบชิง / Jennifer Kim × Orchestra · เช็กอิน 7 จุดผ่าน LINE KORAT POINT",brief:"เป้า: ให้คนที่ยังไม่มา มาสุดสัปดาห์นี้ — ไลฟ์/Highlight รายวัน รีวิว Street Food & Fashion จบด้วยพิกัดบูธ + QR แลกสิทธิ์หน้างาน",c:"#e8194c"}];
const HASHTAGS="#อวดเมืองโคราช #อวดเมือง2569 #KBattle2026 #น่าลงทุน #น่าเที่ยว #น่าอยู่";
const KOL_REACH_TARGET=5e6, KOL_VISIT_TARGET=50000; /* เด็ค: TikTok/IG Mega 3–5 + Micro 50+ → Reach ~5M × 1% = 50,000 คน (1 ใน 4 ของเป้า 200,000) */
const TOR_MICRO_MIN=30, TOR_NANO_MIN=20; /* TOR 6.3.4(3): Micro 5,000+ ≥30 คน · Nano 1,000+ ≥20 คน รวม ≥50 */
const torTier=d=>(d.f||0)>=5000?"micro":(d.f||0)>=1000?"nano":"below";
function api(name,args){ if(!APP_URL) return Promise.reject(new Error("ยังไม่ได้ตั้งค่า APP_URL ใน config.js"));
  args=(args||[]).map((a,i)=>(i===0&&a&&typeof a==="object"&&!Array.isArray(a))?Object.assign({_vid:(typeof VID!=="undefined"?VID:"")},a):a); if(!args.length) args=[{_vid:(typeof VID!=="undefined"?VID:"")}];
  return fetch(APP_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({name,args}),redirect:"follow"})
    .then(r=>r.json()).then(j=>{ if(j&&j.error) throw new Error(j.error); return j&&("result" in j)?j.result:j; }); }

function parseCSV(t){const rows=[];let row=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];
  if(q){ if(c==='"'){ if(t[i+1]==='"'){f+='"';i++;} else q=false; } else f+=c; }
  else if(c==='"') q=true; else if(c===','){row.push(f);f="";} else if(c==='\n'){row.push(f);rows.push(row);row=[];f="";} else if(c==='\r'){} else f+=c; }
  row.push(f); if(row.some(x=>x!=="")) rows.push(row); return rows;}
function num(s){ if(!s) return null; s=String(s).replace(/ผู้ติดตาม/g,"").trim(); const m=s.match(/([\d.,]+)\s*([KkMm]?)/); if(!m) return null;
  let v=parseFloat(m[1].replace(/,/g,"")); if(isNaN(v)) return null; if(/m/i.test(m[2])) v*=1e6; else if(/k/i.test(m[2])) v*=1e3; return Math.round(v); }
function tierOf(f){ if(f==null) return "nano"; for(const t of TIERS) if(f>=t.min) return t.k; return "nano"; }
function linkOf(s){ s=(s||"").trim(); if(/^https?:\/\//.test(s)) return s; const m=s.match(/@([\w.\-]+)/); return m?("https://www.tiktok.com/@"+m[1]):""; }
function hash(str){ let h=5381; for(let i=0;i<str.length;i++) h=((h<<5)+h+str.charCodeAt(i))|0; return (h>>>0).toString(36); }
function parseRows(csv){
  const rows=parseCSV(csv); const out=[]; let group="", col=null, codeCol=null;
  for(const r of rows){ const a=(r[0]||"").trim();
    if(codeCol==null){ r.forEach((h,i)=>{ if(/^\s*(code|รหัส)\s*$/i.test(h||"")) codeCol=i; }); }
    if(a==="ลำดับ"){ col={}; r.forEach((h,i)=>{h=(h||"").trim(); if(/ชื่อ/.test(h))col.name=i; else if(/หมวด/.test(h))col.cat=i; else if(/ติดตาม/.test(h))col.f=i; else if(/ลิงก์/.test(h))col.link=i; else if(/หมายเหตุ/.test(h))col.note=i; else if(/rate|เรท/i.test(h))col.rate=i; else if(/^code$|รหัส/i.test(h))col.code=i;}); if(col.code==null&&codeCol!=null) col.code=codeCol; continue; }
    if(!col) continue;
    if(a && !/^\d+$/.test(a) && !(r[1]||"").trim()){ group=a; continue; }
    if(!/^\d+$/.test(a)) continue;
    const g=i=>i==null?"":(r[i]||"");
    const name=g(col.name).replace(/\s+/g," ").trim(); if(!name) continue;
    const it={idx:+a, group, name, cat:g(col.cat).replace(/\s+/g," ").trim(), fRaw:g(col.f).trim(), link:g(col.link).trim(), note:g(col.note).trim(), code:g(col.code).replace(/[^A-Za-z0-9ก-๙_\-]/g,"").replace(/^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]+/,"").trim().toUpperCase()};
    it.f=num(it.fRaw); it.tier=tierOf(it.f); it.url=linkOf(it.link); it.artist=/ศิลปิน/.test(group); it.key=it.name.toLowerCase();
    it.h=hash([it.cat,it.fRaw,it.link,it.note,it.code].join("|")); out.push(it);
  } return out;
}
const fmtN=n=>n==null?"—":n>=1e6?(n/1e6).toFixed(n%1e6?1:0)+"M":n>=1e3?(n/1e3).toFixed(n%1e3&&n<1e4?1:0)+"K":String(n);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

let data=[], baseline=null, filterTier="", q="", scale="sqrt", filterRv="", filterCode="", reviews={}, canWrite=true, reviewer="";
/* รูปโปรไฟล์: avatars/map.json (ชื่อ→ไฟล์) โหลดครั้งเดียว */
let AV={}; fetch("avatars/map.json?v="+Date.now()).then(r=>r.json()).then(m=>{ AV=m||{}; render(); }).catch(()=>{});
const normName=s=>String(s||"").normalize("NFC").toLowerCase().replace(/[^a-z0-9ก-๙]/g,"");
function avatarEl(d){ const f=AV[normName(d.name)]; const ini=esc(String(d.name||"?").trim().replace(/^[^a-zA-Zก-๙0-9]+/,"").slice(0,1).toUpperCase()||"?");
  return f?`<div class="av"><img src="avatars/${f}" alt="" loading="lazy" width="40" height="40"></div>`:`<div class="av av-txt">${ini}</div>`; }
const avSrc=d=>{ const f=AV[normName(d.name)]; return f?"avatars/"+f:""; };
const iniOf=d=>esc(String(d.name||"?").trim().replace(/^[^a-zA-Zก-๙0-9]+/,"").slice(0,1).toUpperCase()||"?");
let POSTS={}; /* key = rid_day → {format,brief,status,link,by} */
const STATUS=[["plan","วางแผน"],["brief","บรีฟแล้ว"],["draft","ส่งดราฟต์"],["done","โพสต์แล้ว"]];
const FORMATS=["คลิปสั้น (TikTok/Reels)","Vlog","ไลฟ์","โพสต์ภาพ/แคโรเซล","สตอรี่"];
const datesOf=d=>{ const r=reviews[rid(d)]; return String(r&&r.dates||"").split(",").map(s=>+s).filter(n=>n>=6&&n<=29); };
const phasesOf=d=>{ const r=reviews[rid(d)]; return String(r&&r.phase||"").split(",").map(s=>s.trim()).filter(Boolean); };
/* ป้าย Code ที่แสดงบนหน้า: ชื่อที่โชว์ (ค่าว่าง = ไม่โชว์) */
const CODE_LABEL={ PANU:"P'PANU Recommend", BEE:"MiDi", "":"MiDi" };
const codeLabel=c=>{ c=c||""; return c in CODE_LABEL?CODE_LABEL[c]:c; };
const codeSoft=c=>!c||c==="BEE";
let REASONS=["ไม่ตรงสาย / กลุ่มเป้าหมาย","ภาพลักษณ์ยังไม่เหมาะ","ยอดผู้ติดตามน้อยเกินไป","คอนเทนต์ไม่น่าสนใจ","เคยรับงานแล้วทิ้ง"];
let history={};
const rid=d=>"r_"+hash(d.key);
const rvOf=d=>(reviews[rid(d)]&&reviews[rid(d)].status)||"";
const inTeam=d=>rvOf(d)!=="fail";
function teamList(sorted){ const all=sorted.filter(inTeam); const ranked=[...all.filter(d=>rvOf(d)==="pass"),...all.filter(d=>rvOf(d)!=="pass")]; const pick=new Set(ranked.slice(0,TARGET)); const byReach=(a,b)=>(b.f||0)-(a.f||0); return {all,team:all.filter(d=>pick.has(d)).sort(byReach),spare:all.filter(d=>!pick.has(d)).sort(byReach)}; }
try{ const s=JSON.parse(localStorage.getItem("kol_ladder_seen")||"null"); if(s&&typeof s==="object") baseline=s; }catch(e){}
try{ reviewer=localStorage.getItem("kol_reviewer")||""; }catch(e){}
const statusOf=d=>!baseline?"":!(d.key in baseline)?"new":baseline[d.key]!==d.h?"changed":"";

/* heat ramp: 6 stops on a log scale 1K → 3M */
const STOPS=["--h0","--h1","--h2","--h3","--h4","--h5"];
function heat(f){ if(!f) return `var(--h0)`; const t=Math.max(0,Math.min(1,(Math.log10(f)-3)/(Math.log10(3e6)-3))); const p=t*(STOPS.length-1); const i=Math.floor(p), k=Math.round((p-i)*100);
  if(i>=STOPS.length-1) return `var(${STOPS[STOPS.length-1]})`; return `color-mix(in oklab, var(${STOPS[i+1]}) ${k}%, var(${STOPS[i]}))`; }
function widthOf(f,max){ if(!f) return 0; if(scale==="linear") return f/max; if(scale==="log") return Math.log10(Math.max(f,1))/Math.log10(max); return Math.sqrt(f/max); }

function render(){ try{ renderTimeline(); }catch(e){} try{ const qv=$("#q").value.trim().toLowerCase(); if(qv!==q) q=qv; }catch(e){}
  const sorted=[...data].sort((a,b)=>(b.f||0)-(a.f||0)||a.idx-b.idx);
  const max=Math.max(...sorted.map(d=>d.f||0),1), reach=sorted.reduce((s,d)=>s+(d.f||0),0), upd=data.filter(statusOf);
  $("#k-n").textContent=data.length; $("#k-reach").textContent=fmtN(reach);
  const np=data.filter(d=>rvOf(d)==="pass").length, nf=data.filter(d=>rvOf(d)==="fail").length, nw=data.length-np-nf;
  renderZoom();
  $("#k-pass").textContent=np; $("#k-fail").textContent=nf;
  $("#rev-l").textContent=`อยู่ในทีม ${data.length-nf} คน · ยืนยันแล้ว ${np} · ยังไม่ได้ดู ${nw} · ตัดออก ${nf}`+(upd.length?` · อัปเดตใหม่ ${upd.length}`:"");
  $("#rvchips").innerHTML=[["","ทั้งหมด",data.length],["pass","ยืนยันแล้ว",np],["fail","ตัดออก",nf],["wait","ยังไม่ได้ดู",nw],["zoom","📹 เข้า ZOOM ได้",data.filter(zoomOf).length]].map(([k,l,n])=>`<button type="button" class="chip${filterRv===k?" active":""}" data-k="${k}">${l} <b>${n}</b></button>`).join("");
  $("#rvchips").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{filterRv=b.dataset.k;logEv("filter","rv:"+(b.dataset.k||"all"));render();});
  const codeKey=d=>codeSoft(d.code)?"MIDI":d.code; const codes=[...new Set(data.map(codeKey))].sort((a,b)=>a==="MIDI"?1:b==="MIDI"?-1:a.localeCompare(b)); const cc=$("#codechips"); cc.hidden=codes.length<2;
  cc.innerHTML=[["*","ทั้งหมด",data.length]].concat(codes.map(c=>[c,c==="MIDI"?"MiDi แนะนำ":codeLabel(c),data.filter(d=>codeKey(d)===c).length])).map(([k,l,n])=>`<button type="button" class="chip code${(filterCode||"*")===k?" active":""}${k==="MIDI"?" soft":""}" data-k="${esc(k)}">${esc(l)} <b>${n}</b></button>`).join("");
  cc.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{filterCode=b.dataset.k==="*"?"":b.dataset.k;logEv("filter","code:"+(filterCode||"all"));render();});
  // share by tier
  const sh=$("#share"); sh.innerHTML=""; const lbl=[];
  TIERS.forEach(t=>{ const g=sorted.filter(d=>d.tier===t.k), r=g.reduce((s,d)=>s+(d.f||0),0); if(!r) return;
    const sp=document.createElement("span"); sp.style.width=(r/reach*100)+"%"; sp.style.background=t.c; sp.title=`${t.n} ${fmtN(r)}`; sh.appendChild(sp); lbl.push(`${t.n} ${Math.round(r/reach*100)}%`); });
  $("#share-l").textContent="สัดส่วน reach: "+lbl.join(" · ");
  // histogram
  const hist=$("#hist"); hist.innerHTML=""; const maxC=Math.max(...TIERS.map(t=>sorted.filter(d=>d.tier===t.k).length),1);
  TIERS.forEach(t=>{ const n=sorted.filter(d=>d.tier===t.k).length; const b=document.createElement("button"); b.type="button"; b.className="hb"+(filterTier===t.k?" active":"");
    b.innerHTML=`<span class="n">${n}</span><div class="bar" style="height:${Math.max(4,n/maxC*70)}px;background:${t.c}"></div><span class="t">${t.n} <span style="opacity:.7">${t.d}</span></span>`;
    b.onclick=()=>{filterTier=filterTier===t.k?"":t.k;logEv("filter","tier:"+(filterTier||"all"));render();}; hist.appendChild(b); });
  // feed
  $("#feed").hidden=!upd.length; $("#feed-n").textContent=`${upd.length} รายการ`;
  $("#feed-list").innerHTML=upd.map(d=>`<li><span class="t">${statusOf(d)==="new"?"NEW":"EDIT"}</span>${esc(d.name)} · ${fmtN(d.f)}</li>`).join("");
  // ticks
  const tk=$("#ticks"); tk.innerHTML=""; const tv=scale==="linear"?[0,0.5e6,1e6,1.5e6,2e6]:[1e4,1e5,1e6]; tv.filter(v=>v<=max).forEach(v=>{ const s=document.createElement("span"); s.style.left=(widthOf(v,max)*88)+"%"; s.textContent=v?fmtN(v):"0"; tk.appendChild(s); });
  // rows
  const vis=sorted.filter(d=>(!filterTier||d.tier===filterTier)&&(!filterRv||(filterRv==="wait"?!rvOf(d):filterRv==="zoom"?zoomOf(d):rvOf(d)===filterRv))&&(!filterCode||(filterCode==="MIDI"?codeSoft(d.code):d.code===filterCode))&&(!q||(d.name+" "+d.cat+" "+d.group+" "+(d.code||"")+" "+codeLabel(d.code)+(codeSoft(d.code)?" midi มีดี แนะนำ":"")).toLowerCase().includes(q)));
  const wrap=$("#rows"); wrap.innerHTML=""; let lastTier=null, rank=0; const rankOf=new Map(sorted.map((d,i)=>[d,i+1]));
  const pinned=vis.filter(d=>d.sug&&!rvOf(d)); const rest=vis.filter(d=>!(d.sug&&!rvOf(d)));
  if(pinned.length){ const ph=document.createElement("div"); ph.className="pinhead"; ph.innerHTML=`<b>KOL เพิ่มมาใหม่</b><span>${pinned.length} รายการ รอพิจารณา</span><span class="blink">● กดดูแล้วติ๊กผล</span>`; wrap.appendChild(ph); pinned.forEach(d=>wrap.appendChild(rowEl(d,rankOf,reach,max,true))); const sp=document.createElement("div"); sp.className="pin"; wrap.appendChild(sp); }
  rest.forEach(d=>{ if(d.tier!==lastTier){ lastTier=d.tier; const t=TIERS.find(x=>x.k===d.tier); const g=sorted.filter(x=>x.tier===d.tier), r=g.reduce((s,x)=>s+(x.f||0),0);
      const h=document.createElement("div"); h.className="tierhead"; h.innerHTML=`<i style="background:${t.c}"></i><b>${t.n}</b><span>${t.d} ผู้ติดตาม</span><span class="m">${g.length} คน · reach ${fmtN(r)} (${Math.round(r/reach*100)}%)</span>`; wrap.appendChild(h); }
    wrap.appendChild(rowEl(d,rankOf,reach,max,false)); });
  if(!vis.length){ wrap.innerHTML=data.length?`<div class="empty">ไม่พบ KOL ที่ตรงกับตัวกรอง${q?` · คำค้นหา “${esc(q)}”`:""}${filterTier?` · ระดับ ${esc(filterTier)}`:""}<br><button type="button" class="btn" id="clr-f" style="margin-top:10px">ล้างตัวกรอง แสดงทั้งหมด</button></div>`:`<div class="skel" id="skel"></div>`; const cb=$("#clr-f"); if(cb) cb.onclick=()=>{ q=""; $("#q").value=""; filterTier=""; filterRv=""; filterCode=""; render(); }; }
  const tl=teamList(sorted);
  $("#t-review").textContent=`${np}/${data.length}`; $("#t-review").parentElement.title=`ลูกค้ายืนยันผ่านแล้ว ${np} จาก ${data.length} คน · ตัดออก ${nf} · ยังไม่ได้ดู ${nw}`; $("#t-team").textContent=`${Math.min(tl.all.length,TARGET)}/${TARGET}`; $("#t-target").textContent=TARGET;
  $("#t-plan").textContent=tl.all.filter(d=>phasesOf(d).length).length+"/"+tl.all.length;
  NWP=nanoPlan(tl.all); renderTeam(sorted,reach); renderPlan(sorted); renderNanoWeek(tl.all); renderAI(tl.all); renderSched(tl.all);
  $("#t-sched").textContent=tl.all.filter(d=>datesOf(d).length).length+"/"+tl.all.length;
}
/* ===== tabs ===== */
const TABS=["pm","review","team","plan","sched","kr"]; let TAB="review"; try{ TAB=localStorage.getItem("kol_tab")||"review"; }catch(e){} if(TABS.indexOf(TAB)<0) TAB="review";
function pmOK(){ try{ return !!sessionStorage.getItem("pm_who"); }catch(e){ return false; } }
function setTab(t){ if(TABS.indexOf(t)<0) t="review"; if(t==="pm"&&!pmOK()){ if(window.openPmGate){ openPmGate(); return; } t="review"; } TAB=t; document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===t)); document.querySelectorAll(".page").forEach(p=>p.hidden=p.dataset.page!==t); try{localStorage.setItem("kol_tab",t);}catch(e){} try{ logEv("tab",t); }catch(e){} if(t==="pm"&&window.renderPM) renderPM(); if(t==="kr"&&window.renderKR) renderKR(); if(t==="sched"&&typeof renderSched==="function"&&data.length) renderSched(teamList([...data].sort((a,b)=>(b.f||0)-(a.f||0))).all); }
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>setTab(b.dataset.tab)); setTab(TAB);
$("#present").onclick=()=>{ const on=document.body.classList.toggle("present"); $("#present").textContent=on?"✕ ออกจากนำเสนอ":"▶ นำเสนอ"; if(on&&document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{}); if(!on&&document.fullscreenElement) document.exitFullscreen().catch(()=>{}); logEv("present",on?"on":"off"); };
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&document.body.classList.contains("present")) $("#present").click(); });
/* ===== team 50 ===== */
const CATS=[["ศิลปิน",/ศิลปิน|นักร้อง|ไอดอล/],["กิน / ร้านอาหาร",/กิน|อาหาร|อร่อย|ร้าน|food|restaurant/i],["คาเฟ่",/คาเฟ่|cafe/i],["ท่องเที่ยว",/เที่ยว|travel|ทริป/i],["ที่พัก / โรงแรม",/ที่พัก|โรงแรม|hotel/i],["ไลฟ์สไตล์ / อื่น ๆ",/.*/]];
function catsOf(d){ const s=(d.cat||"")+" "+(d.group||""); const out=CATS.filter(([k,re],i)=>i<CATS.length-1&&re.test(s)).map(x=>x[0]); return out.length?out:[CATS[CATS.length-1][0]]; }
function renderTeam(sorted,reachAll){
  const {all,team,spare}=teamList(sorted); const fails=sorted.filter(d=>rvOf(d)==="fail"), np=all.length, confirmed=all.filter(d=>rvOf(d)==="pass").length;
  const pct=Math.min(100,Math.round(np/TARGET*100)); const ring=$("#tp-ring"); ring.style.setProperty("--p",pct); ring.classList.toggle("full",np>=TARGET);
  $("#tp-n").textContent=Math.min(np,TARGET); $("#tp-t").textContent=TARGET; $("#tp-t2").textContent=TARGET;
  const short=TARGET-np;
  $("#tp-line").textContent=np>=TARGET?`ทีมพร้อม ${TARGET} คน${spare.length?` · สำรอง ${spare.length} คน`:""} · ยืนยันแล้ว ${confirmed} · ตัดออก ${fails.length}`:`อยู่ในทีม ${np} คน · ตัดออก ${fails.length} · ขาดอีก ${short} ช่อง`;
  const w=$("#tp-warn"); if(short>0){ w.hidden=false; w.className="tp-warn"; w.textContent=`⚠ ตัดออกแล้ว ${fails.length} คน — ทีมเหลือ ${np} ยังขาด ${short} คน ทีมงานกำลังหา KOL มาเติม`; } else { w.hidden=false; w.className="tp-warn ok"; w.textContent=fails.length?`ตัดออก ${fails.length} คน ทีมยังครบ ${TARGET} · ตัดได้อีก ${np-TARGET} คนก่อนจะขาด`:`✓ ทีมครบ ${TARGET} · ตัดได้อีก ${np-TARGET} คนก่อนจะขาด — ไม่ชอบใครกด "ตัดออก" ได้เลย`; }
  const reach=team.reduce((s,d)=>s+(d.f||0),0);
  $("#tp-stats").innerHTML=`<div><div class="l">Reach ของทีม</div><div class="v">${fmtN(reach)}</div></div><div><div class="l">เป้า reach KOL (แผน)</div><div class="v${reach>=KOL_REACH_TARGET?" ok":""}">${Math.round(reach/KOL_REACH_TARGET*100)}%<small> / 5M</small></div></div><div><div class="l">คาดคนเข้างานจาก KOL (1%)</div><div class="v">${fmtN(Math.round(reach*0.01))}<small> / 50K</small></div></div>`;
  const mic=team.filter(d=>torTier(d)==="micro").length, nan=team.filter(d=>torTier(d)==="nano").length, below=team.filter(d=>torTier(d)==="below").length;
  const torEl=$("#tor"); torEl.innerHTML=`<span class="lb">เงื่อนไข TOR 6.3.4(3)</span><span class="${mic>=TOR_MICRO_MIN?"ok":"bad"}">Micro (5,000+ ผู้ติดตาม) <b>${mic}</b> / ≥${TOR_MICRO_MIN}</span><span class="${nan>=TOR_NANO_MIN?"ok":"bad"}">Nano (1,000–4,999) <b>${nan}</b> / ≥${TOR_NANO_MIN}</span>${below?`<span class="bad">ต่ำกว่า 1,000: ${below} คน (ไม่นับ)</span>`:""}<span class="hint">${nan<TOR_NANO_MIN?`ต้องหา Nano เพิ่มอีก ${TOR_NANO_MIN-nan} คน ถึงจะครบเงื่อนไข`:"ครบตามเงื่อนไข ✓"}</span>`;
  const slots=$("#slots"); slots.innerHTML="";
  for(let i=0;i<TARGET;i++){ const d=team[i]; const el=document.createElement("div");
    if(!d){ el.className="slot empty"; el.textContent=i+1; }
    else { const src=avSrc(d); el.className="slot"+(i<10?" lead":"")+(d.sug?" new":"")+(src?"":" txt"); el.title=`${d.name} · ${fmtN(d.f)}`; el.innerHTML=(src?`<img src="${src}" alt="" loading="lazy">`:iniOf(d))+`<span class="n">${i+1}</span>`+(d.sug?`<span class="nw">ใหม่</span>`:""); el.onclick=()=>openCard(d); }
    slots.appendChild(el); }
  const sp=$("#spare"); sp.hidden=!spare.length; sp.innerHTML=spare.length?`<span class="lb">สำรอง +${spare.length}</span>`+spare.map(d=>{ const src=avSrc(d); return `<div class="slot${src?"":" txt"}" title="${esc(d.name)}">${src?`<img src="${src}" alt="">`:iniOf(d)}</div>`; }).join("")+`<span>เกินโควตา ${TARGET} — ขึ้นมาแทนอัตโนมัติเมื่อมีคนถูกตัดออก</span>`:"";
  sp.querySelectorAll(".slot").forEach((el,i)=>el.onclick=()=>openCard(spare[i]));
  // mixes
  const tierRows=TIERS.map(t=>[t.n+" "+t.d,team.filter(d=>d.tier===t.k).length,t.c]);
  $("#mix-tier").innerHTML=mixHtml(tierRows,team.length,"คน");
  const catRows=CATS.map(([k])=>[k,team.filter(d=>catsOf(d).includes(k)).length,"var(--ink2)"]);
  $("#mix-cat").innerHTML=mixHtml(catRows,team.length,"คน",true);
}
function mixHtml(rows,total,unit,warnZero){ const mx=Math.max(1,...rows.map(r=>r[1])); return rows.map(([k,n,c])=>`<div class="m"><span class="k${warnZero&&!n&&total?" warn-k":""}" title="${esc(k)}">${esc(k)}${warnZero&&!n&&total?" · ยังไม่มี":""}</span><span class="bar"><i style="width:${n/mx*100}%;background:${c}"></i></span><span class="v">${n} ${unit}</span></div>`).join(""); }
/* ===== plan (3 phases) ===== */
function renderPlan(sorted){
  const passed=teamList(sorted).all;
  $("#phases").innerHTML=PHASES.map(p=>{ const list=passed.filter(d=>phasesOf(d).includes(p.n)); const reach=list.reduce((s,d)=>s+(d.f||0),0);
    const faces=list.slice(0,14).map(d=>{ const s=avSrc(d); return s?`<img src="${s}" alt="" title="${esc(d.name)}" data-k="${esc(d.key)}">`:`<span class="f" title="${esc(d.name)}" data-k="${esc(d.key)}">${iniOf(d)}</span>`; }).join("")+(list.length>14?`<span class="f more">+${list.length-14}</span>`:"");
    return `<div class="ph" style="--ph:${p.c}"><div class="num">ระยะที่ ${p.n}</div><h3>${esc(p.title)}</h3><div class="d">${esc(p.d)}</div><div class="g">${esc(p.goal)}</div><div class="brief">📝 ${esc(p.brief||"")}</div><div class="kpi"><div><b>${list.length}</b>KOL</div><div><b>${fmtN(reach)}</b>reach</div></div><div class="faces">${list.length?faces:`<div class="empty-p">ยังไม่มี KOL ในระยะนี้ — เลือกจากรายชื่อด้านล่าง</div>`}</div></div>`; }).join("");
  $("#phases").querySelectorAll("[data-k]").forEach(el=>el.onclick=()=>{ const d=data.find(x=>x.key===el.dataset.k); if(d) openCard(d); });
  const unset=passed.filter(d=>!phasesOf(d).length).length; const byz=[...new Set(passed.map(d=>(reviews[rid(d)]||{}).phaseBy).filter(Boolean))]; $("#plan-who").textContent=byz.length?"จัดโดย: "+byz.join(", "):"";
  const list=$("#plan-list"); if(!passed.length){ list.innerHTML=`<div class="empty">ยังไม่มี KOL ในทีม</div>`; return; }
  list.innerHTML=(unset?`<p class="plan-note">ยังไม่ได้จัดระยะ ${unset} คน (แถบเหลือง)</p>`:`<p class="plan-note">จัดครบทุกคนแล้ว ✓</p>`)+passed.map(d=>{ const ph=phasesOf(d); return `<div class="pl${ph.length?"":" unset"}" data-k="${esc(d.key)}">${avatarEl(d)}<div><div class="nm">${esc(d.name)}</div><div class="ct">${fmtN(d.f)} · ${esc(d.cat||"—")}</div></div><div class="pch">${PHASES.map(p=>`<button type="button" data-p="${p.n}" class="${ph.includes(p.n)?"on":""}" style="--ph:${p.c}" title="${esc(p.title)} ${esc(p.d)}">ระยะ ${p.n}</button>`).join("")}</div></div>`; }).join("");
  list.querySelectorAll(".pl").forEach(el=>{ const d=data.find(x=>x.key===el.dataset.k); el.querySelector(".nm").onclick=()=>openCard(d); el.querySelector(".av").onclick=()=>openCard(d);
    el.querySelectorAll(".pch button").forEach(b=>b.onclick=()=>togglePhase(d,b.dataset.p)); });
}
/* ===== AI plan: กติกาที่อธิบายได้ ===== */
const LOCAL_RE=/โคราช|korat|นครราชสีมา|เมืองย่า|ย่าโม/i;
function aiPlan(passed){
  const total=passed.reduce((s,d)=>s+(d.f||0),0); const out=new Map();
  passed.forEach(d=>{ const sc=[0,0,0], why=[[],[],[]]; const txt=(d.name+" "+d.cat); const f=d.f||0;
    const add=(i,n,w)=>{ sc[i]+=n; why[i].push(w); };
    if(d.artist){ add(0,4,"ศิลปิน — Teaser \"SAVE THE DATE\" เปิดตัวแคมเปญ ฐานแฟนกรุงเทพฯ ต่อยอดงานบุกสยาม 8 พ.ย."); if(/สามารถ.{0,12}ร่วมงาน|วันเปิดงาน/.test(d.cat||"")) add(2,5,"ระบุว่ามาร่วมงานได้วันเปิดงาน 27 พ.ย. — ลงช่วง 27–29 (เปิดงานทางการ / K-Battle รอบชิง)"); }
    if(f>=1e6) add(0,3,"Mega "+fmtN(f)+" — เปิดการรับรู้วงกว้าง (เป้า reach KOL รวม 5M)"); else if(f>=3e5) add(0,2,"Macro "+fmtN(f)+" — reach สูง เหมาะช่วงเปิดตัว"); else if(f>=1e5) add(1,1,"Macro ระดับกลาง — Vlog \"โคราชหนึ่งวัน\" ชวนวางแผนทริป");
    if(LOCAL_RE.test(txt)){ add(2,3,"บัญชีท้องถิ่นโคราช — เช็กอิน 7 จุด / Highlight รายวัน ช่วง 23–26 (จุดกิจกรรมในเมืองช่วงเย็น)"); add(1,1,"รู้จักพื้นที่ — Guide จุดจอดรถ/ร้านอาหาร/เส้นทาง Caravan"); }
    if(/ท่องเที่ยว|travel|ทริป|เที่ยว/i.test(d.cat||d.group)){ add(1,2,"สายท่องเที่ยว — Vlog 4 จุด 4 Pillars จบด้วยแผนที่ตามรอย"); if(f>=1.5e5) add(0,1,"ท่องเที่ยวยอดสูง — ชวนคนกรุงเทพฯ/ปริมณฑล (Segment 2) มาโคราช"); }
    if(/คาเฟ่|cafe/i.test(d.cat)) add(1,1,"คาเฟ่ — Creative Space / จุดเช็กอินช่วงวางแผน");
    if(/กิน|อาหาร|อร่อย|food|ร้าน/i.test(d.cat)) add(2,2,"สายกิน — รีวิว Street Food \"กินของใหม่ ใส่ของเท่\" จบด้วยพิกัดบูธ");
    if(/ที่พัก|โรงแรม|hotel/i.test(d.cat)) add(1,2,"ที่พัก — ช่วยตัดสินใจค้างคืน (เป้าน่าเที่ยว 100,000 คน)");
    if(/คอมมูนิตี้|community/i.test(d.cat)) add(1,2,"บัญชีคอมมูนิตี้ — กระจาย Line-up / กิจกรรม 7 จุด");
    if(/แฟชั่น|fashion|สตรีท|street|เต้น|dance|ศิลปะ|art|ออกแบบ|design/i.test(txt)) { add(2,3,"สาย Street/Fashion/Art — ตรง K-STREET และ Street Fashion ช่วง 20–22 เปิดเมือง"); add(1,1,"Street Art / งานออกแบบ — 1 ใน 4 Pillars ของ Vlog"); }
    if(f<5e4&&!d.artist) add(2,1,"Micro/Nano — คอนเทนต์หน้างานจริง + ลิงก์/QR รายคนแลกสิทธิ์หน้างาน");
    if(!sc.some(Boolean)) add(1,1,"ทั่วไป — ใส่ช่วงกลางเพื่อเสริมความถี่");
    out.set(d.key,{d,sc,why}); });
  // assign primary = argmax; balance by reach share (target ≈ 32/30/38 %)
  const target=[.30,.42,.28].map(x=>x*total); const sum=[0,0,0]; const pick={};
  const order=[...passed].sort((a,b)=>(b.f||0)-(a.f||0));
  order.forEach(d=>{ const o=out.get(d.key); const ranked=[0,1,2].sort((i,j)=>o.sc[j]-o.sc[i]||sum[i]-sum[j]); let i=ranked[0];
    if(sum[i]+(d.f||0)>target[i]*1.25 && o.sc[ranked[1]]>=o.sc[i]-2){ i=ranked[1]; o.why[i].push("ย้ายมาระยะนี้เพื่อบาลานซ์ reach ระหว่างระยะ"); }
    sum[i]+=(d.f||0); pick[d.key]={d,ph:[String(i+1)],whyP:o.why,why:[]}; });
  // 1 คน = 1 โพสต์ (ยกเว้น Nano Week) → เกลี่ยจำนวนคนให้ได้สัดส่วนโพสต์ ระยะ 1 ≈30% · ระยะ 2 ≈35% · ระหว่างงาน ≈35% (ก่อนงาน ≈65%)
  { const rows=Object.values(pick), n=rows.length, want=[Math.round(n*0.30),Math.round(n*0.35),0]; want[2]=n-want[0]-want[1];
    const cnt=k=>rows.filter(x=>x.ph[0]===String(k+1)).length;
    const W=["Micro ร่วมเปิดตัว — นับถอยหลัง/ชวนเพื่อนมาโคราช กระจายการรับรู้ในกลุ่มสายเที่ยวและคนท้องถิ่น","อัดก่อนงาน — ช่วง 13–19 คือสัปดาห์ที่คนตัดสินใจเดินทาง ต้องเห็นซ้ำ ≥3 ครั้งก่อนลงมือ"];
    [1,0].forEach(k=>{ while(cnt(k)<want[k]){ const c=rows.filter(x=>{ const cur=+x.ph[0]-1; return cur!==k&&cnt(cur)>want[cur]&&!x.d.artist; }).sort((a,b)=>{ const sa=out.get(a.d.key).sc, sb=out.get(b.d.key).sc; return (sb[k]-sb[+b.ph[0]-1])-(sa[k]-sa[+a.ph[0]-1])||(a.d.f||0)-(b.d.f||0); })[0]; if(!c) break; const from=+c.ph[0]; c.ph=[String(k+1)]; c.whyP[k].push(W[k]); sum[from-1]-=(c.d.f||0); sum[k]+=(c.d.f||0); } }); }
  Object.values(pick).forEach(x=>{ const d=x.d; if(x.ph[0]==="3"){ const slot=d.artist||(d.f||0)>=3e5?"27–29 พ.ย. (เปิดงานทางการ / รอบชิง / Jennifer Kim)":/แฟชั่น|fashion|สตรีท|street|เต้น|dance|ศิลปะ|art/i.test(d.name+" "+d.cat)?"20–22 พ.ย. (K-Street & K-Sounder เปิดเมือง)":"23–26 พ.ย. (จุดกิจกรรม 7 จุดช่วงเย็น)"; x.whyP[2].push("ช่วงที่แนะนำ: "+slot); }
    x.why=x.whyP[+x.ph[0]-1].filter((v,k,a)=>a.indexOf(v)===k); if(!x.why.length) x.why=["ทั่วไป — ใส่ระยะนี้เพื่อบาลานซ์จำนวนโพสต์"]; });
  return {pick,sum,total};
}
/* ===== timeline 6–29 พ.ย. จากแผน PR ===== */
const TL_DAYS=Array.from({length:24},(_,i)=>6+i);
const TL_W={6:2,7:2,8:4,9:3,10:3,11:3,12:4,13:4,14:4,15:5,16:5,17:5,18:5,19:5,20:4,21:4,22:3,23:2,24:2,25:2,26:3,27:4,28:4,29:3};
const TL_EV=[{d:12,id:"ev-siam",t:"บุกสยาม",s:"Kick-off กทม. KOL 5–8 คน"},{d:13,id:"tv7",t:"เริ่ม TVC + เทงบสื่อ",s:"ช่วงเร่งคนตัดสินใจ 13–19"},{d:19,id:"pt1",t:"Press Tour",s:"สื่อไลฟ์สไตล์ 19–20"},{d:20,t:"เปิดเมือง",s:"K-Street / K-Sounder 20–22"},{d:23,t:"7 จุดในเมือง",s:"ช่วงเย็น 23–26"},{d:27,t:"เปิดงานทางการ",s:"K-BATx · รอบชิง · Jennifer Kim 27–29"}];
const tlPhase=d=>d<13?1:d<20?2:3;
const SIAM=()=>{ const v=window.pmNovDay?window.pmNovDay("ph3"):null; return v&&v>=6&&v<=14?v:12; }; // วันบุกสยาม (ตาม PLAN MEDIA)
// หมุดที่มี id ใช้วันจาก PLAN MEDIA (ถ้ามีคนลากย้ายไว้)
const tlEvents=()=>TL_EV.map(e=>{ const v=e.id&&window.pmNovDay?window.pmNovDay(e.id):null; return v&&v>=6&&v<=29?Object.assign({},e,{d:v}):e; }).sort((a,b)=>a.d-b.d);
/* Nano Week (รายละเอียดใต้ autoDates) */
const NW_GAP=3; // โพสต์ 2 ครั้งต้องห่างกันอย่างน้อย 3 วัน
const NW={from:13,to:19,n:15,c:"#7b4bd6",title:"Nano Week",d:"13–19 พ.ย. 2569 · 7 วันก่อนงาน"};
function renderTimeline(){ const el=$("#timeline"); const sig=tlEvents().map(e=>e.t+e.d).join(","); if(!el||el.dataset.done===sig) return; el.dataset.done=sig; /* วาดใหม่เมื่อหมุดย้ายวัน (จาก PLAN MEDIA) */ const today=new Date(); const td=(today.getMonth()===10&&today.getFullYear()===2026)?today.getDate():0;
  const cells=[]; const spans=[[1,6,12,"ระยะ 1 · 6–12"],[2,13,19,"ระยะ 2 · 13–19"],[3,20,29,"ระยะ 3 · 20–29"]];
  spans.forEach(([p,a,b,l])=>cells.push(`<div class="tl-phase ph${p}" data-n="${p}" style="grid-column:${a-5}/${b-4}">${l}</div>`));
  TL_DAYS.forEach(d=>{ const w=TL_W[d]||1, p=tlPhase(d), dow=new Date(2026,10,d).getDay(); cells.push(`<div class="tl-bar ph${p}${w>=4?" hot":""}" style="grid-column:${d-5}" title="${d} พ.ย. · ความเข้ม ${w}/5"><i style="height:${w*20}%"></i></div>`); cells.push(`<div class="tl-day${dow===0||dow===6?" we":""}${d===td?" today":""}" style="grid-column:${d-5}">${d}</div>`); });
  cells.push(`<div class="tl-nw" style="grid-column:${NW.from-5}/${NW.to-4}" title="${esc(NW.title)} — Nano ${NW.n} คน โพสต์ที่ 2">✦ ${esc(NW.title)} · Nano ${NW.n} คน โพสต์ที่ 2 · ${NW.from}–${NW.to}</div>`);
  const EV=tlEvents();
  EV.forEach((e,i)=>{ const p=tlPhase(e.d); const nxt=EV[i+2]?TL_EV[i+2].d:30; const span=Math.max(2,Math.min(5,nxt-e.d,30-e.d)); cells.push(`<div class="tl-ev ph${p}" style="grid-column:${e.d-5}/span ${span};grid-row:${4+(i%2)}"><div class="pin"><b>${esc(e.t)}</b>${esc(e.s)}</div></div>`); });
  el.innerHTML=`<h2>ไทม์ไลน์ 6–29 พ.ย. <span class="h-sub">แถบสูง = ช่วงที่ควรเน้นโพสต์ · หมุด = เหตุการณ์จากแผน PR</span></h2><div class="tl-grid">${cells.join("")}</div><div class="tl-legend"><span><i></i>เน้นมาก: 12–19 (สัปดาห์ตัดสินใจเดินทาง) และ 8 บุกสยาม</span><span><i class="lo"></i>ระหว่างงาน: ไลฟ์/Highlight เป็นหลัก เน้นสุดสัปดาห์ 20–21 และ 27–28</span><span>ตัวหนา = เสาร์–อาทิตย์ · สัดส่วนเป้าหมาย: ก่อนงาน ≈65% / ระหว่างงาน ≈35%</span></div>`; }
renderTimeline();
const splitWhy=w=>{ const i=w.indexOf(" — "); return i>0?[w.slice(0,i),w.slice(i+3)]:[w,""]; };
const chipsHtml=(arr,max)=>`<div class="why-chips">${arr.slice(0,max||99).map(w=>{ const [t,d]=splitWhy(w); const cls=/^ช่วงที่แนะนำ/.test(w)?"when":/^ย้าย|^เพิ่มให้/.test(w)?"mv":""; return `<span class="${cls}" title="${esc(w)}">${esc(cls==="when"?w.replace("ช่วงที่แนะนำ: ","📍 "):t)}</span>`; }).join("")}</div>`;
let PLAN_MODE="manual";
$("#plan-seg").querySelectorAll("button").forEach(b=>b.onclick=()=>{ PLAN_MODE=b.dataset.m; $("#plan-seg").querySelectorAll("button").forEach(x=>x.classList.toggle("active",x===b)); $("#plan-manual").hidden=PLAN_MODE!=="manual"; $("#plan-ai").hidden=PLAN_MODE!=="ai"; logEv("planmode",PLAN_MODE); render(); });
function renderAI(passed){
  if(PLAN_MODE!=="ai") return; if(!passed.length){ $("#ai-sum").textContent="ยังไม่มี KOL ในทีม"; $("#ai-kpi").innerHTML=""; $("#ai-phases").innerHTML=""; $("#ai-list").innerHTML=""; return; }
  const {pick,total}=aiPlan(passed); const rows=Object.values(pick);
  const cnt=[1,2,3].map(n=>rows.filter(x=>x.ph.includes(String(n))).length), sum=[1,2,3].map(n=>rows.filter(x=>x.ph.includes(String(n))).reduce((s,x)=>s+(x.d.f||0),0));
  const diff=rows.filter(x=>{ const cur=phasesOf(x.d).join(","); return cur&&cur!==x.ph.join(","); }).length, unset=rows.filter(x=>!phasesOf(x.d).length).length;
  $("#ai-kpi").innerHTML=PHASES.map((p,i)=>`<div style="--ph:${p.c}"><span class="n">${cnt[i]}</span><span class="l">KOL</span><span class="r">${fmtN(sum[i])}</span><span class="l">reach · ${Math.round(sum[i]/total*100)}%</span></div>`).join("");
  const preN=rows.filter(x=>x.ph.includes("1")||x.ph.includes("2")).length;
  $("#ai-sum").textContent=`จัด ${rows.length} คน · reach รวม ${fmtN(total)} จากเป้า KOL 5M · อัดก่อนงาน: ${preN}/${rows.length} คน (${Math.round(preN/rows.length*100)}%) มีโพสต์ก่อน 20 พ.ย. · ระยะ 3 แนะนำช่วงวันให้ด้วย (20–22 / 23–26 / 27–29)${unset?` · ยังไม่จัดเอง ${unset} คน`:""}${diff?` · ต่างจากที่จัดเองอยู่ ${diff} คน`:""}`;
  $("#ai-phases").innerHTML=PHASES.map(p=>{ const list=rows.filter(x=>x.ph.includes(p.n)).sort((a,b)=>(b.d.f||0)-(a.d.f||0)); const reach=list.reduce((s,x)=>s+(x.d.f||0),0);
    return `<div class="ph" style="--ph:${p.c}"><div class="num">ระยะที่ ${p.n}</div><h3>${esc(p.title)}</h3><div class="d">${esc(p.d)}</div><div class="brief">📝 ${esc(p.brief||"")}</div><div class="kpi"><div><b>${list.length}</b>KOL</div><div><b>${fmtN(reach)}</b>reach</div></div><div class="who-l">${list.map(x=>{ const s=avSrc(x.d); return `<div class="wl" data-k="${esc(x.d.key)}">${s?`<img src="${s}" alt="">`:`<span class="f">${iniOf(x.d)}</span>`}<div><b>${esc(x.d.name)} <span class="sub">${fmtN(x.d.f)}</span></b>${chipsHtml([...new Set((x.whyP[+p.n-1]||[]).concat(p.n==="3"?x.why.filter(w=>/^ช่วงที่แนะนำ/.test(w)):[]))],3)}</div></div>`; }).join("")}</div></div>`; }).join("");
  $("#ai-phases").querySelectorAll("[data-k]").forEach(el=>el.onclick=()=>{ const d=data.find(x=>x.key===el.dataset.k); if(d) openCard(d); });
  $("#ai-list").innerHTML=rows.sort((a,b)=>(b.d.f||0)-(a.d.f||0)).map(x=>{ const cur=phasesOf(x.d).join(","); return `<div class="ai-row" data-k="${esc(x.d.key)}">${avatarEl(x.d)}<div><div class="nm">${esc(x.d.name)} <i style="font-style:normal;color:var(--mute);font-weight:500;font-size:12px">${fmtN(x.d.f)}</i>${cur&&cur!==x.ph.join(",")?` <span class="diff">จัดเองไว้: ระยะ ${esc(cur)}</span>`:""}</div>${chipsHtml(x.why)}</div><div class="tags">${x.ph.map(p=>`<span style="--ph:${PHASES[+p-1].c}">ระยะ ${p}</span>`).join("")}</div></div>`; }).join("");
  $("#ai-list").querySelectorAll(".ai-row .av,.ai-row .nm").forEach(el=>el.onclick=()=>{ const d=data.find(x=>x.key===el.closest(".ai-row").dataset.k); if(d) openCard(d); });
  $("#ai-apply-all").onclick=()=>applyAI(rows,false); $("#ai-apply-unset").onclick=()=>applyAI(rows,true);
}
function applyAI(rows,onlyUnset){ if(!reviewer){ askName(()=>applyAI(rows,onlyUnset)); return; } const list=rows.filter(x=>!onlyUnset||!phasesOf(x.d).length).map(x=>({key:rid(x.d),name:x.d.name,phase:x.ph.join(","),by:reviewer}));
  if(!list.length){ toast("ไม่มีรายการให้จัด"); return; } const prev={}; list.forEach(r=>{ prev[r.key]=reviews[r.key]; reviews[r.key]=Object.assign({},reviews[r.key],{phase:r.phase}); }); render(); logEv("ai-apply",(onlyUnset?"unset ":"all ")+list.length);
  api("setPhases",[list]).then(()=>{ toast(`บันทึกแผน AI ให้ ${list.length} คนแล้ว`); PLAN_MODE="manual"; $("#plan-seg").querySelector('[data-m="manual"]').click(); }).catch(err=>{ Object.assign(reviews,prev); render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); }
function togglePhase(d,p){ if(!reviewer){ askName(()=>togglePhase(d,p)); return; } const id=rid(d); const cur=phasesOf(d); const next=cur.includes(p)&&cur.length===1?[]:[p]; /* 1 คน = 1 ระยะ */ const prev=reviews[id];
  reviews[id]=Object.assign({},prev,{phase:next.join(",")}); render(); logEv("phase",d.name+" → "+(next.join(",")||"-"));
  api("setPhase",[{key:id,name:d.name,phase:next.join(","),by:reviewer}]).then(()=>toast(`${d.name}: ระยะ ${next.join(", ")||"—"}`)).catch(err=>{ reviews[id]=prev; render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); }
/* ===== KOL card ===== */
/* ===== schedule board: drag KOL → day ===== */
let SC_SEL=null;
function renderSched(all){ const el=$("#sc"); if(!el||TAB!=="sched") return;
  const ev={}; tlEvents().forEach(e=>ev[e.d]=e.t);
  const SUG={}; try{ autoDates(all).forEach(r=>{ SUG[r.key]=r.dates.split(",").map(Number).filter(Boolean); }); }catch(e){}
  const tot={}; all.forEach(d=>datesOf(d).concat(nanoDatesOf(d)).forEach(x=>{ tot[x]=tot[x]||{n:0,r:0}; tot[x].n++; tot[x].r+=(d.f||0); }));
  let h=`<div class="corner">KOL · ${all.length} คน</div>`+TL_DAYS.map(x=>{ const dow=new Date(2026,10,x).getDay(); return `<div class="hd ph${tlPhase(x)}${dow===0||dow===6?" we":""}">${x}<small>${["อา","จ","อ","พ","พฤ","ศ","ส"][dow]}</small>${ev[x]?`<span class="ev" title="${esc(ev[x])}">${esc(ev[x])}</span>`:""}</div>`; }).join("");
  const maxN=Math.max(1,...Object.values(tot).map(t=>t.n));
  h+=`<div class="totl">โพสต์/วัน<br>reach/วัน<br><span style="font-size:9px">แถบ = แนะนำ</span></div>`+TL_DAYS.map(x=>{ const t=tot[x]||{n:0,r:0}; const w=TL_W[x]||1; return `<div class="tot${t.n?(w>=4&&t.n<2?" lo":t.n>=4?" hi":""):" lo"}" title="แนะนำความเข้ม ${w}/5">${t.n||"–"}<small>${t.r?fmtN(t.r):""}</small><span class="rec"><i style="width:${w*20}%"></i></span></div>`; }).join("");
  const groups=[[1,"ระยะ 1 · เปิดตัว",PHASES[0].c],[2,"ระยะ 2 · ตัดสินใจเดินทาง",PHASES[1].c],[3,"ระยะ 3 · ระหว่างงาน",PHASES[2].c],[0,"ยังไม่ได้จัดระยะ","#c9c9ce"]];
  const used=new Set();
  groups.forEach(([p,label,c])=>{ const list=all.filter(d=>{ if(used.has(d.key)) return false; const ph=phasesOf(d); const ok=p?ph[0]===String(p):!ph.length; if(ok) used.add(d.key); return ok; }).sort((a,b)=>(b.f||0)-(a.f||0)); if(!list.length) return;
    h+=`<div class="grp" style="--ph:${c}">${label} · ${list.length} คน</div>`;
    list.forEach(d=>{ const ds=datesOf(d), ph=phasesOf(d); const src=avSrc(d); const ini=iniOf(d);
      h+=`<div class="who${SC_SEL===d.key?" sel":""}" draggable="true" data-k="${esc(d.key)}" title="ลากไปวางในช่องวัน หรือแตะเพื่อเลือก">${src?`<div class="av"><img src="${src}" alt=""></div>`:`<div class="av av-txt">${ini}</div>`}<div style="min-width:0"><div class="nm">${esc(d.name)}</div><div class="f">${fmtN(d.f)}${ph.length?` · ระยะ ${ph.join(",")}`:""}</div></div><span class="n">${ds.length?ds.length+" โพสต์":""}</span></div>`;
      TL_DAYS.forEach(x=>{ const dow=new Date(2026,10,x).getDay(); const inPh=ph.length?ph.includes(String(tlPhase(x))):false; const has=ds.includes(x);
        const sug=!ds.length&&(SUG[rid(d)]||[]).includes(x);
        h+=`<div class="cell${dow===0||dow===6?" we":""}${inPh&&!has?" rec":""}" data-k="${esc(d.key)}" data-d="${x}" style="--ph:${c}">${has?`<div class="post" draggable="true" data-k="${esc(d.key)}" data-d="${x}" title="${esc(d.name)} · ${x} พ.ย. — กดเพื่อดู/แก้แนวคอนเทนต์" style="--ph:${c}">${src?`<img src="${src}" alt="">`:""}<span class="st st-${postOf(d,x).status}"></span></div>`:sug?`<div class="post sug" data-sug="1" title="MIDI แนะนำ ${x} พ.ย. — กดเพื่อยืนยัน หรือลากรูปไปวันอื่น" style="--ph:${c}">${src?`<img src="${src}" alt="">`:""}</div>`:""}</div>`; }); }); });
  // Nano Week: แถวโพสต์ที่ 2 ของ Nano 15 คน — วางได้เฉพาะ 13–19
  if(NWP.pick.length||NWP.short){ const c=NW.c; h+=`<div class="grp nw" style="--ph:${c}">✦ ${NW.title} · โพสต์ที่ 2 ของ Nano · ${NW_DAYS[0]}–${NW_DAYS[NW_DAYS.length-1]} พ.ย. (7 วันก่อนงาน) · ${NWP.pick.length}/${NW.n} คน${NWP.short?` · ขาด ${NWP.short} คน`:""}</div>`;
    NWP.pick.forEach(d=>{ const nd=nanoDatesOf(d), ds=datesOf(d), src=avSrc(d), a=NWP.angle[d.key];
      h+=`<div class="who nw${SC_SEL==="n:"+d.key?" sel":""}" draggable="true" data-k="${esc(d.key)}" data-n="1" title="ลากไปวางวันที่ 13–19 หรือแตะเพื่อเลือก">${src?`<div class="av"><img src="${src}" alt=""></div>`:`<div class="av av-txt">${iniOf(d)}</div>`}<div style="min-width:0"><div class="nm">${esc(d.name)}</div><div class="f">${fmtN(d.f)} · ${esc(a?a.t:"")}</div></div><span class="n">${nd.length?"โพสต์ 2":""}</span></div>`;
      TL_DAYS.forEach(x=>{ const dow=new Date(2026,10,x).getDay(); const inW=x>=NW.from&&x<=NW.to; const has=nd.includes(x); const sug=!nd.length&&NWP.sug[d.key]===x; const first=ds.includes(x);
        h+=`<div class="cell nwc${dow===0||dow===6?" we":""}${inW?(has?"":" rec"):" off"}" data-k="${esc(d.key)}" data-d="${x}" data-n="1" style="--ph:${c}">${has?`<div class="post nw" draggable="true" data-k="${esc(d.key)}" data-d="${x}" data-n="1" title="${esc(d.name)} · ${x} พ.ย. · Nano Week — กดเพื่อดู/แก้แนวคอนเทนต์" style="--ph:${c}">${src?`<img src="${src}" alt="">`:""}<span class="st st-${nPostOf(d,x).status}"></span></div>`:sug?`<div class="post sug nw" data-sug="1" title="MIDI แนะนำ ${x} พ.ย. — กดเพื่อยืนยัน" style="--ph:${c}">${src?`<img src="${src}" alt="">`:""}</div>`:first?`<span class="p1" title="โพสต์แรก ${x} พ.ย.">1</span>`:""}</div>`; }); });
    for(let i=0;i<NWP.short;i++){ h+=`<div class="who nw empty"><div class="av av-txt">+</div><div style="min-width:0"><div class="nm">รอเติม Nano</div><div class="f">ต่ำกว่า 10K</div></div></div>`+TL_DAYS.map(x=>`<div class="cell nwc${x>=NW.from&&x<=NW.to?"":" off"}"></div>`).join(""); } }
  el.innerHTML=h;
  const multi=all.filter(d=>datesOf(d).length>1).length, close=NWP.pick.filter(d=>nanoDatesOf(d).some(n=>datesOf(d).some(o=>Math.abs(o-n)<NW_GAP))).length, withDates=all.filter(d=>datesOf(d).length).length, posts=Object.values(tot).reduce((s,t)=>s+t.n,0), nposts=NWP.pick.filter(d=>nanoDatesOf(d).length).length;
  $("#sc-sum").textContent=(multi?`⚠ มี ${multi} คนลงเกิน 1 โพสต์ (กติกา: 1 คน 1 โพสต์ ยกเว้น Nano Week) — กด "ใช้วันที่ MIDI วางไว้" ให้จัดเหลือคนละวัน หรือกดรูปแล้ว "เอาออกจากวันนี้" · `:"")+(close?`⚠ Nano ${close} คน โพสต์ 2 ครั้งห่างกันไม่ถึง ${NW_GAP} วัน · `:"")+`กำหนดวันแล้ว ${withDates}/${all.length} คน · รวม ${posts} โพสต์ (Nano Week ${nposts}/${NWP.pick.length}) · รูปจาง ๆ เส้นประ = วันที่ MIDI แนะนำ (กดเพื่อยืนยัน หรือลากไปวันอื่น) · ขีดสีใต้ช่อง = วันในระยะของคนนั้น`;
  // drag & drop
  let drag=null;
  el.querySelectorAll(".who[data-k],.post[data-k]").forEach(n=>{ n.addEventListener("dragstart",e=>{ drag={k:n.dataset.k,from:n.dataset.d?+n.dataset.d:null,n:!!n.dataset.n}; e.dataTransfer.effectAllowed="move"; try{ e.dataTransfer.setData("text/plain",n.dataset.k); }catch(_){} n.classList.add("ghost"); }); n.addEventListener("dragend",()=>n.classList.remove("ghost")); });
  el.querySelectorAll(".cell").forEach(c=>{ const okDrop=()=>drag&&drag.k===c.dataset.k&&drag.n===!!c.dataset.n&&(!c.dataset.n||!c.classList.contains("off"));
    c.addEventListener("dragover",e=>{ if(okDrop()){ e.preventDefault(); c.classList.add("over"); } }); c.addEventListener("dragleave",()=>c.classList.remove("over"));
    c.addEventListener("drop",e=>{ e.preventDefault(); c.classList.remove("over"); if(!okDrop()) return; const d=data.find(x=>x.key===c.dataset.k); const day=+c.dataset.d; if(drag.n){ setNanoDates(d,[day]); drag=null; return; } setDates(d,[day]); drag=null; /* 1 คน = 1 โพสต์ */ });
    c.addEventListener("click",e=>{ if(!c.dataset.k) return; const pst=e.target.closest(".post"); if(c.dataset.n){ const d=data.find(x=>x.key===c.dataset.k); if(pst&&pst.dataset.sug){ setNanoDates(d,[+c.dataset.d]); return; } if(pst){ openPost(d,+c.dataset.d,true); return; } if(SC_SEL==="n:"+c.dataset.k&&!c.classList.contains("off")) setNanoDates(d,[+c.dataset.d]); return; } if(pst&&pst.dataset.sug){ const d=data.find(x=>x.key===c.dataset.k); setDates(d,[+c.dataset.d]); return; } if(pst){ const d=data.find(x=>x.key===c.dataset.k); openPost(d,+c.dataset.d); return; } if(SC_SEL===c.dataset.k){ const d=data.find(x=>x.key===c.dataset.k); if(!datesOf(d).includes(+c.dataset.d)) setDates(d,[+c.dataset.d]); } }); });
  renderPostList(all);
  el.querySelectorAll(".who[data-k]").forEach(w=>w.addEventListener("click",()=>{ const sk=(w.dataset.n?"n:":"")+w.dataset.k; SC_SEL=SC_SEL===sk?null:sk; el.querySelectorAll(".who[data-k]").forEach(x=>x.classList.toggle("sel",(x.dataset.n?"n:":"")+x.dataset.k===SC_SEL)); if(SC_SEL) toast("แตะช่องวันเพื่อวาง "+(data.find(x=>x.key===w.dataset.k)||{}).name+(w.dataset.n?" (Nano Week 13–19)":"")); }));
}
/* ===== แนวคอนเทนต์ที่ MIDI ร่างให้ต่อโพสต์ ===== */
function briefFor(d,day){ const p=tlPhase(day), txt=d.name+" "+d.cat, f=d.f||0; const local=LOCAL_RE.test(txt), travel=/ท่องเที่ยว|เที่ยว|travel|ทริป/i.test(d.cat||d.group), food=/กิน|อาหาร|อร่อย|food|ร้าน/i.test(d.cat), cafe=/คาเฟ่|cafe/i.test(d.cat), hotel=/ที่พัก|โรงแรม|hotel/i.test(d.cat), comm=/คอมมูนิตี้|community/i.test(d.cat), street=/แฟชั่น|fashion|สตรีท|street|เต้น|dance|ศิลปะ|art/i.test(txt);
  const cta="ปิดท้าย: วัน 20–29 พ.ย. + ชี้ไป เว็บอวดเมืองโคราช + LINE KORAT POINT รับสิทธิ์ (Early Bird / Korat City Reward) + ลิงก์/QR ของตัวเอง";
  let fmt=p===1?FORMATS[0]:p===2?FORMATS[1]:FORMATS[2], b="";
  if(p===1){ if(d.artist) b=day===SIAM()?`คลิป 30–60 วิ จากงานบุกสยาม (ลาน Block i) "เจอกันโคราช 20–29 พ.ย." เล่า 3 ประสบการณ์ K-STREET / K-SOUNDER / K-EXPO ชวนแฟนคลับจองวัน`:`คลิป 30–60 วิ "SAVE THE DATE 20–29 พ.ย. มาเจอกันที่โคราช" พูด Key message ของแบรนด์ + ชวนแฟนคลับมาเจอ (ไอเดียศิลปินคิดเอง ตาม SOW)`;
    else if(local) b=`"ของดีโคราชที่คนต่างจังหวัดยังไม่รู้" 1 อย่าง + บอกว่าปลายเดือนนี้มีเทศกาล 20–29 พ.ย. ชวนเพื่อนต่างจังหวัดจองวันมา`;
    else if(travel||cafe) b=`นับถอยหลัง "อีก ${Math.max(1,20-day)} วัน เจอกันโคราช" แท็กเพื่อน 3 คนชวนจองวัน + โชว์ 1 สิ่งที่อยากไปทำในงาน`;
    else b=`แนะนำเทศกาลอวดเมืองโคราช 20–29 พ.ย. ในสไตล์ช่องตัวเอง + ชวนผู้ติดตามจองวันไว้`; }
  else if(p===2){ if(travel) b=`Vlog "โคราชหนึ่งวัน" เลือก 4 จุดจาก 4 Pillars (งานออกแบบ → Local Food → Street Art → Creative Space) จบด้วยแผนที่ตามรอย + "สัปดาห์หน้ามาเจอกันที่งาน"`;
    else if(hotel) b=`ที่พัก + ที่จอดรถ + วิธีเดินทางเข้าเมือง (เส้นทาง Caravan) + แพ็กเกจ ททท. ไทยเที่ยวไทยพลัส คูปอง 2,000 — ตัดข้ออ้าง "ไปยังไง พักไหน"`;
    else if(cafe) b=`คาเฟ่/Creative Space 2–3 แห่งใกล้จุดจัดงาน เป็นจุดเช็กอินก่อนเข้างาน + นัดเพื่อน "เสาร์นี้ไปโคราช"`;
    else if(comm) b=`Line-up กิจกรรมแยกสาย (เต้น/เพลง/ช้อป/กิน) + แผนที่ 7 จุดในเมือง ให้คนเลือกวันที่ตรงกับตัวเอง`;
    else if(d.artist) b=`Artist story / นับถอยหลังกับแฟนคลับ "อีก ${Math.max(1,20-day)} วัน" + ชวนมาเจอในงาน`;
    else if(food) b=`Street Food โคราชที่ต้องมากิน 3 ร้าน + บอกว่าร้านเหล่านี้มาออกบูธในงาน ชวนวางแผนมากินวันเสาร์`;
    else b=`แนะนำไฮไลต์งาน 1 อย่างที่ตรงกับช่องตัวเอง + ข้อมูลเดินทาง/ที่พัก ให้คนตัดสินใจมา`; }
  else { if(day<=22) b=street?`ไลฟ์/คลิปสั้นจาก K-Street & K-Sounder เปิดเมือง (Dance Competition / Painting Show) "คืนนี้มีอะไร" + พิกัด + ชวนมาสุดสัปดาห์นี้`:`คลิปบรรยากาศเปิดเมือง 20–22 + Street Food "กินของใหม่ ใส่ของเท่" จบด้วยพิกัดบูธ + ชวนมาเสาร์-อาทิตย์นี้`;
    else if(day<=26) b=local||food?`เช็กอิน 1 ใน 7 จุดในเมืองช่วงเย็น + รีวิวร้าน/บูธ Street Food "กินของใหม่ ใส่ของเท่" ให้เจ้าของเล่า 1 ประโยค จบด้วยพิกัดจริง + "สุดสัปดาห์ 27–29 งานใหญ่"`:`Highlight รายวันจาก 7 จุดในเมือง + ชวนมาวันเปิดงานทางการ 27 พ.ย. (K-BATx · รอบชิง · Jennifer Kim)`;
    else b=d.artist||f>=3e5?`ไลฟ์/คลิปวันเปิดงานทางการ 27 พ.ย. — K-BATx Expo · K-Battle รอบชิง · Jennifer Kim × Orchestra ชวนคนที่ยังไม่มา "มาวันสุดท้ายยังทัน"`:`Highlight สุดสัปดาห์ปิดงาน + รีวิวบูธ/ร้านที่ชอบ + QR แลกสิทธิ์หน้างาน ชวนคนใกล้โคราชมา 28–29`;
    if(day>=27&&!d.artist&&f<3e5) fmt=FORMATS[0]; }
  const prev=day>=20?[...datesOf(d),...nanoDatesOf(d)].filter(x=>x<day).sort((a,b)=>b-a)[0]:0;
  if(prev) b=`ต่อเรื่องจากคลิปที่แล้ว (${prev} พ.ย.): เปิดด้วยภาพ/ประโยคจากคลิปก่อน "จากคลิปที่แล้วที่ชวนไว้ วันนี้มางานจริงแล้ว" แล้วพาดูของจริงในงาน ใช้โทนเดียวกับคลิปก่อนตลอดคลิป\n`+b;
  return {format:fmt,brief:b+"\n"+cta+"\n"+HASHTAGS}; }
const postKey=(d,day)=>rid(d)+"_"+day;
const postOf=(d,day)=>{ const p=POSTS[postKey(d,day)]; if(p&&(p.brief||p.format)) return Object.assign({sug:false},p); const b=briefFor(d,day); return {format:b.format,brief:b.brief,status:"plan",link:"",sug:true}; };
function openPost(d,day,isN){ const p=isN?nPostOf(d,day):postOf(d,day), ph=tlPhase(day), c=isN?NW.c:PHASES[ph-1].c, dow=["อา","จ","อ","พ","พฤ","ศ","ส"][new Date(2026,10,day).getDay()];
  $("#pcard").innerHTML=`<button class="kc-x" type="button" id="pc-x" aria-label="ปิด">×</button><div class="pc-top" style="--ph:${c}">${avatarEl(d)}<div><h3>${esc(d.name)}</h3><div class="d">${fmtN(d.f)} · ${esc(d.cat||"—")}<br>${isN?`✦ ${NW.title} · โพสต์ที่ 2 (ซ้อนในระยะ 2)`:`ระยะ ${ph} · ${esc(PHASES[ph-1].title)}`}</div></div><div class="day"><b>${day}</b><small>พ.ย. · ${dow}</small></div></div>
  <div class="pc-bd"><div class="pc-row"><label>รูปแบบ</label><select id="pc-fmt">${FORMATS.map(f=>`<option${f===p.format?" selected":""}>${esc(f)}</option>`).join("")}</select></div>
  <div class="pc-row"><label>แนวคอนเทนต์</label><div><textarea id="pc-brief">${esc(p.brief)}</textarea><div class="pc-hint">${p.sug?`<b>MIDI ร่างให้</b> ตามระยะ/สายของช่อง — แก้ได้เลย`:`แก้ล่าสุดโดย ${esc(p.by||"-")}`} · กด "ใช้ร่างของ MIDI" เพื่อคืนค่าเริ่มต้น</div></div></div>
  <div class="pc-row"><label>สถานะ</label><select id="pc-st">${STATUS.map(([k,l])=>`<option value="${k}"${k===p.status?" selected":""}>${l}</option>`).join("")}</select></div>
  <div class="pc-row"><label>ลิงก์โพสต์</label><input id="pc-link" type="url" placeholder="วางลิงก์เมื่อโพสต์แล้ว" value="${esc(p.link||"")}"></div>
  <div class="pc-acts"><div class="r"><button class="btn danger" type="button" id="pc-del">เอาออกจากวันนี้</button><button class="btn" type="button" id="pc-reset">ใช้ร่างของ MIDI</button></div><div class="r"><button class="btn" type="button" id="pc-cancel">ยกเลิก</button><button class="btn primary" type="button" id="pc-save">บันทึก</button></div></div></div>`;
  $("#pmodal").hidden=false; const close=()=>{ $("#pmodal").hidden=true; }; $("#pc-x").onclick=close; $("#pc-cancel").onclick=close;
  $("#pc-reset").onclick=()=>{ const b=isN?nanoBriefFor(d,day):briefFor(d,day); $("#pc-brief").value=b.brief; $("#pc-fmt").value=b.format; };
  $("#pc-del").onclick=()=>{ close(); if(isN) setNanoDates(d,nanoDatesOf(d).filter(x=>x!==day)); else setDates(d,datesOf(d).filter(x=>x!==day)); };
  $("#pc-save").onclick=()=>{ if(!reviewer){ askName(()=>$("#pc-save").click()); return; } const rec={key:isN?nPostKey(d,day):postKey(d,day),kol:rid(d),name:d.name,day,format:$("#pc-fmt").value,brief:$("#pc-brief").value.trim(),status:$("#pc-st").value,link:$("#pc-link").value.trim(),by:reviewer}; const prev=POSTS[rec.key]; POSTS[rec.key]=rec; close(); render(); logEv("post",d.name+" "+(isN?"n":"")+day);
    api("setPost",[rec]).then(()=>toast(`บันทึกแนวคอนเทนต์ ${d.name} · ${day} พ.ย.${isN?" (Nano Week)":""}`)).catch(err=>{ if(prev) POSTS[rec.key]=prev; else delete POSTS[rec.key]; render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); }; logEv("post-open",d.name+" "+day); }
$("#pmodal").addEventListener("click",e=>{ if(e.target.id==="pmodal") $("#pmodal").hidden=true; });
function renderPostList(all){ const el=$("#plist"); if(!el) return; const items=[]; all.forEach(d=>{ datesOf(d).forEach(day=>items.push({d,day,p:postOf(d,day)})); nanoDatesOf(d).forEach(day=>items.push({d,day,p:nPostOf(d,day),n:true})); }); items.sort((a,b)=>a.day-b.day||(b.d.f||0)-(a.d.f||0));
  if(!items.length){ el.innerHTML=`<div class="empty">ยังไม่มีโพสต์ในตาราง — กดรูปจาง ๆ ที่ MIDI แนะนำ หรือ "ใช้วันที่ MIDI วางไว้"</div>`; return; }
  let last=0; el.innerHTML=items.map(({d,day,p,n})=>{ const ph=tlPhase(day), c=n?NW.c:PHASES[ph-1].c; const head=last!==ph?`<div class="gh">ระยะ ${ph} · ${esc(PHASES[ph-1].title)} · ${esc(PHASES[ph-1].d.split(" ·")[0])}</div>`:""; last=ph; const st=STATUS.find(x=>x[0]===p.status)||STATUS[0];
    return head+`<div class="pl2${n?" nw":""}" data-k="${esc(d.key)}" data-d="${day}"${n?` data-n="1"`:""} style="--ph:${c}"><div class="dy">${day}<small>พ.ย.</small></div>${avatarEl(d)}<div style="min-width:0"><div class="nm">${esc(d.name)}</div><div class="fm">${n?`<span class="nwb">✦ Nano Week · โพสต์ 2</span> `:""}${esc(p.format)}</div></div><div class="br${p.sug?" sug":""}">${esc(p.brief.split("\n")[0])}</div><div class="stt st-${p.status}">${st[1]}</div></div>`; }).join("");
  el.querySelectorAll(".pl2").forEach(r=>r.onclick=()=>{ const d=data.find(x=>x.key===r.dataset.k); if(d) openPost(d,+r.dataset.d,!!r.dataset.n); }); }
function setDates(d,ds){ if(!reviewer){ askName(()=>setDates(d,ds)); return; } ds=[...new Set(ds)].sort((a,b)=>a-b); const id=rid(d); const prev=reviews[id]; const s=rawDates(ds,nanoDatesOf(d)); reviews[id]=Object.assign({},prev,{dates:s}); render(); logEv("dates",d.name+" → "+(ds.join(",")||"-"));
  api("setDates",[{key:id,name:d.name,dates:s,by:reviewer}]).then(()=>toast(`${d.name}: ${ds.length?ds.map(x=>x+" พ.ย.").join(", "):"ไม่มีวัน"}`)).catch(err=>{ reviews[id]=prev; render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); }
/* MIDI วางวันให้: ใส่วันตามระยะ + ช่วงที่แนะนำ กระจายไม่ให้วันเดียวแน่น */
function autoDates(all){ const load={}; all.forEach(d=>datesOf(d).forEach(x=>load[x]=(load[x]||0)+1)); const out=[]; const AIP=aiPlan(all).pick;
  const pickDay=(days)=>{ let best=days[0], bl=Infinity; days.forEach(x=>{ const l=(load[x]||0)-(TL_W[x]||1)*0.5; if(l<bl){ bl=l; best=x; } }); load[best]=(load[best]||0)+1; return best; };
  // คนที่มีเกิน 1 วัน (ข้อมูลเก่า) → เหลือวันเดียว: วันที่อยู่ในระยะของคนนั้นก่อน ไม่งั้นวันแรก
  all.filter(d=>datesOf(d).length>1).forEach(d=>{ const ds=datesOf(d), p0=+(phasesOf(d)[0]||0); const keep=ds.find(x=>tlPhase(x)===p0)||ds[0]; out.push({key:rid(d),name:d.name,dates:rawDates([keep],nanoDatesOf(d)),by:reviewer}); });
  all.filter(d=>!datesOf(d).length).sort((a,b)=>(b.f||0)-(a.f||0)).forEach(d=>{ let ph=phasesOf(d); if(!ph.length&&AIP[d.key]) ph=AIP[d.key].ph; const ds=[]; const txt=d.name+" "+d.cat; const f=d.f||0;
    const p0=ph[0]||"";
    if(p0==="1") ds.push(d.artist||f>=1e6?SIAM():pickDay([6,7,9,10,11,12]));
    else if(p0==="2") ds.push(pickDay([15,16,17,18,19,13,14]));
    else if(p0==="3") ds.push(d.artist||f>=3e5?pickDay([27,28,29]):/แฟชั่น|fashion|สตรีท|street|เต้น|dance|ศิลปะ|art/i.test(txt)?pickDay([20,21,22]):pickDay([23,24,25,26,21,22]));
    else ds.push(pickDay([15,16,17,18,19,20,21,22]));
    out.push({key:rid(d),name:d.name,dates:rawDates([...new Set(ds)],nanoDatesOf(d)),by:reviewer}); });
  return out; }
/* ===== Nano Week: Nano 15 คน โพสต์ที่ 2 ช่วง 7 วันก่อนงาน (13–19 พ.ย.) แนวใหม่ไม่ซ้ำโพสต์แรก =====
   เก็บในคอลัมน์วันโพสต์เดิมเป็น "n16" (หน้าเก่า/หลังบ้านไม่ต้องแก้ — datesOf อ่านเฉพาะตัวเลข) · แนวคอนเทนต์ key = rid_n16 */
const NW_DAYS=TL_DAYS.filter(x=>x>=NW.from&&x<=NW.to);
const NW_W={13:2,14:3,15:3,16:2,17:2,18:3,19:3};
const nanoDatesOf=d=>{ const r=reviews[rid(d)]; return String(r&&r.dates||"").split(",").map(s=>s.trim()).filter(s=>/^n\d+$/.test(s)).map(s=>+s.slice(1)).filter(n=>n>=NW.from&&n<=NW.to); };
const rawDates=(main,nano)=>[...new Set(main)].sort((a,b)=>a-b).map(String).concat([...new Set(nano||[])].sort((a,b)=>a-b).map(x=>"n"+x)).join(",");
const NW_ANGLES=[
  {k:"friends",t:"นัดแก๊งเพื่อน",fmt:FORMATS[0],b:()=>`คลิป "นัดแก๊งไปโคราช" แท็กเพื่อน 3 คน โหวตกันว่าไปเสาร์ 21 หรือ 28 พ.ย. + บอก 1 อย่างที่ต้องทำด้วยกันในงาน`},
  {k:"outfit",t:"แต่งตัวไปงาน",fmt:FORMATS[0],b:()=>`"ลุคไป K-Street" แต่งตัว 1 ลุค + ของที่ควรพก (รองเท้าเดินสบาย พาวเวอร์แบงก์ QR จ่ายเงิน) คอนเซปต์ "กินของใหม่ ใส่ของเท่"`},
  {k:"shortcut",t:"ทางลัดคนโคราช",fmt:FORMATS[0],b:()=>`คนโคราชบอกต่อ 3 ข้อที่คนต่างถิ่นไม่รู้: จอดรถตรงไหน เดินเข้างานทางไหน ช่วงเวลาไหนคนน้อย`},
  {k:"eat",t:"กินก่อนเข้างาน",fmt:FORMATS[0],b:()=>`ร้านเด็ดใกล้จุดจัดงาน 2 ร้าน "กินก่อน/หลังเข้างาน" เมนูเด็ดร้านละ 1 อย่าง + เวลาเปิดปิด`},
  {k:"sneak",t:"แอบส่องก่อนงาน",fmt:FORMATS[4],b:day=>`ไปส่องพื้นที่จริงก่อนงาน เห็นเวที/ป้าย/บูธกำลังตั้ง "อีก ${Math.max(1,20-day)} วันเปิดเมือง" เล่าแบบเรียลไทม์`},
  {k:"qa",t:"ตอบคำถามที่คนถามบ่อย",fmt:FORMATS[0],b:()=>`ตอบ 5 คำถามจากคอมเมนต์จริง: งานกี่โมง · เข้าฟรีไหม · ไปยังไง · พาเด็ก/ผู้สูงอายุได้ไหม · ฝนตกทำไง`},
  {k:"budget",t:"เที่ยวงานงบ 500",fmt:FORMATS[3],b:()=>`แผน 1 วันในงาน งบ 500 บาท: กินอะไร ซื้ออะไร เช็กอินจุดไหน — สรุปเป็นแคโรเซลให้คนกดเซฟ`},
  {k:"reward",t:"สอนรับสิทธิ์ KORAT POINT",fmt:FORMATS[0],b:()=>`สอนสมัคร LINE KORAT POINT ใน 30 วิ (หรือลงทะเบียนผ่านเว็บอวดเมืองโคราช) + เช็กอิน 7 จุดสะสมแต้มรับ Korat City Reward "สมัครไว้ก่อนวันงาน"`}];
/* แนวที่ใกล้กับโพสต์แรกของคนนั้น → ห้ามใช้ซ้ำ (อิงร่างใน briefFor) */
function nwAvoid(d){ const s=new Set(), txt=d.name+" "+d.cat; const local=LOCAL_RE.test(txt), travel=/ท่องเที่ยว|เที่ยว|travel|ทริป/i.test(d.cat||d.group), food=/กิน|อาหาร|อร่อย|food|ร้าน/i.test(d.cat), cafe=/คาเฟ่|cafe/i.test(d.cat), hotel=/ที่พัก|โรงแรม|hotel/i.test(d.cat), comm=/คอมมูนิตี้|community/i.test(d.cat), street=/แฟชั่น|fashion|สตรีท|street|เต้น|dance|ศิลปะ|art/i.test(txt);
  datesOf(d).forEach(day=>{ const p=tlPhase(day);
    if(p===1){ if(!local&&(travel||cafe)) s.add("friends"); }
    else if(p===2){ if(travel) ["budget","shortcut"].forEach(k=>s.add(k)); else if(hotel) s.add("shortcut"); else if(cafe) ["eat","friends"].forEach(k=>s.add(k)); else if(comm) s.add("reward"); else if(food) s.add("eat"); else s.add("shortcut"); }
    else { if(day<=22){ if(street) s.add("outfit"); else s.add("eat"); } else if(day<=26){ s.add("reward"); if(local||food) s.add("eat"); } else s.add("reward"); } });
  return s; }
function nwFit(d,k){ const t=d.name+" "+d.cat; const m={eat:/กิน|อาหาร|อร่อย|food|ร้าน|restaurant/i,budget:/เที่ยว|travel|ช๊อป|ช้อป/i,friends:/เที่ยว|travel|คาเฟ่|cafe/i,outfit:/lifestyle|beauty|แฟชั่น|fashion/i,shortcut:/โคราช|korat|เมืองย่า/i,sneak:/โคราช|korat|เมืองย่า/i,qa:/รีวิว|review/i,reward:/lifestyle|รีวิว/i}; return m[k]&&m[k].test(t)?2:0; }
function nanoPlan(all){ const elig=all.filter(d=>d.tier==="nano"&&!d.artist);
  const pr=d=>(nanoDatesOf(d).length?4:0)+(torTier(d)==="nano"?2:0)+(LOCAL_RE.test(d.name+" "+d.cat)?1:0);
  const nano=[...elig].sort((a,b)=>pr(b)-pr(a)||(b.f||0)-(a.f||0)).slice(0,NW.n);
  // Nano ไม่พอ 15 → เติมด้วย Micro ที่ผู้ติดตามน้อยที่สุด (คนที่มีวัน Nano Week อยู่แล้วมาก่อน)
  const fill=all.filter(d=>d.tier==="micro"&&!d.artist).sort((a,b)=>(nanoDatesOf(b).length?1:0)-(nanoDatesOf(a).length?1:0)||(a.f||0)-(b.f||0)).slice(0,Math.max(0,NW.n-nano.length));
  const pick=[...nano,...fill].sort((a,b)=>(b.f||0)-(a.f||0));
  const use={}, angle={}, cap=Math.ceil(NW.n/NW_ANGLES.length);
  pick.forEach(d=>{ const av=nwAvoid(d); const ok=NW_ANGLES.filter(a=>!av.has(a.k)); const pool=(ok.filter(a=>(use[a.k]||0)<cap).length?ok.filter(a=>(use[a.k]||0)<cap):ok.length?ok:NW_ANGLES);
    const a=[...pool].sort((x,y)=>(use[x.k]||0)-(use[y.k]||0)||nwFit(d,y.k)-nwFit(d,x.k))[0]; use[a.k]=(use[a.k]||0)+1; angle[d.key]=a; });
  const load={}; all.forEach(d=>{ datesOf(d).forEach(x=>load[x]=(load[x]||0)+1); nanoDatesOf(d).forEach(x=>load[x]=(load[x]||0)+1); });
  const sug={}; pick.filter(d=>!nanoDatesOf(d).length).forEach(d=>{ const own=datesOf(d); let best=null, bl=Infinity; (NW_DAYS.filter(x=>own.every(o=>Math.abs(o-x)>=NW_GAP)).length?NW_DAYS.filter(x=>own.every(o=>Math.abs(o-x)>=NW_GAP)):NW_DAYS.filter(x=>!own.includes(x))).forEach(x=>{ const l=(load[x]||0)-NW_W[x]*1.2; if(l<bl){ bl=l; best=x; } }); if(best){ sug[d.key]=best; load[best]=(load[best]||0)+1; } });
  return {pick,angle,sug,fill:fill.map(d=>d.key),short:Math.max(0,NW.n-pick.length),elig:elig.length,reach:pick.reduce((s,d)=>s+(d.f||0),0)}; }
let NWP={pick:[],angle:{},sug:{},fill:[],short:NW.n,elig:0,reach:0};
function nanoBriefFor(d,day){ const a=NWP.angle[d.key]||NW_ANGLES[0]; const first=datesOf(d);
  const was=first.length?`ต่างจากโพสต์แรก (${first.map(x=>x+" พ.ย.").join(", ")}: ${first.map(x=>postOf(d,x).brief.split("\n")[0].slice(0,48)).join(" / ")}…)`:"โพสต์แรกยังไม่ได้กำหนดวัน — วางในตารางด้านบนด้วย";
  return {format:a.fmt,brief:`[Nano Week · ${a.t}] ${a.b(day)}\nปิดท้าย: เปิดงาน 20 พ.ย. อีก ${Math.max(1,20-day)} วัน + ชี้ไป เว็บอวดเมืองโคราช + LINE KORAT POINT รับสิทธิ์ + ลิงก์/QR ของตัวเอง\n${HASHTAGS}\n— ${was}`}; }
const nPostKey=(d,day)=>rid(d)+"_n"+day;
const nPostOf=(d,day)=>{ const p=POSTS[nPostKey(d,day)]; if(p&&(p.brief||p.format)) return Object.assign({sug:false},p); const b=nanoBriefFor(d,day); return {format:b.format,brief:b.brief,status:"plan",link:"",sug:true}; };
function setNanoDates(d,nds){ if(!reviewer){ askName(()=>setNanoDates(d,nds)); return; } nds=[...new Set(nds)].filter(x=>x>=NW.from&&x<=NW.to); const id=rid(d); const prev=reviews[id]; const s=rawDates(datesOf(d),nds); reviews[id]=Object.assign({},prev,{dates:s}); render(); logEv("nano-dates",d.name+" → "+(nds.join(",")||"-"));
  api("setDates",[{key:id,name:d.name,dates:s,by:reviewer}]).then(()=>toast(`${d.name}: Nano Week ${nds.length?nds.map(x=>x+" พ.ย.").join(", "):"— เอาออกแล้ว"}`)).catch(err=>{ reviews[id]=prev; render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); }
function renderNanoWeek(all){ const el=$("#nwk"); if(!el) return; const P=NWP;
  const posts=P.pick.filter(d=>nanoDatesOf(d).length).length;
  const cnt={}; P.pick.forEach(d=>{ const a=P.angle[d.key]; if(a) cnt[a.k]=(cnt[a.k]||0)+1; });
  const cards=P.pick.map(d=>{ const a=P.angle[d.key]; const nd=nanoDatesOf(d); const day=nd[0]||P.sug[d.key]; const first=datesOf(d); const src=avSrc(d);
    return `<div class="nw-c" data-k="${esc(d.key)}">${src?`<img src="${src}" alt="">`:`<span class="f">${iniOf(d)}</span>`}<div><b>${esc(d.name)} <span class="sub">${fmtN(d.f)}</span>${P.fill&&P.fill.includes(d.key)?' <span class="nw-mi">Micro เติม</span>':''}</b><span class="p1">โพสต์ 1: ${first.length?first.map(x=>`${x} พ.ย. · ระยะ ${tlPhase(x)}`).join(", "):"ยังไม่กำหนดวัน"}</span><span class="p2">โพสต์ 2: ${day?`${day} พ.ย.`:"—"}${nd.length?"":" <i>(แนะนำ)</i>"} · ${esc(a?a.t:"")}</span></div></div>`; }).join("")+Array.from({length:P.short},()=>`<div class="nw-c empty"><span class="f">+</span><div><b>รอเติม Nano</b><span class="p1">ผู้ติดตามต่ำกว่า 10K</span></div></div>`).join("");
  el.innerHTML=`<div class="nw-top"><div><div class="num">ช่วงพิเศษ · ซ้อนในระยะที่ 2</div><h3>${NW.title} — Nano ${NW.n} คน โพสต์ครั้งที่ 2</h3><div class="d">${NW.d} · ทุกคนได้ 2 งาน: โพสต์แรกตามแผน 3 ระยะ + โพสต์ที่ 2 ในช่วงนี้ แนวคอนเทนต์ใหม่ ไม่ซ้ำโพสต์แรก และไม่ซ้ำกันเองเกิน ${Math.ceil(NW.n/NW_ANGLES.length)} คนต่อแนว</div></div>
    <div class="kpi"><div><b>${P.pick.length}<small>/${NW.n}</small></b>Nano</div><div><b>${posts}<small>/${P.pick.length}</small></b>วางวันแล้ว</div><div><b>+${P.pick.length}</b>โพสต์เพิ่ม</div><div><b>${fmtN(P.reach)}</b>reach เพิ่ม</div></div></div>
    ${P.short?`<div class="nw-warn">⚠ ตอนนี้มี Nano (ต่ำกว่า 10K) ในทีม ${P.elig} คน — ขาดอีก ${P.short} คนให้ครบ ${NW.n} · เพิ่มได้ที่ "+ เพิ่ม KOL ใหม่"</div>`:""}
    <div class="nw-why"><span><b>ทำไม Nano ช่วงนี้</b> คนกำลังตัดสินใจ "ไปไหม" — Nano คือเสียงเพื่อนในพื้นที่ คนเชื่อมากกว่าโฆษณา</span><span><b>ทำไมโพสต์ซ้ำ</b> ผู้ติดตามชุดเดิมเห็นงานเป็นครั้งที่ 2 ก่อนวันงาน ครบความถี่ ≥3 ครั้งเมื่อรวมกับ KOL อื่น</span><span><b>ทำไมแนวใหม่</b> โพสต์ที่ 2 ตอบข้อสงสัยที่เหลือ: ไปกับใคร ใส่อะไร จอดตรงไหน กินอะไร ได้สิทธิ์อะไร</span></div>
    <div class="nw-angles">${NW_ANGLES.map(a=>`<span class="${cnt[a.k]?"on":""}">${esc(a.t)} <b>${cnt[a.k]||0}</b></span>`).join("")}</div>
    <div class="nw-grid">${cards}</div>`;
  el.querySelectorAll(".nw-c[data-k]").forEach(c=>c.onclick=()=>{ const d=data.find(x=>x.key===c.dataset.k); if(!d) return; const nd=nanoDatesOf(d); if(nd.length) openPost(d,nd[0],true); else openCard(d); }); }
function snapshot(label){ const snap={}; data.forEach(d=>{ const r=reviews[rid(d)]; const ds=String(r&&r.dates||""); if(ds) snap[rid(d)]={name:d.name,dates:ds}; }); if(!Object.keys(snap).length) return Promise.resolve(); return api("snapshotDates",[{by:reviewer,label,snap}]).catch(()=>{}); }
$("#sc-undo").onclick=()=>{ $("#umodal").hidden=false; $("#ulist").textContent="กำลังโหลด…"; api("listSnapshots",[]).then(list=>{ if(!list||!list.length){ $("#ulist").textContent="ยังไม่มีสำเนา — ระบบจะเก็บให้เองเมื่อกดล้างหรือใช้วันที่ MIDI วางไว้"; return; }
    $("#ulist").innerHTML=list.map(x=>`<button type="button" data-id="${esc(x.id)}"><span>${esc(x.label||"สำเนา")} · ${x.n} คน</span><small>${new Date(x.at).toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"})} · ${esc(x.by||"")}</small></button>`).join("");
    $("#ulist").querySelectorAll("button").forEach(b=>b.onclick=()=>{ if(!reviewer){ askName(()=>b.click()); return; } $("#umodal").hidden=true; prog.manual=true; progStart(); api("restoreSnapshot",[{id:b.dataset.id,by:reviewer}]).then(()=>{ toast("กู้คืนแล้ว"); load(); }).catch(err=>{ progDone(); toast("กู้คืนไม่สำเร็จ: "+(err&&err.message||err)); }); }); }).catch(err=>{ $("#ulist").textContent="โหลดไม่สำเร็จ: "+(err&&err.message||err); }); };
$("#u-cancel").onclick=()=>{ $("#umodal").hidden=true; }; $("#umodal").addEventListener("click",e=>{ if(e.target.id==="umodal") $("#umodal").hidden=true; });
$("#sc-auto").onclick=async()=>{ if(!reviewer){ askName(()=>$("#sc-auto").onclick()); return; } const all=teamList([...data].sort((a,b)=>(b.f||0)-(a.f||0))).all; const list=autoDates(all);
  const tmp={}; list.forEach(r=>{ tmp[r.key]=reviews[r.key]; reviews[r.key]=Object.assign({},reviews[r.key],{dates:r.dates}); });
  all.forEach(d=>{ const m=datesOf(d), n=nanoDatesOf(d); if(!n.length||!n.some(x=>m.some(o=>Math.abs(o-x)<NW_GAP))) return; const id=rid(d); if(!(id in tmp)) tmp[id]=reviews[id]; reviews[id]=Object.assign({},reviews[id],{dates:rawDates(m,[])}); if(!list.find(x=>x.key===id)) list.push({key:id,name:d.name,dates:rawDates(m,[]),by:reviewer}); else list.find(x=>x.key===id).dates=rawDates(m,[]); }); // Nano ที่ 2 โพสต์ติดกัน → ให้หาวันใหม่
  const NP=nanoPlan(all); Object.assign(reviews,tmp); // วางวันหลักก่อน แล้วค่อยหาวัน Nano ไม่ให้ชนวันโพสต์แรก
  Object.keys(NP.sug).forEach(k=>{ const d=all.find(x=>x.key===k); if(!d) return; const id=rid(d); const r=list.find(x=>x.key===id); if(r){ const m=r.dates.split(",").filter(x=>/^\d+$/.test(x)).map(Number); r.dates=rawDates(m,[NP.sug[k]]); } else list.push({key:id,name:d.name,dates:rawDates(datesOf(d),[NP.sug[k]]),by:reviewer}); });
  if(!list.length){ toast("ทุกคนมีวันแล้ว"); return; } await snapshot("ก่อนใช้วันที่ MIDI วางไว้"); const prev={}; list.forEach(r=>{ prev[r.key]=reviews[r.key]; reviews[r.key]=Object.assign({},reviews[r.key],{dates:r.dates}); }); render(); logEv("auto-dates",list.length);
  api("setDatesMany",[list]).then(()=>toast(`วางวันให้ ${list.length} คนแล้ว — ลากขยับได้เลย`)).catch(err=>{ Object.assign(reviews,prev); render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); };
$("#sc-clear").onclick=async()=>{ if(!reviewer){ askName(()=>$("#sc-clear").onclick()); return; } if(!confirm("ล้างวันโพสต์ของทุกคน? (กู้คืนได้จากปุ่ม ↶ ย้อนกลับ)")) return; await snapshot("ก่อนล้างทั้งหมด"); const list=data.filter(d=>datesOf(d).length).map(d=>({key:rid(d),name:d.name,dates:"",by:reviewer})); list.forEach(r=>{ reviews[r.key]=Object.assign({},reviews[r.key],{dates:""}); }); render(); api("setDatesMany",[list]).then(()=>toast("ล้างแล้ว")).catch(()=>{ load(); }); };
function openCard(d){ const R=reviews[rid(d)]||{}, rv=rvOf(d), ph=phasesOf(d), t=TIERS.find(x=>x.k===d.tier); const rank=[...data].sort((a,b)=>(b.f||0)-(a.f||0)).indexOf(d)+1; const hs=histLine(d);
  $("#kcard").innerHTML=`<button class="kc-x" type="button" id="kc-x" aria-label="ปิด">×</button><div class="kc-top">${avatarEl(d)}<div><h3>${esc(d.name)}</h3><div class="ct">${esc(d.cat||"—")}</div>${codeLabel(d.code)?`<span class="badge code${codeSoft(d.code)?" soft":""}">${esc(codeLabel(d.code))}</span>`:""}${d.artist?` <span class="badge art">ARTIST</span>`:""}</div></div>
  <div class="kc-bd"><div class="kc-k"><div><div class="l">ผู้ติดตาม</div><div class="v">${fmtN(d.f)}</div></div><div><div class="l">ระดับ</div><div class="v">${t?t.n:"—"}</div></div><div><div class="l">อันดับ reach</div><div class="v">#${rank}</div></div></div>
  <div class="kc-row">สถานะ: <b>${rv==="pass"?"✓ ยืนยันแล้ว":rv==="fail"?"✗ ตัดออกจากทีม":"อยู่ในทีม (ยังไม่ได้ยืนยัน)"}</b>${R.by?` · โดย ${esc(R.by)}`:""}${R.reason?`<br>เหตุผล: ${esc(R.reason)}`:""}</div>${hs?`<div class="kc-row">ประวัติ: ${esc(hs)}</div>`:""}${d.note?`<div class="kc-row">หมายเหตุ: ${esc(d.note).slice(0,300)}</div>`:""}
  ${inTeam(d)?`<div class="kc-row">ระยะในแผน:<div class="kc-ph">${PHASES.map(p=>`<button type="button" data-p="${p.n}" class="${ph.includes(p.n)?"on":""}" style="--ph:${p.c}">ระยะ ${p.n}</button>`).join("")}</div></div>`:""}
  <div class="kc-acts">${d.url?`<a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">เปิดโปรไฟล์ ↗</a>`:""}<button class="btn${rv==="pass"?" primary":""}" type="button" id="kc-pass">✓ ยืนยัน</button><button class="btn" type="button" id="kc-fail">✗ ตัดออก</button></div></div>`;
  $("#kmodal").hidden=false; $("#kc-x").onclick=closeCard; $("#kc-pass").onclick=()=>{ closeCard(); setReview(d,rv==="pass"?"":"pass",""); }; $("#kc-fail").onclick=()=>{ closeCard(); if(rv==="fail") setReview(d,"",""); else askReason(d); };
  $("#kcard").querySelectorAll(".kc-ph button").forEach(b=>b.onclick=()=>{ togglePhase(d,b.dataset.p); setTimeout(()=>openCard(d),50); }); logEv("card",d.name); }
function closeCard(){ $("#kmodal").hidden=true; }
$("#kmodal").addEventListener("click",e=>{ if(e.target.id==="kmodal") closeCard(); });
function histLine(d){ const hs=history[rid(d)]||[]; const fails=[...new Set(hs.filter(x=>x.status==="fail").map(x=>x.by).filter(Boolean))], passes=[...new Set(hs.filter(x=>x.status==="pass").map(x=>x.by).filter(Boolean))];
  const parts=[]; if(fails.length) parts.push("ไม่ผ่าน: "+fails.join(", ")); if(passes.length) parts.push("ผ่าน: "+passes.join(", ")); return parts.join(" · "); }
/* เงื่อนไขรับงานต่อ KOL: เก็บในชีต Posts key = kc:<rid> · ไม่แตะผลผ่าน/ตัดออก */
const COND_OPTS=["คลิปพรีโปรโมตเท่านั้น","ไม่ไปหน้างาน","ไปหน้างานได้","ไลฟ์ได้","โพสต์ 1 ชิ้นเท่านั้น"];
const condOf=d=>{ const p=POSTS["kc:"+rid(d)]; if(!p||!p.brief) return null; try{ const c=JSON.parse(p.brief); return (c.t&&c.t.length)||c.x?c:null; }catch(e){ return null; } };
function condHTML(d){ const c=condOf(d); if(!c) return `<button type="button" class="kcd add" title="ระบุว่า KOL คนนี้รับงานแบบไหน">+ เงื่อนไขรับงาน</button>`;
  return `<button type="button" class="kcd" title="แก้เงื่อนไขรับงาน${c.by?" · ใส่โดย "+esc(c.by):""}">🎬 ${esc((c.t||[]).concat(c.x?[c.x]:[]).join(" · "))} <i>✎</i></button>`; }
function openCond(d){ if(!reviewer){ askName(()=>openCond(d)); return; } const c=condOf(d)||{t:[],x:""}; let m=$("#cmodal");
  if(!m){ m=document.createElement("div"); m.id="cmodal"; m.className="modal"; document.body.appendChild(m); m.addEventListener("click",e=>{ if(e.target.id==="cmodal") m.hidden=true; }); }
  const sel=new Set(c.t||[]);
  m.innerHTML=`<div class="card kcm"><h3>เงื่อนไขรับงาน · ${esc(d.name)}</h3><p class="sub">ป้ายนี้ขึ้นใต้ชื่อให้ทุกคนเห็น ไม่เปลี่ยนผลผ่าน/ตัดออก</p>
    <div class="reasons kco">${COND_OPTS.map(o=>`<button type="button" class="${sel.has(o)?"on":""}" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div>
    <input id="kc-x2" placeholder="พิมพ์เพิ่ม เช่น รับเฉพาะ TikTok" value="${esc(c.x||"")}">
    <div class="acts">${condOf(d)?`<button type="button" class="btn ghost" id="kc-clr">ลบป้าย</button>`:""}<span class="sp"></span><button type="button" class="btn" id="kc-cn">ยกเลิก</button><button type="button" class="btn primary" id="kc-ok">บันทึก</button></div></div>`;
  m.hidden=false; m.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{ const o=b.dataset.o; if(sel.has(o)) sel.delete(o); else sel.add(o); b.classList.toggle("on"); });
  const save=(t,x)=>{ m.hidden=true; const rec={key:"kc:"+rid(d),kol:rid(d),name:d.name,day:0,format:"cond",brief:(t.length||x)?JSON.stringify({t,x,by:reviewer,at:Date.now()}):"",status:"",link:"",by:reviewer}; const prev=POSTS[rec.key]; POSTS[rec.key]=rec; render(); logEv("cond",d.name+" "+t.concat(x?[x]:[]).join(","));
    api("setPost",[rec]).then(()=>toast(rec.brief?`บันทึกเงื่อนไขรับงาน ${d.name} แล้ว`:`ลบป้ายเงื่อนไข ${d.name} แล้ว`)).catch(err=>{ if(prev) POSTS[rec.key]=prev; else delete POSTS[rec.key]; render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); };
  $("#kc-cn").onclick=()=>{ m.hidden=true; }; $("#kc-ok").onclick=()=>save([...sel],$("#kc-x2").value.trim()); const cl=$("#kc-clr"); if(cl) cl.onclick=()=>save([],""); }
/* เข้าประชุม ZOOM ได้: ทีมติ๊ก เก็บในชีต Posts key = zm:<rid> · ไม่แตะผลผ่าน/ตัดออก */
const zoomRec=d=>{ const p=POSTS["zm:"+rid(d)]; if(!p||!p.brief) return null; try{ const z=JSON.parse(p.brief); return z&&z.ok?z:null; }catch(e){ return null; } };
const zoomOf=d=>!!zoomRec(d);
function zoomHTML(d){ const z=zoomRec(d); return `<button type="button" class="zmb${z?" on":""}" title="${z?"ติ๊กโดย "+esc(z.by||"")+" · กดอีกครั้งเพื่อเอาออก":"ติ๊กถ้า KOL คนนี้เข้าประชุม ZOOM ได้"}">${z?"☑":"☐"} เข้า ZOOM ได้</button>`; }
function toggleZoom(d){ if(!reviewer){ askName(()=>toggleZoom(d)); return; } const on=!zoomOf(d); const rec={key:"zm:"+rid(d),kol:rid(d),name:d.name,day:0,format:"zoom",brief:on?JSON.stringify({ok:1,by:reviewer,at:Date.now()}):"",status:"",link:"",by:reviewer}; const prev=POSTS[rec.key]; POSTS[rec.key]=rec; render(); logEv("zoom",d.name+" "+(on?"on":"off"));
  api("setPost",[rec]).then(()=>toast(on?`${d.name} · เข้า ZOOM ได้ ✓`:`เอา ${d.name} ออกจากรายชื่อ ZOOM แล้ว`)).catch(err=>{ if(prev) POSTS[rec.key]=prev; else delete POSTS[rec.key]; render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); }
function renderZoom(){ const el=$("#zoom-box"); if(!el) return; const inTeam=data.filter(d=>rvOf(d)!=="fail"), yes=[...data].filter(zoomOf).sort((a,b)=>(b.f||0)-(a.f||0));
  el.innerHTML=`<div class="zm-h"><h2>📹 เข้าประชุม ZOOM ได้</h2><div class="zm-n"><b>${yes.length}</b> คน <small>จาก ${inTeam.length} คนในทีม</small></div>${yes.length?`<button type="button" class="btn" id="zm-only">${filterRv==="zoom"?"ดูทั้งหมด":"ดูเฉพาะคนที่เข้าได้"}</button>`:""}</div>
    <div class="zm-list">${yes.length?yes.map(d=>`<span class="zm-chip${rvOf(d)==="fail"?" out":""}" title="ติ๊กโดย ${esc(zoomRec(d).by||"")}">${esc(d.name)}</span>`).join(""):`<span class="zm-empty">ยังไม่มีใครถูกติ๊ก · ทีมกด "☐ เข้า ZOOM ได้" ในแถวของ KOL ด้านล่าง</span>`}</div>`;
  const b=$("#zm-only"); if(b) b.onclick=()=>{ filterRv=filterRv==="zoom"?"":"zoom"; logEv("filter","rv:"+(filterRv||"all")); render(); }; }
function rowEl(d,rankOf,reach,max,isNew){
    const st=statusOf(d), rk=rankOf.get(d), rv=rvOf(d), R=reviews[rid(d)]||{}; const row=document.createElement("div"); row.className="row"+(st?" "+st:"")+(rv?" "+rv:"")+(isNew?" sugnew":"");
    const nm=`<a href="#" class="open-card">${esc(d.name)}</a>`;
    row.innerHTML=`<div class="rk${rk<=10?" lead":""}">${d.sug?"★":rk}</div>
      <div class="who">${avatarEl(d)}<div class="who-t"><div class="nm">${nm}${codeLabel(d.code)?`<span class="badge code${codeSoft(d.code)?" soft":""}" title="${codeSoft(d.code)?"MiDi แนะนำ":"Code: "+esc(d.code)}">${esc(codeLabel(d.code))}</span>`:""}${d.artist?`<span class="badge art">ARTIST</span>`:""}${d.sug?`<span class="badge sug" title="เพิ่มโดย ${esc(d.by)}">เพิ่มใหม่ · ${esc(d.by||"ลูกค้า")}</span>`:""}${st?`<span class="badge ${st}">${st==="new"?"NEW":"EDIT"}</span>`:""}</div><div class="ct" title="${esc(d.cat)}">${esc(d.cat||"—")}</div>${condHTML(d)}</div></div>
      <div class="trk" title="${fmtN(d.f)} ผู้ติดตาม"><div class="fill" style="width:${(widthOf(d.f,max)*100).toFixed(2)}%;background:${heat(d.f)}"></div></div>
      <div class="val">${fmtN(d.f)}<small>${d.f?Math.round(d.f/reach*1000)/10+"% ของ reach":"ไม่ระบุ"}</small></div>
      <div class="rvw"><span class="rv-lbl ${rv||"wait"}">${rv==="pass"?"✓ ยืนยัน":rv==="fail"?"✗ ตัดออก":"ในทีม"}</span><div class="rv" title="ติ๊กผลพิจารณา"><button type="button" class="pass${rv==="pass"?" on":""}" data-s="pass">✓ ผ่าน</button><button type="button" class="fail${rv==="fail"?" on":""}" data-s="fail">✗ ตัดออก</button></div>${zoomHTML(d)}${rv&&R.by?`<div class="meta" title="${esc((R.by||"")+(R.reason?" · "+R.reason:""))}"><b>${rv==="fail"?"✗":"✓"} ${esc(R.by)}</b>${R.reason?` · ${esc(R.reason)}`:""}</div>`:""}${histLine(d)?`<div class="meta" title="${esc(histLine(d))}">${esc(histLine(d))}</div>`:""}</div>`;
    row.querySelectorAll(".rv button").forEach(b=>b.onclick=()=>{ const s=rv===b.dataset.s?"":b.dataset.s; if(s==="fail") askReason(d); else setReview(d,s,""); });
    row.querySelector(".kcd").onclick=e=>{ e.preventDefault(); openCond(d); }; row.querySelector(".zmb").onclick=e=>{ e.preventDefault(); toggleZoom(d); };
    row.querySelector(".open-card").onclick=e=>{ e.preventDefault(); openCard(d); }; row.querySelector(".av").onclick=()=>openCard(d); row.querySelector(".av").style.cursor="pointer";
    return row;
}
$("#q").addEventListener("input",e=>{q=e.target.value.trim().toLowerCase();render();}); $("#q").addEventListener("change",e=>{ if(e.target.value.trim()) logEv("search",e.target.value.trim()); });
$("#ack").onclick=()=>{ baseline={}; data.forEach(d=>baseline[d.key]=d.h); try{localStorage.setItem("kol_ladder_seen",JSON.stringify(baseline));}catch(e){} render(); };
$("#who").onclick=askName;
render();

function parseGrid(grid){ return parseRows(grid.map(r=>r.map(c=>{ c=c==null?"":String(c); return /[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c; }).join(",")).join("\n")); }
function toast(msg){ const el=$("#toast"); el.textContent=msg; el.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>el.hidden=true,2600); }
function setStatus(cls,txt){ const d=$("#dot"); d.className="dot"+(cls?" "+cls:""); $("#status").textContent=txt; }
function setStamp(ms){ $("#stamp").textContent="อัปเดตล่าสุด "+new Date(ms).toLocaleTimeString("th-TH",{hour:"2-digit",minute:"2-digit"}); }
function showMsg(html){ const m=$("#msg"); m.hidden=!html; m.innerHTML=html||""; }
function showName(){ $("#who-n").textContent=reviewer||"ยังไม่ระบุชื่อ"; }
let pendingAction=null;
function askName(next){ pendingAction=typeof next==="function"?next:null; $("#name-in").value=reviewer; $("#modal").hidden=false; setTimeout(()=>$("#name-in").focus(),50); }
$("#name-cancel").onclick=()=>{ $("#modal").hidden=true; pendingAction=null; };
$("#name-ok").onclick=()=>{ const v=$("#name-in").value.trim(); if(!v){ $("#name-in").focus(); return; } reviewer=v; try{localStorage.setItem("kol_reviewer",v);}catch(e){} showName(); logEv("name",v); $("#modal").hidden=true; const a=pendingAction; pendingAction=null; if(a) a(); };
$("#name-in").addEventListener("keydown",e=>{ if(e.key==="Enter") $("#name-ok").click(); });
let rTarget=null, rSel=new Set();
function askReason(d){ if(!reviewer){ askName(()=>askReason(d)); return; } rTarget=d; rSel=new Set(); $("#r-title").textContent=`ตัด ${d.name} ออกเพราะอะไร?`; $("#r-note").value="";
  $("#r-chips").innerHTML=REASONS.map((r,i)=>`<button type="button" data-i="${i}">${esc(r)}</button>`).join("");
  $("#r-chips").querySelectorAll("button").forEach(b=>b.onclick=()=>{ const r=REASONS[+b.dataset.i]; rSel.has(r)?rSel.delete(r):rSel.add(r); b.classList.toggle("on",rSel.has(r)); });
  $("#rmodal").hidden=false; }
$("#r-cancel").onclick=()=>{ $("#rmodal").hidden=true; rTarget=null; };
$("#r-ok").onclick=()=>{ if(!rTarget) return; const note=$("#r-note").value.trim(); const reason=[...rSel].concat(note?[note]:[]).join(", "); if(!reason){ $("#r-note").placeholder="เลือกหรือพิมพ์เหตุผลอย่างน้อย 1 ข้อ"; $("#r-note").focus(); return; } const d=rTarget; $("#rmodal").hidden=true; rTarget=null; setReview(d,"fail",reason); };
function setReview(d,status,reason){ if(!reviewer){ askName(()=>setReview(d,status,reason)); return; }
  const id=rid(d); const prev=reviews[id]; reviews[id]=Object.assign({},prev,{status,by:reviewer,reason:reason||"",at:Date.now()}); if(!history[id]) history[id]=[]; if(status) history[id].push({status,by:reviewer}); render();
  logEv("review",(status||"clear")+" | "+d.name);
  const fails=data.filter(x=>rvOf(x)==="fail").length, short=TARGET-(data.length-fails);
  api("setReview",[{key:id,name:d.name,status,by:reviewer,reason:reason||"",code:d.code||"",extra:status==="fail"?`ไม่ผ่านแล้ว ${fails} คน · ${short>0?`ต้องหา KOL เพิ่มอีก ${short} คน`:`ยังพอครบ ${TARGET} (เผื่อ ${-short} คน)`}`:""}])
    .then(()=>{ toast(status?`บันทึกแล้ว: ${d.name} — ${status==="pass"?"ยืนยัน":"ตัดออกจากทีม"}`:`คืน ${d.name} กลับเข้าทีม`); })
    .catch(err=>{ reviews[id]=prev; render(); toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); }
function sugRows(list){ return (list||[]).map((s,i)=>{ const it={idx:1000+i,group:"เพิ่มใหม่",name:String(s.name||"").trim(),cat:String(s.cat||"").trim(),fRaw:String(s.f||""),link:String(s.link||""),note:String(s.note||""),sug:true,by:String(s.by||"")}; it.f=num(it.fRaw); it.tier=tierOf(it.f); it.url=linkOf(it.link); it.artist=false; it.key="s:"+it.name.toLowerCase(); it.h=hash([it.cat,it.fRaw,it.link,it.note].join("|")); return it; }).filter(x=>x.name); }
function applyPayload(p){ const rows=parseGrid(p.grid||[]).concat(sugRows(p.suggestions)); if(!rows.length) throw new Error("empty");
  if(!baseline){ baseline={}; rows.forEach(d=>baseline[d.key]=d.h); try{ const s=JSON.parse(localStorage.getItem("kol_ladder_seen")||"null"); if(s&&typeof s==="object") baseline=s; }catch(e){} }
  data=rows; const m={}; (p.reviews||[]).forEach(r=>{ m[r.key]=r; }); reviews=m; POSTS={}; (p.posts||[]).forEach(x=>{ POSTS[x.key]=x; }); history=p.history||{}; if(Array.isArray(p.reasons)&&p.reasons.length) REASONS=p.reasons; render(); if(TAB==="pm"&&window.renderPM&&!(window.PM_BUSY&&window.PM_BUSY())) window.renderPM(); progDone(); setStamp(p.at||Date.now()); setStatus("on","LIVE · อัปเดตทุก 30 วิ"); showMsg(""); }
/* ---- suggestions ---- */
$("#suggest").onclick=()=>{ if(!reviewer){ askName(()=>$("#suggest").onclick()); return; } $("#smodal").hidden=false; setTimeout(()=>$("#s-name").focus(),50); };
$("#s-cancel").onclick=()=>{ $("#smodal").hidden=true; };
$("#s-ok").onclick=()=>{ const s={name:$("#s-name").value.trim(),link:$("#s-link").value.trim(),f:$("#s-f").value.trim(),cat:$("#s-cat").value.trim(),note:$("#s-note").value.trim(),by:reviewer,vid:VID};
  if(!s.name){ $("#s-name").focus(); return; } $("#s-ok").disabled=true;
  api("addSuggestion",[s]).then(()=>{ $("#s-ok").disabled=false; $("#smodal").hidden=true; ["s-name","s-link","s-f","s-cat","s-note"].forEach(i=>$("#"+i).value=""); toast("เพิ่มแล้ว: "+s.name); logEv("suggest",s.name); load(); })
    .catch(err=>{ $("#s-ok").disabled=false; toast("บันทึกไม่สำเร็จ: "+(err&&err.message||err)); }); };
/* ---- activity log (anonymous visitor id + events, batched) ---- */
let VID=""; try{ VID=localStorage.getItem("kol_vid")||""; if(!VID){ VID="v_"+Math.random().toString(36).slice(2,10)+Date.now().toString(36); localStorage.setItem("kol_vid",VID); } }catch(e){ VID="v_tmp"+Math.random().toString(36).slice(2,8); }
const META={ua:navigator.userAgent,screen:screen.width+"x"+screen.height,lang:navigator.language,tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||""),ref:document.referrer||""};
const logQ=[]; const t0=Date.now();
function logEv(ev,detail){ logQ.push({t:Date.now(),vid:VID,who:reviewer||"",ev,detail:String(detail||"").slice(0,200),dur:Math.round((Date.now()-t0)/1000)}); if(logQ.length>=12) flushLog(); }
function flushLog(){ if(!logQ.length) return; const batch=logQ.splice(0,logQ.length); try{ api("logEvents",[batch,META]).catch(()=>{}); }catch(e){} }
setInterval(flushLog,20000); document.addEventListener("visibilitychange",()=>{ if(document.hidden){ logEv("hide"); flushLog(); } }); window.addEventListener("pagehide",()=>{ logEv("leave"); flushLog(); });
logEv("open",location.href.slice(0,120));
document.addEventListener("click",e=>{ const a=e.target.closest("a[href]"); if(a) logEv("link",a.href); });
let prog={t:null,v:0};
function ovSet(v,on){ const o=$("#ov"); o.hidden=!on; if(on){ o.firstElementChild.style.setProperty("--p",v); $("#ov-p").textContent=v+"%"; } }
function progStart(){ const el=$("#prog"); el.classList.remove("done"); prog.v=0; el.firstElementChild.style.width="0%"; clearInterval(prog.t); const t0=Date.now(); if(!data.length||prog.manual) ovSet(0,true);
  prog.t=setInterval(()=>{ const s=(Date.now()-t0)/1000; prog.v=Math.min(92,Math.round(100*(1-Math.exp(-s/4)))); el.firstElementChild.style.width=prog.v+"%"; setStatus("warn",`กำลังโหลดข้อมูล… ${prog.v}%`); if(!$("#ov").hidden) ovSet(prog.v,true); if(s>40){ clearInterval(prog.t); setStatus("warn","โหลดช้าผิดปกติ"); showMsg("โหลดนานเกิน 40 วินาที — ลองกดรีเฟรช หรือตรวจว่าสคริปต์ได้รับสิทธิ์เข้าถึงชีตแล้ว (เปิด Apps Script → รัน setup)"); } },200); }
function progDone(){ clearInterval(prog.t); prog.manual=false; const el=$("#prog"); el.firstElementChild.style.width="100%"; el.classList.add("done"); if(!$("#ov").hidden){ ovSet(100,true); setTimeout(()=>ovSet(100,false),350); } }
function skeleton(n){ const s=$("#skel"); if(!s) return; s.innerHTML=Array.from({length:n},(_,i)=>`<div><span style="width:28px"></span><span style="width:${120+((i*37)%90)}px"></span><span style="flex:1;max-width:${30+((i*53)%50)}%"></span><span style="width:50px"></span></div>`).join(""); }
function load(){ progStart(); setStatus("warn","กำลังโหลดข้อมูล… 0%"); api("getData",[]).then(p=>{ try{ applyPayload(p); }catch(e){ setStatus("warn","อ่านข้อมูลไม่ได้"); showMsg("อ่านข้อมูลจากชีตไม่ได้ — ตรวจรูปแบบตารางต้นทาง"); } })
  .catch(err=>{ clearInterval(prog.t); ovSet(0,false); const m=String(err&&err.message||err); if(/ยังไม่ได้รับอนุญาต|ถูกปฏิเสธ/.test(m)){ try{ localStorage.removeItem("kol_access"); }catch(e){} ACCESS=null; gateShow(/ปฏิเสธ/.test(m)?"gate-denied":"gate-form"); return; } setStatus("warn","โหลดไม่สำเร็จ"); showMsg("โหลดข้อมูลไม่สำเร็จ: "+m); }); }
$("#refresh").onclick=()=>{ prog.manual=true; load(); }; showName(); skeleton(8);
/* ===== ประตูหน้าแรก: ขอสิทธิ์ → ทีม MIDI อนุมัติ ===== */
let ACCESS=null; try{ ACCESS=JSON.parse(localStorage.getItem("kol_access")||"null"); }catch(e){}
const isAdmin=()=>!!(ACCESS&&ACCESS.admin);
function gateShow(id){ ["gate-form","gate-staff","gate-wait","gate-denied"].forEach(x=>$("#"+x).hidden=x!==id); $("#gate").hidden=false; }
function gateOpen(){ ovSet(0,false); clearInterval(prog.t); setStatus("",""); $("#gate").hidden=true; if(ACCESS&&ACCESS.name&&!reviewer){ reviewer=ACCESS.name; try{localStorage.setItem("kol_reviewer",reviewer);}catch(e){} showName(); } $("#adm-btn").hidden=!isAdmin(); load(); setInterval(()=>{ if(!document.hidden) load(); },30000); document.addEventListener("visibilitychange",()=>{ if(!document.hidden) load(); }); if(isAdmin()) { admCount(); setInterval(admCount,30000); } }
function gateSave(a){ ACCESS=a; try{ localStorage.setItem("kol_access",JSON.stringify(a)); }catch(e){} }
let gatePoll=null;
function gateWait(name,phone){ gateShow("gate-wait"); $("#g-who").textContent=`👤 ${name} · ${phone}`; clearInterval(gatePoll); let n=0;
  const check=()=>api("accessStatus",[{vid:VID}]).then(r=>{ n++; $("#g-st").textContent=`ตรวจสถานะอัตโนมัติทุก 10 วินาที · ตรวจแล้ว ${n} ครั้ง`; if(r&&r.status==="approved"){ clearInterval(gatePoll); gateSave({vid:VID,name:r.name||name,phone,admin:!!r.admin,at:Date.now()}); gateOpen(); } else if(r&&r.status==="denied"){ clearInterval(gatePoll); gateShow("gate-denied"); } }).catch(()=>{});
  gatePoll=setInterval(check,10000); }
$("#g-send").onclick=()=>{ const name=$("#g-name").value.trim(), phone=$("#g-phone").value.trim(); const err=t=>{ $("#g-err").textContent=t; $("#g-err").hidden=false; };
  if(name.length<2){ err("กรุณาใส่ชื่อ"); $("#g-name").focus(); return; } if(phone.replace(/\D/g,"").length<9){ err("กรุณาใส่เบอร์โทรให้ครบ"); $("#g-phone").focus(); return; }
  $("#g-err").hidden=true; $("#g-send").disabled=true; $("#g-send").textContent="กำลังส่ง…";
  api("requestAccess",[{vid:VID,name,phone,ua:navigator.userAgent.slice(0,120)}]).then(r=>{ $("#g-send").disabled=false; $("#g-send").textContent="ขอเข้าดูบอร์ด"; try{ localStorage.setItem("kol_gate_req",JSON.stringify({name,phone})); }catch(e){}
    if(r&&r.status==="approved"){ gateSave({vid:VID,name,phone,admin:!!r.admin,at:Date.now()}); gateOpen(); } else if(r&&r.status==="denied"){ gateShow("gate-denied"); } else gateWait(name,phone); })
  .catch(e=>{ $("#g-send").disabled=false; $("#g-send").textContent="ขอเข้าดูบอร์ด"; err("ส่งคำขอไม่สำเร็จ: "+(e&&e.message||e)); }); };
["#g-name","#g-phone"].forEach(sel=>$(sel).addEventListener("keydown",e=>{ if(e.key==="Enter") $("#g-send").click(); }));
$("#g-staff-link").onclick=e=>{ e.preventDefault(); gateShow("gate-staff"); $("#g-sname").value=reviewer||""; setTimeout(()=>$("#g-code").focus(),50); };
$("#g-back").onclick=e=>{ e.preventDefault(); gateShow("gate-form"); };
$("#g-staff-ok").onclick=()=>{ const code=$("#g-code").value.trim(), name=$("#g-sname").value.trim(); const err=t=>{ $("#g-serr").textContent=t; $("#g-serr").hidden=false; }; if(!/^\d{4}$/.test(code)){ err("ใส่รหัส 4 หลัก"); return; } if(!name){ err("กรุณาใส่ชื่อ"); return; }
  $("#g-staff-ok").disabled=true; api("staffLogin",[{vid:VID,code,name}]).then(r=>{ $("#g-staff-ok").disabled=false; if(!r||!r.ok){ err((r&&r.msg)||"รหัสไม่ถูกต้อง"); return; } gateSave({vid:VID,name,phone:"",admin:true,at:Date.now()}); reviewer=name; try{localStorage.setItem("kol_reviewer",name);}catch(e){} showName(); gateOpen(); }).catch(e=>{ $("#g-staff-ok").disabled=false; err("ตรวจรหัสไม่สำเร็จ: "+(e&&e.message||e)); }); };
["#g-code","#g-sname"].forEach(sel=>$(sel).addEventListener("keydown",e=>{ if(e.key==="Enter") $("#g-staff-ok").click(); }));
$("#g-retry").onclick=()=>gateShow("gate-form");
/* admin: คำขอเข้าดู */
function admCount(){ api("listAccess",[{vid:VID}]).then(list=>{ const n=(list||[]).filter(x=>x.status==="pending").length; $("#adm-n").textContent=n; $("#adm-btn").classList.toggle("hot",n>0); }).catch(()=>{}); }
$("#adm-btn").onclick=()=>{ $("#amodal").hidden=false; $("#alist").textContent="กำลังโหลด…"; api("listAccess",[{vid:VID}]).then(list=>{ list=list||[]; const pend=list.filter(x=>x.status==="pending"), rest=list.filter(x=>x.status!=="pending").slice(0,20);
    const row=x=>`<div class="req${x.status!=="pending"?" done":""}"><div class="avc">${esc(String(x.name||"?").trim().slice(0,1))}</div><div><div class="nm">${esc(x.name)}${x.role==="admin"?" · ทีมงาน":""}</div><div class="ph">${esc(x.phone||"")}${x.phone?" · ":""}ขอเมื่อ ${new Date(x.at).toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"})}${x.ua?" · "+esc(x.ua):""}</div></div>${x.status==="pending"?`<div class="acts"><button class="btn primary" data-v="${esc(x.vid)}" data-s="approved">อนุมัติ</button><button class="btn" data-v="${esc(x.vid)}" data-s="denied">ปฏิเสธ</button></div>`:`<div class="tag${x.status==="approved"?"":" no"}">${x.status==="approved"?"✓ อนุมัติ":"✗ ปฏิเสธ"}${x.by?" โดย "+esc(x.by):""}${x.decidedAt?" "+new Date(x.decidedAt).toLocaleTimeString("th-TH",{hour:"2-digit",minute:"2-digit"}):""}</div>`}</div>`;
    $("#alist").innerHTML=(pend.length?`<div class="gh">รออนุมัติ ${pend.length}</div>`+pend.map(row).join(""):`<div class="empty">ไม่มีคำขอค้าง</div>`)+(rest.length?`<div class="gh">ล่าสุด</div>`+rest.map(row).join(""):"");
    $("#alist").querySelectorAll("button[data-v]").forEach(b=>b.onclick=()=>{ b.disabled=true; api("setAccess",[{vid:VID,target:b.dataset.v,status:b.dataset.s,by:reviewer||ACCESS.name}]).then(()=>{ toast(b.dataset.s==="approved"?"อนุมัติแล้ว — หน้าของเขาจะเปิดเอง":"ปฏิเสธแล้ว"); logEv("access",b.dataset.s+" "+b.dataset.v); $("#adm-btn").click(); admCount(); }).catch(err=>{ b.disabled=false; toast("ไม่สำเร็จ: "+(err&&err.message||err)); }); }); }).catch(err=>{ $("#alist").textContent="โหลดไม่สำเร็จ: "+(err&&err.message||err); }); };
$("#a-close").onclick=()=>{ $("#amodal").hidden=true; }; $("#amodal").addEventListener("click",e=>{ if(e.target.id==="amodal") $("#amodal").hidden=true; });
/* ลิงก์อนุมัติจาก LINE: ?acc=<vid>&s=a|d&t=<sig> */
(function(){ let u; try{ u=new URLSearchParams(location.search); }catch(e){ return; } const vid=u.get("acc"); if(!vid) return; const status=u.get("s")==="d"?"denied":"approved";
  try{ history.replaceState(null,"",location.pathname); }catch(e){}
  const ov=document.createElement("div"); ov.className="modal lnk-ov"; ov.innerHTML=`<div class="card lnk"><div class="lnk-i">⏳</div><h3>กำลังบันทึก…</h3><p class="sub"></p><button type="button" class="btn primary">ตกลง</button></div>`; document.body.appendChild(ov);
  const set=(i,h,p)=>{ ov.querySelector(".lnk-i").textContent=i; ov.querySelector("h3").textContent=h; ov.querySelector(".sub").textContent=p||""; };
  ov.querySelector("button").onclick=()=>ov.remove();
  api("approveByLink",[{vid,status,t:u.get("t")||""}]).then(r=>{ if(!r||!r.ok){ set("⚠️",(r&&r.msg)||"ลิงก์ไม่ถูกต้อง"); return; }
    if(r.already) set("ℹ️",`${r.name} ${r.status==="approved"?"ได้รับอนุมัติ":r.status==="denied"?"ถูกปฏิเสธ":"มีสถานะ "+r.status} อยู่แล้ว`,"ไม่ได้เปลี่ยนอะไรค่ะ");
    else set(r.status==="approved"?"✅":"❌",`${r.status==="approved"?"อนุมัติ":"ปฏิเสธ"} ${r.name} แล้ว`,r.status==="approved"?"หน้าบอร์ดของเขาจะเปิดเองภายใน 10 วินาทีค่ะ":"เขาจะเห็นข้อความว่าคำขอถูกปฏิเสธค่ะ"); })
  .catch(err=>set("⚠️","บันทึกไม่สำเร็จ",String(err&&err.message||err))); })();
/* ดาวน์โหลด Excel: อ่านอย่างเดียว ไม่เขียนอะไรลงชีต */
function exportRows(){ const sorted=[...data].sort((a,b)=>(b.f||0)-(a.f||0)||a.idx-b.idx); const T=Object.fromEntries(TIERS.map(t=>[t.k,t.n+" "+t.d]));
  return sorted.map((d,i)=>{ const rv=rvOf(d), R=reviews[rid(d)]||{}, c=condOf(d), z=zoomRec(d);
    return {"ลำดับ":i+1,"ชื่อ KOL":d.name,"ระดับ":T[d.tier]||"","ผู้ติดตาม":d.f||"","หมวด":d.cat||"","ผู้แนะนำ (Code)":codeSoft(d.code)?"MiDi แนะนำ":codeLabel(d.code),
      "ผลพิจารณา":rv==="pass"?"ผ่าน":rv==="fail"?"ตัดออก":"ยังไม่ได้ดู","ตัดสินโดย":rv?(R.by||""):"","เหตุผล (ถ้าตัดออก)":rv==="fail"?(R.reason||""):"",
      "เงื่อนไขรับงาน":c?(c.t||[]).concat(c.x?[c.x]:[]).join(", "):"","เข้าประชุม ZOOM ได้":z?"ได้":"","ติ๊ก ZOOM โดย":z?(z.by||""):"",
      "ระยะ (แผน 3 ระยะ)":phasesOf(d).join(", "),"วันโพสต์ (พ.ย.)":datesOf(d).join(", "),"ลิงก์":d.link||"","เพิ่มใหม่โดย":d.sug?(d.by||"ลูกค้า"):""}; }); }
function xlsxLib(){ if(window.XLSX) return Promise.resolve(window.XLSX); return new Promise((ok,no)=>{ const sc=document.createElement("script"); sc.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; sc.onload=()=>window.XLSX?ok(window.XLSX):no(new Error("xlsx")); sc.onerror=()=>no(new Error("xlsx")); document.head.appendChild(sc); }); }
function downloadExcel(){ if(!data.length){ toast("ยังโหลดข้อมูลไม่เสร็จ"); return; } const rows=exportRows(), stamp=new Date().toLocaleString("sv-SE",{timeZone:"Asia/Bangkok"}).slice(0,16).replace(/[: ]/g,"-"), fn=`KOL-Board-อวดเมืองโคราช-${stamp}`; logEv("export","xlsx "+rows.length);
  const np=rows.filter(r=>r["ผลพิจารณา"]==="ผ่าน").length, nf=rows.filter(r=>r["ผลพิจารณา"]==="ตัดออก").length, nz=rows.filter(r=>r["เข้าประชุม ZOOM ได้"]).length;
  const sum=[["KOL Approval Board · อวดเมืองโคราช"],["ดึงข้อมูลเมื่อ",new Date().toLocaleString("th-TH",{timeZone:"Asia/Bangkok"})],["KOL ทั้งหมด",rows.length],["ผ่าน",np],["ตัดออก",nf],["ยังไม่ได้ดู",rows.length-np-nf],["เข้าประชุม ZOOM ได้",nz]];
  xlsxLib().then(X=>{ const wb=X.utils.book_new(); const ws=X.utils.json_to_sheet(rows); ws["!cols"]=Object.keys(rows[0]).map(k=>({wch:Math.min(40,Math.max(k.length+2,...rows.map(r=>String(r[k]).length+2)))})); ws["!autofilter"]={ref:ws["!ref"]};
      X.utils.book_append_sheet(wb,ws,"รายชื่อ KOL"); const s2=X.utils.aoa_to_sheet(sum); s2["!cols"]=[{wch:22},{wch:28}]; X.utils.book_append_sheet(wb,s2,"สรุป"); X.writeFile(wb,fn+".xlsx"); toast("ดาวน์โหลด Excel แล้ว"); })
    .catch(()=>{ const keys=Object.keys(rows[0]); const q=v=>`"${String(v).replace(/"/g,'""')}"`; const csv="\ufeff"+[keys.map(q).join(",")].concat(rows.map(r=>keys.map(k=>q(r[k])).join(","))).join("\r\n");
      const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})); a.download=fn+".csv"; document.body.appendChild(a); a.click(); a.remove(); toast("ดาวน์โหลดเป็นไฟล์ CSV (เปิดด้วย Excel ได้)"); }); }
$("#xls").onclick=downloadExcel;
/* เริ่มต้น */
if(ACCESS&&ACCESS.vid===VID){ gateOpen(); } else { gateShow("gate-form"); try{ const q=JSON.parse(localStorage.getItem("kol_gate_req")||"null"); if(q){ $("#g-name").value=q.name||""; $("#g-phone").value=q.phone||""; api("accessStatus",[{vid:VID}]).then(r=>{ if(r&&r.status==="approved"){ gateSave({vid:VID,name:r.name||q.name,phone:q.phone,admin:!!r.admin,at:Date.now()}); gateOpen(); } else if(r&&r.status==="pending") gateWait(q.name,q.phone); }).catch(()=>{}); } }catch(e){} }
window.KOL={$,esc,setTab,logEv,flushLog,api,toast,render,posts:()=>POSTS,reviewer:()=>reviewer,tab:()=>TAB,avSrc,xlsxLib}; // ให้ planmedia.js ใช้
})();
