const startupStatus=document.getElementById("startupStatus");
const runtimeErrors=[];
window.addEventListener("error",e=>runtimeErrors.push("error: "+(e.message||"unknown")));
window.addEventListener("unhandledrejection",e=>runtimeErrors.push("promise: "+String(e.reason||"unknown")));
let RECORDS=[],PAGE_IMAGES={};
let swRegistrationError=null;
const swEvents=[];
const loadDiagnostics={startedAt:new Date().toISOString(),elapsedMs:null,answersStatus:null,imagesStatus:null,error:null,timeoutMs:15000};
const reportButton=document.getElementById("techReportBtn"),reportOutput=document.getElementById("techReportOutput");
reportButton?.addEventListener("click",async()=>{
  reportButton.disabled=true;
  const original=reportButton.textContent;
  reportButton.textContent="گزارش در حال آماده‌سازی…";
  const reg=("serviceWorker"in navigator)?await Promise.race([navigator.serviceWorker.getRegistration().catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),2500))]):null;
  const ci=[];
  if("caches"in window)try{for(const n of await caches.keys()){const c=await caches.open(n);ci.push({name:n,entries:(await c.keys()).length});}}catch(e){ci.push({error:String(e)});}
  let swScriptProbe=null;
  try{const sr=await Promise.race([fetch("./sw.js?diagnostic="+Date.now()),new Promise((_,reject)=>setTimeout(()=>reject(Error("SW diagnostic request timeout")),5000))]);const st=await sr.text();swScriptProbe={status:sr.status,ok:sr.ok,type:sr.headers.get("content-type"),bytes:new TextEncoder().encode(st).length,startsWith:st.slice(0,100)};}catch(e){swScriptProbe={error:String(e)};}
  const report={generatedAt:new Date().toISOString(),online:navigator.onLine,secureContext:isSecureContext,ready:!!window.__AHKAM_DATA_READY__,records:window.__AHKAM_RECORD_COUNT__||0,images:window.__AHKAM_IMAGE_COUNT__||0,loadError:window.__AHKAM_LOAD_ERROR__||null,loadDiagnostics,runtimeErrors,serviceWorkerSupported:("serviceWorker"in navigator),serviceWorkerError:swRegistrationError,serviceWorkerEvents:swEvents,serviceWorker:{controller:navigator.serviceWorker?.controller?.scriptURL||null,scope:reg?.scope||null,active:reg?.active?.state||null,activeScript:reg?.active?.scriptURL||null,waiting:reg?.waiting?.state||null,installing:reg?.installing?.state||null},serviceWorkerScript:swScriptProbe,caches:ci,userAgent:navigator.userAgent};
  const t=JSON.stringify(report,null,2);reportOutput.hidden=false;reportOutput.value=t;let copied=false;
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(t);copied=true;}}catch{}
  if(!copied)try{reportOutput.focus();reportOutput.select();copied=document.execCommand("copy");}catch{}
  reportButton.textContent=copied?"گزارش کپی شد":"گزارش نمایش داده شد؛ متن را انتخاب و کپی کنید";
  reportButton.disabled=false;
});
if("serviceWorker"in navigator){
  navigator.serviceWorker.addEventListener("message",e=>swEvents.push({type:"worker-message",data:e.data}));
  navigator.serviceWorker.addEventListener("controllerchange",()=>swEvents.push({type:"controllerchange"}));
  navigator.serviceWorker.register("./sw.js?v=20261228-rebuild-5",{updateViaCache:"none"}).then(r=>{
    swEvents.push({type:"registered",scope:r.scope});
    const w=r.installing||r.waiting||r.active;
    if(w)w.addEventListener("statechange",()=>swEvents.push({type:"worker-state",state:w.state,scriptURL:w.scriptURL}));
    return Promise.resolve();
  }).catch(e=>{swRegistrationError=String(e&&e.stack||e);swEvents.push({type:"register-error",error:swRegistrationError});runtimeErrors.push("service worker: "+swRegistrationError);});
}else{swRegistrationError="navigator.serviceWorker is unavailable";swEvents.push({type:"unsupported"});}
try{
const loadStarted=Date.now();
async function loadJson(name,url){
  const started=Date.now(),controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),loadDiagnostics.timeoutMs);
  try{
    const response=await fetch(url,{signal:controller.signal});
    loadDiagnostics[name+"Status"]=response.status;
    if(!response.ok)throw Error(name+".json HTTP "+response.status);
    const cacheCopy=response.clone();const value=await response.json();try{await caches.open('ahkam-atabat-pwa-rebuild-20261228-v3').then(c=>c.put('./'+name+'.json',cacheCopy));}catch(cacheError){swEvents.push({type:'data-cache-error',name,error:String(cacheError)});}
    loadDiagnostics[name+"ElapsedMs"]=Date.now()-started;
    return value;
  }catch(error){
    loadDiagnostics[name+"ElapsedMs"]=Date.now()-started;
    loadDiagnostics[name+"Error"]=String(error&&error.stack||error);
    throw Error(name+".json: "+String(error&&error.message||error));
  }finally{clearTimeout(timer);}
}
[RECORDS,PAGE_IMAGES]=await Promise.all([loadJson("answers","./answers.json?v=20261228-3"),loadJson("images","./images.json?v=20261228-3")]);
loadDiagnostics.elapsedMs=Date.now()-loadStarted;
if(!Array.isArray(RECORDS)||RECORDS.length!==324||Object.keys(PAGE_IMAGES).length!==66)throw Error("Data integrity check failed");
window.__AHKAM_DATA_READY__=true;
window.__AHKAM_RECORD_COUNT__=RECORDS.length;
window.__AHKAM_IMAGE_COUNT__=Object.keys(PAGE_IMAGES).length;
startupStatus.textContent="سامانه آماده است.";
if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage({type:'CACHE_IMAGES',urls:Object.values(PAGE_IMAGES)})).catch(e=>swEvents.push({type:'offline-cache-start-error',error:String(e)}));
startupStatus.classList.add("ready");

