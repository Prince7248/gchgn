
/* Shared code used by every page */
var sb;
try {
  sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (e) {
  document.body.innerHTML = '<div style="padding:24px;font-family:sans-serif"><h2>Setup needed</h2><p>Open js/config.js and paste your Supabase Project URL and anon key. Then refresh.</p><p>Error: ' + e.message + '</p></div>';
  throw e;
}
var ALERT_DAYS = 15;

function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function iso(s){var p=s.split("/");return p[2]+"-"+p[1]+"-"+p[0]}
function fmt(s){var p=s.split("-");return p[2]+"/"+p[1]+"/"+p[0]}
function today(){var d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())}
function daysLeft(it){var p=it.end.split("-");return Math.round((Date.UTC(+p[0],+p[1]-1,+p[2])-today())/864e5)}
function status(it){
  var d=daysLeft(it);
  if(d<0)return '<span class="tag t-bad">Expired</span>';
  if(d<=ALERT_DAYS)return '<span class="tag t-warn">Expires in '+d+(d===1?" day":" days")+'</span>';
  return '<span class="tag t-ok">Active</span>';
}
function typeTag(it){return '<span class="tag t-'+it.type.toLowerCase()+'">'+it.type+'</span>'}
function soon(items){return items.filter(function(it){var d=daysLeft(it);return d>=0&&d<=ALERT_DAYS}).sort(function(a,b){return daysLeft(a)-daysLeft(b)})}

/* ---- AMC / CMC filter ---- */
function byType(items,f){return f==="ALL"?items:items.filter(function(i){return i.type===f})}
function filterBar(cur,items){
  var n={ALL:items.length,AMC:0,CMC:0,Warranty:0};
  items.forEach(function(i){n[i.type]++});
  return '<div class="filters">'+["ALL","AMC","CMC","Warranty"].map(function(k){
    return '<button class="btn sm '+(k===cur?"on":"")+'" data-f="'+k+'">'+(k==="ALL"?"All":k)+' ('+n[k]+')</button>';
  }).join("")+'</div>';
}
function wireFilter(fn){document.querySelectorAll("[data-f]").forEach(function(b){b.onclick=function(){fn(b.dataset.f)}})}

/* ---- database ---- */
function toItem(r){return{id:r.id,company:r.company,equipment:r.equipment,serial:r.serial||"",dept:r.dept||"",person:r.person||"",contact:r.contact||"",start:r.start_date||r.end_date,end:r.end_date,type:r.contract_type||"AMC"}}
async function loadItems(){
  var r=await sb.from("companies").select("*").order("end_date");
  if(r.error){alert("Could not load data: "+r.error.message);return[]}
  if(r.data.length===0){
    var rows=raw.map(function(x){return{company:x[0],equipment:x[1],serial:x[2],dept:x[3],person:x[4],contact:x[5],start_date:iso(x[6]),end_date:iso(x[7])}});
    var s=await sb.from("companies").insert(rows).select();
    if(s.error){alert("Could not add starting data: "+s.error.message);return[]}
    return s.data.map(toItem);
  }
  return r.data.map(toItem);
}

/* ---- login check ---- */
async function requireLogin(){
  var r=await sb.auth.getSession();
  if(!r.data.session){location.href="login.html";return null}
  return r.data.session;
}

/* ---- top bar ---- */
function header(active){
  var links=[["home.html","Home"],["inventory.html","Inventory"],["manage.html","Add / Delete"]];
  return '<header><h1>Chart of AMC</h1><nav>'+links.map(function(l){return '<a class="btn '+(l[0]===active?"on":"")+'" href="'+l[0]+'">'+l[1]+'</a>'}).join("")+'<button class="btn" id="out">Log out</button></nav></header>';
}
function wireHeader(){
  $("out").onclick=async function(){
    await sb.auth.signOut();
    try{sessionStorage.removeItem("amc_alert")}catch(e){}
    location.href="login.html";
  };
}
/* NEW: always puts the navbar at the very top of the page.
   Use this in home.js / inventory.js / manage.js instead of
   adding header() at the end of the page content. */
function mountHeader(active){
  var old=document.querySelector("body > header");
  if(old)old.remove();
  document.body.insertAdjacentHTML("afterbegin",header(active));
  wireHeader();
}

/* ---- popups ---- */
function modal(title,body,acts){
  var o=document.createElement("div");o.className="ov";
  o.innerHTML='<div class="modal" role="dialog" aria-modal="true"><h2>'+title+'</h2><div>'+body+'</div><div class="acts"></div></div>';
  var a=o.querySelector(".acts");
  acts.forEach(function(x){var b=document.createElement("button");b.className="btn "+(x.cls||"");b.textContent=x.label;b.onclick=function(){if(!x.fn||x.fn(o)!==false)o.remove()};a.appendChild(b)});
  document.body.appendChild(o);
  var f=o.querySelector("button.pri,button");if(f)f.focus();
  return o;
}
function expiryPopup(list,heading){
  var l=list.map(function(it){var d=daysLeft(it);return "<li>"+typeTag(it)+" <b>"+esc(it.company)+"</b><br>"+esc(it.equipment)+'<br><span class="mute">Expires '+fmt(it.end)+" ("+(d===0?"today":d+(d===1?" day":" days")+" left")+")</span></li>"}).join("");
  modal(heading,"<ul>"+l+"</ul>",[{label:"Got it",cls:"pri"}]);
}
function alertOnce(items){
  var s=soon(items);if(!s.length)return;
  try{if(sessionStorage.getItem("amc_alert"))return;sessionStorage.setItem("amc_alert","1")}catch(e){}
  expiryPopup(s,"Expiring within "+ALERT_DAYS+" days");
}