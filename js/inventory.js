/* Inventory page: every column, original chart order, AMC / CMC / Warranty filter, print with fixed logo */
var items = [], filter = "ALL";
var LOGO_FILE = "images/logo.png";   // fixed logo from the project folder
var NAME_KEY = "gch_name";

function getName(){ try{ return localStorage.getItem(NAME_KEY) || "Green City Hospital"; }catch(e){ return "Green City Hospital"; } }

async function start(){
  if(!(await requireLogin())) return;
  mountHeader("inventory.html");   // navbar always at the very top of the page
  items = await loadItems();
  items.sort(function(a,b){return a.id - b.id});   // same order as the paper chart
  draw();
}

function lines(s, re){ return esc(s).replace(re, "<br>"); }

function draw(){
  var shown = byType(items, filter);
  var rows = shown.map(function(it,i){
    return "<tr>" +
      '<td class="nw">' + (i+1) + "</td>" +
      '<td class="nw">' + typeTag(it) + "</td>" +
      '<td class="c-co">' + esc(it.company) + "</td>" +
      '<td class="c-eq">' + lines(it.equipment, /;\s*/g) + "</td>" +
      '<td class="c-sn">' + lines(it.serial, /[;,]\s*/g) + "</td>" +
      '<td class="c-dp">' + esc(it.dept) + "</td>" +
      '<td class="c-pe">' + esc(it.person) + "</td>" +
      '<td class="nw">' + esc(it.contact) + "</td>" +
      '<td class="nw">' + fmt(it.start) + "</td>" +
      '<td class="nw">' + fmt(it.end) + "</td>" +
      '<td class="nw">' + status(it) + "</td></tr>";
  }).join("");

  var d = new Date();
  var printed = d.getDate() + "/" + (d.getMonth()+1) + "/" + d.getFullYear();
  var what = filter === "ALL" ? "All records" : filter + " records";

  // print-only heading (hidden on screen, centered logo + name when printing)
  var printHead = '<div class="print-head">' +
    '<img class="p-logo" src="' + LOGO_FILE + '" alt="Logo" onerror="this.style.display=\'none\'">' +
    '<div class="p-text"><div class="p-name">' + esc(getName()) + '</div>' +
    '<div class="p-sub">Inventory &ndash; ' + what + ' (' + shown.length + ') &nbsp;|&nbsp; Printed on ' + printed + '</div></div></div>';

  var tools = '<div class="bar no-print"><b>Inventory</b><span class="mute">' + shown.length + ' records</span>' +
    '<span class="tools">' +
    '<button class="btn sm" id="chName">Edit name</button>' +
    '<button class="btn sm pri" id="prt">Print</button>' +
    '</span></div>';

  // header() removed from here: mountHeader() already added it
  $("app").innerHTML = '<div class="wrap wide"><div class="no-print">' + filterBar(filter, items) + '</div>' +
    printHead + tools +
    '<div class="tw inv"><table class="inv"><thead><tr><th>S. No.</th><th>Type</th><th>Name of Company</th><th>Name of Equipment</th><th>Serial no.</th><th>Department</th><th>Name of Person</th><th>Contact No.</th><th>Period start</th><th>Period end</th><th>Status</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="11" class="mute">Nothing to show here.</td></tr>') +
    '</tbody></table></div></div>';

  // wireHeader() removed from here: mountHeader() already wires the buttons
  wireFilter(function(f){ filter = f; draw(); });

  $("prt").onclick = function(){ window.print(); };
  $("chName").onclick = function(){
    var n = prompt("Hospital name for the print heading:", getName());
    if(n === null) return;
    n = n.trim();
    try{ if(n) localStorage.setItem(NAME_KEY, n); else localStorage.removeItem(NAME_KEY); }catch(e){}
    draw();
  };
}

start();