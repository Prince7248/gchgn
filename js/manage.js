/* Add / Edit / Delete page (AMC / CMC / Warranty, expiry date, and edit every field) */
var items = [];
var fields = [["company","Name of company"],["equipment","Name of equipment"],["serial","Serial no."],["dept","Department"],["person","Name of person"],["contact","Contact no."]];

async function start(){
  if(!(await requireLogin())) return;
  mountHeader("manage.html");   // navbar always at the very top of the page
  items = await loadItems();
  draw();
}

function draw(){
  var form = fields.map(function(f){return '<div><label for="f_'+f[0]+'">'+f[1]+'</label><input id="f_'+f[0]+'"></div>'}).join("") +
    '<div><label for="f_type">Contract type</label><select id="f_type"><option value="AMC">AMC</option><option value="CMC">CMC</option><option value="Warranty">Warranty</option></select></div>' +
    '<div></div>' +
    '<div><label for="f_start">Period start</label><input id="f_start" type="date"></div>' +
    '<div><label for="f_end">Period end (expiry date)</label><input id="f_end" type="date"></div>';

  var rows = items.slice().sort(function(a,b){return daysLeft(a)-daysLeft(b)}).map(function(it){
    return "<tr><td>"+esc(it.company)+"</td><td>"+esc(it.equipment)+'</td><td><select class="sel" data-type="'+it.id+'"><option value="AMC"'+(it.type==="AMC"?" selected":"")+'>AMC</option><option value="CMC"'+(it.type==="CMC"?" selected":"")+'>CMC</option><option value="Warranty"'+(it.type==="Warranty"?" selected":"")+'>Warranty</option></select></td><td><input type="date" class="dt" data-end="'+it.id+'" value="'+it.end+'"></td><td>'+status(it)+'</td><td style="white-space:nowrap"><button class="btn sm" data-edit="'+it.id+'">Edit</button> <button class="btn sm bad" data-del="'+it.id+'">Delete</button></td></tr>';
  }).join("");

  // header() removed from here: mountHeader() already added it
  $("app").innerHTML = '<div class="wrap">' +
    '<div class="panel"><h2>Add company</h2><div class="grid2">' + form + '</div><div class="err" id="fe"></div><button class="btn pri" id="save">Save company</button></div>' +
    '<div class="bar"><b>' + items.length + ' machines</b><span class="mute">Use the Type box to switch a machine between AMC, CMC and Warranty. Change the Expires on date to renew. Use Edit to change all details.</span></div>' +
    '<div class="tw"><table><thead><tr><th>Company</th><th>Equipment</th><th>Type</th><th>Expires on</th><th>Status</th><th></th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="6" class="mute">No companies yet.</td></tr>') + '</tbody></table></div></div>';

  // wireHeader() removed from here: mountHeader() already wires the buttons
  $("save").onclick = addCompany;
  document.querySelectorAll("[data-del]").forEach(function(b){ b.onclick = function(){ askDelete(+b.dataset.del); }; });
  document.querySelectorAll("[data-edit]").forEach(function(b){ b.onclick = function(){ askEdit(+b.dataset.edit); }; });
  document.querySelectorAll("[data-type]").forEach(function(s){ s.onchange = function(){ changeType(+s.dataset.type, s.value); }; });
  document.querySelectorAll("[data-end]").forEach(function(s){ s.onchange = function(){ changeEnd(+s.dataset.end, s.value); }; });
}

async function changeType(id, val){
  var r = await sb.from("companies").update({ contract_type: val }).eq("id", id);
  if(r.error){ alert("Could not change type: " + r.error.message); draw(); return; }
  items.forEach(function(i){ if(i.id === id) i.type = val; });
}

async function changeEnd(id, val){
  var it = items.filter(function(i){ return i.id === id; })[0];
  if(!it) return;
  if(!val){ alert("Please choose a valid date."); draw(); return; }
  if(it.start && it.start > val){ alert("Expiry date must be after the start date."); draw(); return; }

  var r = await sb.from("companies").update({ end_date: val }).eq("id", id);
  if(r.error){ alert("Could not change date: " + r.error.message); draw(); return; }

  it.end = val;
  draw();   // status and sorting refresh according to the new date
}

