/* Home page: companies sorted by nearest expiry, with AMC / CMC filter */
var items = [], filter = "ALL";

async function start(){
  if(!(await requireLogin())) return;
  mountHeader("home.html");   // navbar always at the very top of the page
  items = await loadItems();
  draw();
  alertOnce(items);
}

function draw(){
  var shown = byType(items, filter);
  var expired = shown.filter(function(i){return daysLeft(i) < 0}).length;
  var soonCount = soon(shown).length;

  var rows = shown.slice().sort(function(a,b){return daysLeft(a)-daysLeft(b)}).map(function(it){
    return "<tr><td>"+typeTag(it)+"</td><td>"+esc(it.company)+"</td><td>"+esc(it.equipment)+"</td><td>"+esc(it.dept)+"</td><td>"+fmt(it.end)+"</td><td>"+status(it)+"</td></tr>";
  }).join("");

  // header() removed from here: mountHeader() already added it
  $("app").innerHTML = '<div class="wrap">' + filterBar(filter, items) +
    '<div class="bar"><div><b>' + shown.length + ' machines</b> <span class="mute">sorted by nearest expiry</span></div>' +
    '<div class="mute">' + soonCount + ' expiring within ' + ALERT_DAYS + ' days, ' + expired + ' already expired</div></div>' +
    '<div class="tw"><table><thead><tr><th>Type</th><th>Company</th><th>Equipment</th><th>Department</th><th>Expires on</th><th>Status</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="6" class="mute">Nothing to show here.</td></tr>') +
    '</tbody></table></div></div>';
  // wireHeader() removed from here: mountHeader() already wires the buttons
  wireFilter(function(f){ filter = f; draw(); });
}

start()