const $=id=>document.getElementById(id);
const unique=a=>[...new Set(a)].filter(Boolean).sort((x,y)=>x.localeCompare(y,'fa'));
const marjas=unique(RECORDS.map(r=>r.marja).filter(Boolean)),sections=unique(RECORDS.map(r=>r.section)),topics=unique(RECORDS.map(r=>r.topic));

function fill(id,items){for(const v of items){const o=document.createElement('option');o.value=v;o.textContent=v;$(id).append(o)}}fill('marja',marjas);fill('section',sections);fill('topic',topics);
function norm(s){return String(s??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[\u200c\u200f\u202a-\u202e]/g,' ').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim().toLocaleLowerCase('fa')}
const STOP=new Set('ایا آیا حکم احکام چیست چیه چه چگونه می شود است هست برای درباره در از به با که را و یا آیا اگر این آن بر'.split(' '));
function tokens(q){return [...new Set(norm(q).split(' ').filter(x=>x.length>1&&!STOP.has(x)))]}
function escapeHTML(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function highlightTerms(text, terms){
  let safe=escapeHTML(text);
  const variants = w => w.split('').map(ch => ch==='ی'?'[یيى]':ch==='ک'?'[کك]':ch).join('');
  const patterns=[...new Set(terms.filter(Boolean))].sort((a,b)=>b.length-a.length).map(variants);
  if(!patterns.length) return safe;
  const re=new RegExp('('+patterns.join('|')+')','giu');
  return safe.replace(re,'<mark class="hit">$1</mark>');
}
function pageInfo(r){let start=r.start_page_stage106??r.start_page_stage105??r.page,parts=[];if(start!==r.page)parts.push('آغاز پاسخ: صفحهٔ '+start);parts.push('صفحهٔ ثبت‌شده: '+r.page);if(r.continuation_page)parts.push('ادامه: صفحهٔ '+r.continuation_page);return parts.join(' | ')}
function pageFigure(page,bbox,caption,warning=''){
  const src=PAGE_IMAGES[String(page)]; if(!src) return '';
  let overlay='';
  if(Array.isArray(bbox)&&bbox.length===4){const [x,y,w,h]=bbox;overlay=`<span class="page-highlight" style="left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%"></span>`;}
  return `<figure class="source-page"><figcaption>${escapeHTML(caption)}</figcaption><div class="page-frame"><img loading="lazy" decoding="async" src="${src}" alt="تصویر صفحهٔ ${page} از منبع فقهی">${overlay}</div>${warning?`<div class="page-warning">${escapeHTML(warning)}</div>`:''}</figure>`;
}
function sourceVisuals(r){
  const parts=[];
  const startPage=r.start_page_stage106??r.start_page_stage105;
  const startBox=r.start_bbox_stage106??r.start_bbox_stage105;
  if(startPage&&startBox&&startPage!==r.page) parts.push(pageFigure(startPage,startBox,'آغاز حکم ـ صفحهٔ '+startPage));
  const mainWarning=isP35Missing(r)?'کادر آغازین این حکم در داده‌های فعلی ثبت نشده است؛ تصویر زیر فقط محدودهٔ ثبت‌شده در این صفحه را نشان می‌دهد.':'';
  parts.push(pageFigure(r.page,r.answer_bbox,'متن حکم ـ صفحهٔ '+r.page,mainWarning));
  if(r.continuation_page&&r.continuation_bbox) parts.push(pageFigure(r.continuation_page,r.continuation_bbox,'ادامهٔ حکم ـ صفحهٔ '+r.continuation_page));
  return `<div class="source-visuals">${parts.join('')}</div>`;
}

function isP35Missing(r){return r.source_block_id==='P35-A01'&&r.marja!==null&&!r.start_page_stage106&&!r.start_page_stage105}
// جدول مستقل استثناهای بازیابی؛ بانک ۳۲۴ رکوردی دست‌نخورده باقی می‌ماند.
// برای عبارت حد ترخص، چهار رکورد مشخص کتاب بازیابی می‌شوند؛ دو رکورد صفحه ۲۷ در بانک قدیمی برچسب موضوعی نادرست دارند.
const RETRIEVAL_EXCEPTIONS={
  haddTarakhos:{
    trigger:['حد','ترخص'],
    recordIds:[
      'P27-A03::آیت‌الله خامنه‌ای',
      'P27-A04::آیت‌الله صافی گلپایگانی',
      'P28-A01::آیت‌الله سیستانی',
      'P28-A02::آیت‌الله مکارم شیرازی'
    ],
    topic:'حد ترخص و نشانه خروج از شهر'
  },
  aliases:[
    {
      key:'mixed-gender-shrine',
      triggers:[['اختلاط','زن','مرد','حرم'],['اختلاط','زن','مرد','زیارت']],
      recordIds:[
        'P62-A04::آیت‌الله خامنه‌ای',
        'P62-A04::آیت‌الله صافی گلپایگانی',
        'P62-A04::آیت‌الله مکارم شیرازی',
        'P62-A05::آیت‌الله سیستانی'
      ],
      ignoreTopic:true
    },
    {
      key:'menopause-age',
      triggers:[['سن','یائسگی'],['یائسگی','زنان'],['پنجاه','شصت','سال','یائسگی']],
      recordIds:[
        'P85-A04::آیت‌الله خامنه‌ای',
        'P86-A01::آیت‌الله سیستانی',
        'P86-A02::آیت‌الله صافی گلپایگانی',
        'P87-A01::آیت‌الله مکارم شیرازی'
      ]
    },
    {
      key:'found-property-unmarked',
      triggers:[['مال','پیدا','شده','بدون','نشانه'],['پول','بدون','علامت']],
      recordIds:['P81-A01::آیت‌الله خامنه‌ای','P81-A02::آیت‌الله سیستانی','P81-A03::آیت‌الله صافی گلپایگانی','P81-A04::آیت‌الله مکارم شیرازی']
    },
    {
      key:'found-property-marked',
      triggers:[['مال','پیدا','شده','دارای','نشانه'],['مال','علامت','دار'],['صاحب','مال','ناامید']],
      recordIds:['P82-A01::آیت‌الله خامنه‌ای','P82-A01::آیت‌الله صافی گلپایگانی','P82-A01::آیت‌الله مکارم شیرازی','P82-A02::آیت‌الله سیستانی']
    },
    {
      key:'found-property-general',
      triggers:[['اشیای','پیدا','شده'],['مال','پیدا','شده'],['احکام','لقطه']],
      recordIds:[
        'P81-A01::آیت‌الله خامنه‌ای','P81-A02::آیت‌الله سیستانی',
        'P81-A03::آیت‌الله صافی گلپایگانی','P81-A04::آیت‌الله مکارم شیرازی',
        'P82-A01::آیت‌الله خامنه‌ای','P82-A01::آیت‌الله صافی گلپایگانی',
        'P82-A01::آیت‌الله مکارم شیرازی','P82-A02::آیت‌الله سیستانی'
      ]
    },
    {
      key:'baqa-taqlid-mayyit-scope',
      triggers:[['محدوده','بقای','تقلید','میت']],
      recordIds:[
        'P67-A01::آیت‌الله خامنه‌ای',
        'P68-A01::آیت‌الله سیستانی',
        'P68-A02::آیت‌الله صافی گلپایگانی',
        'P68-A03::آیت‌الله مکارم شیرازی'
      ]
    },
    {
      key:'baqa-taqlid-mayyit-obligation',
      triggers:[['جواز','وجوب','بقای','تقلید','میت']],
      recordIds:[
        'P68-A04::آیت‌الله خامنه‌ای',
        'P68-A05::آیت‌الله سیستانی',
        'P68-A06::آیت‌الله صافی گلپایگانی',
        'P68-A07::آیت‌الله مکارم شیرازی'
      ]
    },
    {
      key:'baqa-taqlid-mayyit-general',
      triggers:[['بقای','تقلید','میت']],
      groupByTopic:true,
      recordIds:[
        'P67-A01::آیت‌الله خامنه‌ای',
        'P68-A01::آیت‌الله سیستانی',
        'P68-A02::آیت‌الله صافی گلپایگانی',
        'P68-A03::آیت‌الله مکارم شیرازی',
        'P68-A04::آیت‌الله خامنه‌ای',
        'P68-A05::آیت‌الله سیستانی',
        'P68-A06::آیت‌الله صافی گلپایگانی',
        'P68-A07::آیت‌الله مکارم شیرازی'
      ]
    },
    {
      key:'combined-quality-and-music',
      triggers:[['کیفیت','عزاداری','آلات','موسیقی'],['کیفیت','عزاداری','استفاده','موسیقی']],
      ignoreTopic:true,
      recordIds:['P56-A01::آیت‌الله خامنه‌ای','P56-A01::آیت‌الله صافی گلپایگانی','P56-A01::آیت‌الله مکارم شیرازی','P56-A02::آیت‌الله سیستانی','P56-A03::آیت‌الله خامنه‌ای','P56-A03::آیت‌الله مکارم شیرازی','P57-A01::آیت‌الله سیستانی','P57-A02::آیت‌الله صافی گلپایگانی']
    },
    {
      key:'quality-of-mourning',
      triggers:[['کیفیت','عزاداری'],['کیفیت','عزاداری','اهل‌بیت']],
      ignoreTopic:true,
      recordIds:['P56-A01::آیت‌الله خامنه‌ای','P56-A01::آیت‌الله صافی گلپایگانی','P56-A01::آیت‌الله مکارم شیرازی','P56-A02::آیت‌الله سیستانی']
    },
    {
      key:'musical-instruments-in-mourning',
      triggers:[['آلات','موسیقی'],['استفاده','آلات','موسیقی']],
      ignoreTopic:true,
      recordIds:['P56-A03::آیت‌الله خامنه‌ای','P56-A03::آیت‌الله مکارم شیرازی','P57-A01::آیت‌الله سیستانی','P57-A02::آیت‌الله صافی گلپایگانی']
    },
    {
      key:'divisive-speech',
      triggers:[['سخنان','تفرقه','انگیز'],['سخنان','تفرقه‌انگیز'],['گفتار','تفرقه','مسلمین']],
      ignoreTopic:true,
      recordIds:['P61-A03::آیت‌الله صافی گلپایگانی','P61-A04::آیت‌الله خامنه‌ای','P61-A04::آیت‌الله مکارم شیرازی','P61-A05::آیت‌الله سیستانی']
    },
    {
      key:'repeating-prayer-phrases',
      triggers:[['تکرار','عبارات','ادعیه'],['تکرار','عبارات','زیارات'],['تکرار','ادعیه']],
      ignoreTopic:true,
      recordIds:['P61-A01::آیت‌الله خامنه‌ای','P61-A01::آیت‌الله صافی گلپایگانی','P61-A01::آیت‌الله مکارم شیرازی','P61-A02::آیت‌الله سیستانی']
    },
    {
      key:'mourning-donations-and-gifts',
      triggers:[['اموال','هدایای','عزاداری'],['اموال','هدایا','عزاداری'],['هدایای','مردمی','عزاداری'],['هدایا','مردمی','عزاداری']],
      ignoreTopic:true,
      recordIds:['P63-A00::بدون انتساب','P63-A01::آیت‌الله خامنه‌ای','P63-A01::آیت‌الله مکارم شیرازی','P63-A02::آیت‌الله خامنه‌ای','P63-A03::آیت‌الله مکارم شیرازی','P64-A01::آیت‌الله سیستانی','P64-A02::آیت‌الله صافی گلپایگانی']
    },
    {
      key:'uncovering-and-chest-beating',
      triggers:[['برهنه','شدن'],['شیوه','سینه','زنی']],
      ignoreTopic:true,
      recordIds:['P57-A03::آیت‌الله خامنه‌ای','P57-A04::آیت‌الله سیستانی','P57-A05::آیت‌الله صافی گلپایگانی','P58-A01::آیت‌الله مکارم شیرازی']
    },
    {
      key:'najis-haram-makarem-wording',
      triggers:[['نجس','کردن','حرم']],
      recordIds:['P43-A01::آیت‌الله خامنه‌ای','P43-A01::آیت‌الله صافی گلپایگانی','P43-A02::آیت‌الله سیستانی','P43-A03::آیت‌الله مکارم شیرازی']
    },
    {
      key:'turbat-and-ziyarat',
      triggers:[['تربت','امام','حسین','آداب','زیارت']],
      recordIds:['P76-A04::بدون‌انتساب','P76-A05::بدون‌انتساب','P77-A01::آیت‌الله خامنه‌ای','P78-A01::آیت‌الله سیستانی','P78-A02::آیت‌الله صافی گلپایگانی','P78-A03::آیت‌الله مکارم شیرازی','P78-A04::بدون انتساب','P78-A05::بدون انتساب','P78-A06::بدون انتساب']
    },
    {
      key:'eating-turbat-for-healing',
      triggers:[['تربت','حسینی'],['تربت','حسینی','استشفا']],
      recordIds:['P77-A01::آیت‌الله خامنه‌ای','P78-A01::آیت‌الله سیستانی','P78-A02::آیت‌الله صافی گلپایگانی','P78-A03::آیت‌الله مکارم شیرازی']
    },
    {
      key:'iraq-rules',
      triggers:[['قوانین','مقررات','عراق'],['قوانین','مقررات','خارج','ایران']],
      recordIds:['P79-A01::آیت‌الله خامنه‌ای','P79-A01::آیت‌الله مکارم شیرازی','P79-A02::آیت‌الله سیستانی','P80-A01::آیت‌الله صافی گلپایگانی']
    },
    {
      key:'beggars',
      triggers:[['کمک','متکدیان']],
      recordIds:['P80-A02::آیت‌الله خامنه‌ای','P80-A02::آیت‌الله مکارم شیرازی','P80-A03::آیت‌الله سیستانی','P80-A04::آیت‌الله صافی گلپایگانی']
    },
    {
      key:'ablution-room',
      triggers:[['وضوخانه','مسجد'],['وضوخانه','حرم'],['وضو','خانه','حرم']],
      recordIds:['P70-A01::آیت‌الله صافی گلپایگانی']
    },
    {
      key:'woman-man-alignment',
      triggers:[['محاذات','زن','مرد','نماز'],['محاذی','زن','مرد','نماز']],
      recordIds:['P83-A01::آیت‌الله خامنه‌ای','P83-A02::آیت‌الله سیستانی','P83-A03::آیت‌الله صافی گلپایگانی','P83-A04::آیت‌الله مکارم شیرازی']
    },
    {
      key:'spotting-after-pill',
      triggers:[['لکه','قرص']],
      recordIds:['P84-A04::بدون انتساب']
    },
    {
      key:'lost-shoes',
      triggers:[['کفش','گم','حرم']],
      recordIds:['P82-A03::بدون انتساب']
    },
    {
      key:'distance-start',
      triggers:[['ابتدای','مسافت','شرعی']],
      recordIds:['P28-A03::آیت‌الله خامنه‌ای','P29-A01::آیت‌الله سیستانی','P29-A02::آیت‌الله صافی گلپایگانی','P29-A02::آیت‌الله مکارم شیرازی']
    },
    {
      key:'mosque-place-prayer-safi-priority',
      triggers:[['جاگرفتن','نماز'],['گرفتن','جا','نماز']],
      ignoreTopic:true,
      recordIds:['P45-A02::آیت‌الله خامنه‌ای','P45-A03::آیت‌الله سیستانی','P45-A02::آیت‌الله مکارم شیرازی','P46-A01::آیت‌الله صافی گلپایگانی']
    },
    {
      key:'black-clothing-makarem',
      triggers:[['پوشیدن','لباس','سیاه'],['لباس','سیاه']],
      recordIds:['P54-A02::آیت‌الله خامنه‌ای','P54-A02::آیت‌الله صافی گلپایگانی','P54-A03::آیت‌الله مکارم شیرازی','P54-A04::آیت‌الله سیستانی']
    },
    {
      key:'unreal-lamentations-all-marjas',
      triggers:[['خواندن','روضه','غیرواقعی'],['روضه','غیرواقعی'],['روضه','غیرمعتبر']],
      recordIds:['P54-A05::آیت‌الله خامنه‌ای','P55-A01::آیت‌الله مکارم شیرازی','P55-A02::آیت‌الله سیستانی','P55-A03::آیت‌الله صافی گلپایگانی']
    },
    {
      key:'remaining-on-deceased-mujtahid-taqlid',
      triggers:[['بقای','تقلید','میت'],['بقا','تقلید','میت']],
      recordIds:['P67-A01::آیت‌الله خامنه‌ای','P68-A01::آیت‌الله سیستانی','P68-A02::آیت‌الله صافی گلپایگانی','P68-A03::آیت‌الله مکارم شیرازی','P68-A04::آیت‌الله خامنه‌ای','P68-A05::آیت‌الله سیستانی','P68-A06::آیت‌الله صافی گلپایگانی','P68-A07::آیت‌الله مکارم شیرازی']
    },
    {
      key:'woman-vow-husband-permission',
      triggers:[['نذر','زن','اجازه','شوهر'],['نذر','زن','اذن','شوهر'],['نذر','زن','شوهر']],
      recordIds:['P74-A06::آیت‌الله خامنه‌ای','P75-A01::آیت‌الله سیستانی','P75-A02::آیت‌الله صافی گلپایگانی','P75-A03::آیت‌الله مکارم شیرازی']
    }
  ]
};
function render(){const q=$('q').value,m=$('marja').value,s=$('section').value,t=$('topic').value,ts=tokens(q);
const exception=RETRIEVAL_EXCEPTIONS.haddTarakhos;
const useHaddTarakhosException=exception.trigger.every(w=>ts.includes(w));
if(useHaddTarakhosException){
  const wanted=new Set(exception.recordIds);
  let special=RECORDS.filter(r=>wanted.has(r.answer_id)&&(!m||r.marja===m)&&(!s||r.section===s)).map(r=>{
    let displayText=r.text_source_ocr, specialNote='';
    let visual={...r,topic:exception.topic};
    if(r.answer_id==='P27-A04::آیت‌الله صافی گلپایگانی'){
      displayText='«معیار شنیده نشدن اذان آخر شهر از طرفی که مسافر از آن خارج و یا داخل آن می‌شود.» (آیت‌الله خامنه‌ای)؛ «و یا دیده نشدن دیوارهای شهر است.» (آیت‌الله صافی)';
      visual.answer_bbox=[0.221,0.545,0.548,0.105];
      specialNote='برای کامل شدن معنای عبارت صافی، جملهٔ پیوستهٔ کتاب نیز نمایش داده شده است؛ مرز انتساب‌ها حفظ شده: بخش نخست صریحاً به آیت‌الله خامنه‌ای و عبارت پایانی به آیت‌الله صافی نسبت داده شده است.';
    }
    if(r.answer_id==='P28-A01::آیت‌الله سیستانی'){
      visual.start_page_stage106=27;
      visual.start_bbox_stage106=[0.221,0.65,0.548,0.105];
      specialNote='این پاسخ از پایین صفحهٔ ۲۷ آغاز و در صفحهٔ ۲۸ ادامه پیدا می‌کند؛ هر دو بخش منبع در زیر نمایش داده شده‌اند.';
    }
    return {r:visual,displayText,score:ts.length,matched:ts,viaTopic:false,bodyComplete:false,special:true,specialNote};
  });
  renderRanked(special,ts,RECORDS.length,true);
  return;
}
const activeAlias=RETRIEVAL_EXCEPTIONS.aliases.find(ex=>ex.triggers.some(trigger=>trigger.every(w=>ts.includes(w))));
if(activeAlias){
  const wanted=new Set(activeAlias.recordIds);
  const aliasResults=RECORDS.filter(r=>wanted.has(r.answer_id)&&(!m||r.marja===m)&&(!s||r.section===s)&&(!t||activeAlias.ignoreTopic||r.topic===t)).map(r=>{
    const searchableWords=new Set(norm(r.text_source_ocr+' '+r.topic).split(' '));
    const matched=ts.filter(w=>searchableWords.has(w));
    return {r,score:matched.length,matched,viaTopic:false,bodyComplete:matched.length===ts.length,viaAlias:true,forceSeparate:activeAlias.key==='mosque-place-prayer-safi-priority',resultGroup:activeAlias.groupByTopic?r.topic:null};
  });
  renderRanked(aliasResults,ts,RECORDS.length,false);
  return;
}
let candidates=RECORDS.filter(r=>(!m||r.marja===m)&&(!s||r.section===s)&&(!t||r.topic===t));
// جست‌وجو فقط در متن حکم انجام می‌شود؛ عنوان موضوع، بخش، شناسه و نام مرجع در بازیابی دخالت ندارند.
// برای جلوگیری از ورود احکام مشابه، همهٔ واژه‌های کلیدی باید در متن همان حکم وجود داشته باشند.
let ranked=candidates.map(r=>{
  const words=new Set(norm(r.text_source_ocr).split(' '));
  const topicWords=new Set(norm(r.topic).split(' '));
  const matched=ts.filter(w=>words.has(w));
  const bodyComplete=matched.length===ts.length;
  // بازیابی کمکی: اگر همهٔ واژه‌ها در عنوان موضوع باشند و دست‌کم یکی در متن حکم هم آمده باشد، حکم می‌تواند با برچسب شفاف بازیابی شود.
  const minBodyMatches=Math.min(2,Math.ceil(ts.length/2));
  const viaTopic=!bodyComplete&&ts.length>0&&ts.every(w=>topicWords.has(w))&&matched.length>=minBodyMatches;
  return {r,score:matched.length,matched,viaTopic,bodyComplete};
});
if(ts.length){ranked=ranked.filter(x=>x.bodyComplete||x.viaTopic).sort((a,b)=>(Number(b.bodyComplete)-Number(a.bodyComplete))||b.score-a.score||a.r.page-b.r.page||a.r.source_block_id.localeCompare(b.r.source_block_id,'fa'))}else{ranked=[]}
renderRanked(ranked,ts,RECORDS.length,false)}
function renderRanked(ranked,ts,totalRecords,isSpecial){
// نسخه‌های مرجع‌محورِ یک حکم مشترک در نمایش عمومی یک‌بار گروه‌بندی می‌شوند.
// فیلتر مرجع پیش از گروه‌بندی اعمال می‌شود تا هر مرجع همچنان پاسخ مستقل خود را ببیند.
const grouped=new Map();for(const x of ranked){const r=x.r;const canGroup=!isSpecial&&!x.forceSeparate&&r.shared_answer_same_source_block===true&&r.source_block_id;const key=canGroup?`${r.source_block_id}\u0000${r.page}`:`${r.answer_id}`;if(!grouped.has(key)){grouped.set(key,{...x,marjas:r.marja?[r.marja]:[],isSharedGroup:canGroup})}else{const g=grouped.get(key);if(r.marja&&!g.marjas.includes(r.marja))g.marjas.push(r.marja);g.score=Math.max(g.score,x.score);g.matched=[...new Set([...g.matched,...x.matched])]}}
const visible=[...grouped.values()];
$('count').textContent=ts.length?`${visible.length.toLocaleString('fa-IR')} نتیجه از ${totalRecords.toLocaleString('fa-IR')} رکورد${isSpecial?' ـ بازیابی ویژهٔ حد ترخص (فیلتر موضوعی برای این چهار رکورد اعمال نمی‌شود)':''}`:'برای جست‌وجو، یک یا چند واژهٔ کلیدی وارد کنید.';
const root=$('results');root.replaceChildren();if(!visible.length){const d=document.createElement('div');d.className='item empty';d.textContent=ts.length?'با این واژه‌ها نتیجه‌ای پیدا نشد. واژه‌های اصلی‌تر یا کوتاه‌تر را امتحان کنید.':'پرسش یا واژه‌های کلیدی را وارد کنید و «نمایش پاسخ» را بزنید.';root.append(d);return}
const frag=document.createDocumentFragment();let lastResultGroup=null;for(const x of visible){const r=x.r;if(x.resultGroup&&x.resultGroup!==lastResultGroup){const heading=document.createElement('h2');heading.className='result-group-heading';heading.textContent=x.resultGroup;frag.append(heading);lastResultGroup=x.resultGroup;}const article=document.createElement('article');article.className='item';const tags=[r.section,r.topic,'صفحهٔ '+r.page];if(x.marjas.length){tags.unshift(...x.marjas)}else tags.unshift('بدون انتساب');article.innerHTML=`<div class="meta">${tags.map(v=>`<span class="tag">${escapeHTML(v)}</span>`).join('')}${x.viaAlias?'<span class="tag">بازیابی کمکی</span>':''}${x.viaTopic?'<span class="tag">بازیابی از موضوع</span>':''}${x.special?'<span class="tag">بازیابی ویژه: حد ترخص</span>':''}${isP35Missing(r)?'<span class="tag warn">کادر آغازین ثبت نشده</span>':''}</div><h3>${escapeHTML(r.source_block_id||r.answer_id)}</h3><div class="answer">${highlightTerms(x.displayText||r.text_source_ocr,x.matched)}</div>${x.specialNote?`<div class="small">${escapeHTML(x.specialNote)}</div>`:''}${sourceVisuals(r)}<div class="small">واژه‌های منطبق با جست‌وجو: ${escapeHTML(x.matched.join('، '))}</div><div class="pages">${escapeHTML(pageInfo(r))}</div>`;frag.append(article)}root.append(frag)}
$('searchForm').addEventListener('submit',e=>{e.preventDefault();render();$('resultNav').hidden=false;requestAnimationFrame(()=>$('results').scrollIntoView({behavior:'smooth',block:'start'}))});$('backToQuestions').addEventListener('click',()=>$('searchForm').scrollIntoView({behavior:'smooth',block:'start'}));$('reset').addEventListener('click',()=>{
  $('q').value='';
  $('marja').selectedIndex=0;
  $('section').selectedIndex=0;
  $('topic').selectedIndex=0;
  $('count').textContent='برای شروع، پرسش خود را بنویسید.';
  $('resultNav').hidden=true;
  $('results').innerHTML='<div class="item empty">پس از نوشتن پرسش و زدن دکمهٔ «نمایش پاسخ»، نتایج در این قسمت نمایش داده می‌شوند.</div>';
  $('q').focus();
});
$('helpToggle').addEventListener('click',()=>{const open=!$('help').classList.contains('open');$('help').classList.toggle('open',open);$('help').setAttribute('aria-hidden',String(!open));$('helpToggle').setAttribute('aria-expanded',String(open))});


}catch(e){
  loadDiagnostics.elapsedMs=loadDiagnostics.elapsedMs??null;
  loadDiagnostics.error=String(e&&e.stack||e);
  window.__AHKAM_DATA_READY__=false;
  window.__AHKAM_LOAD_ERROR__=String(e&&e.stack||e);
  startupStatus.textContent="بارگذاری کامل انجام نشد: "+String(e&&e.message||e)+" — گزارش فنی را باز کنید.";
  startupStatus.classList.add("failed");
}