/* ---- Edit: popup with every field ---- */
function askEdit(id){
  var it = items.filter(function(i){ return i.id === id; })[0];
  if(!it) return;

  var body = fields.map(function(f){
    return '<div><label for="e_'+f[0]+'">'+f[1]+'</label><input id="e_'+f[0]+'" value="'+esc(it[f[0]])+'"></div>';
  }).join("") +
    '<div><label for="e_type">Contract type</label><select id="e_type">' +
      ["AMC","CMC","Warranty"].map(function(t){ return '<option value="'+t+'"'+(it.type===t?" selected":"")+'>'+t+'</option>'; }).join("") +
    '</select></div>' +
    '<div><label for="e_start">Period start</label><input id="e_start" type="date" value="'+it.start+'"></div>' +
    '<div><label for="e_end">Period end (expiry date)</label><input id="e_end" type="date" value="'+it.end+'"></div>' +
    '<div class="err" id="ee"></div>';

  modal("Edit company", body, [
    {label:"Cancel"},
    {label:"Save changes", cls:"pri", fn:function(){
      var v = {};
      fields.concat([["start"],["end"],["type"]]).forEach(function(f){ v[f[0]] = $("e_"+f[0]).value.trim(); });
      if(!v.company || !v.equipment || !v.end){ $("ee").textContent = "Company, equipment and expiry date are required."; return false; }
      if(!v.start) v.start = v.end;
      if(v.start > v.end){ $("ee").textContent = "Expiry date must be after the start date."; return false; }
      saveEdit(id, v);   // popup closes, save runs in the background
    }}
  ]);
}

async function saveEdit(id, v){
  var r = await sb.from("companies").update({
    company:v.company, equipment:v.equipment, serial:v.serial, dept:v.dept,
    person:v.person, contact:v.contact, start_date:v.start, end_date:v.end, contract_type:v.type
  }).eq("id", id).select().single();
  if(r.error){ alert("Could not save changes: " + r.error.message); return; }

  var n = toItem(r.data);
  items = items.map(function(i){ return i.id === id ? n : i; });
  draw();
}

async function addCompany(){
  var v = {};
  fields.concat([["start"],["end"],["type"]]).forEach(function(f){ v[f[0]] = $("f_"+f[0]).value.trim(); });
  if(!v.company || !v.equipment || !v.end){ $("fe").textContent = "Company, equipment and expiry date are required."; return; }
  if(v.start && v.start > v.end){ $("fe").textContent = "Expiry date must be after the start date."; return; }
  if(!v.start) v.start = v.end;

  var r = await sb.from("companies").insert({
    company:v.company, equipment:v.equipment, serial:v.serial, dept:v.dept,
    person:v.person, contact:v.contact, start_date:v.start, end_date:v.end, contract_type:v.type
  }).select().single();
  if(r.error){ $("fe").textContent = "Could not add: " + r.error.message; return; }

  var it = toItem(r.data);
  items.push(it);
  draw();
  var d = daysLeft(it);
  if(d >= 0 && d <= ALERT_DAYS) expiryPopup([it], "New company expires soon");
  else modal("Company added", "<p><b>"+esc(it.company)+"</b> was added as " + it.type + ". " + (d < 0 ? "Its contract has already expired." : "You will get an alert " + ALERT_DAYS + " days before " + fmt(it.end) + ".") + "</p>", [{label:"OK", cls:"pri"}]);
}

function askDelete(id){
  var it = items.filter(function(i){return i.id === id})[0];
  if(!it) return;
  modal("Delete this company?",
    "<p><b>"+esc(it.company)+"</b><br>"+esc(it.equipment)+'</p><p class="mute">It will be removed for everyone and you will not get expiry alerts for it.</p>',
    [{label:"Cancel"}, {label:"I agree, delete", cls:"bad", fn:async function(){
      var r = await sb.from("companies").delete().eq("id", id);
      if(r.error){ alert("Could not delete: " + r.error.message); return; }
      items = items.filter(function(i){return i.id !== id});
      draw();
    }}]);
}

start();