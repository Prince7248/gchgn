/* Login and Create account page */
var mode = "login"; // "login" or "signup"

function authScreen(msg, good){
  var su = mode === "signup";
  $("app").innerHTML =
    '<div class="auth"><div class="card"><h1>Chart of AMC</h1>' +
    '<p class="sub">' + (su ? "Create an account to start tracking contract expiry dates." : "Log in to see your contracts.") + '</p>' +
    (su ? '<label for="n">Full name</label><input id="n" autocomplete="name">' : "") +
    '<label for="e">Email</label><input id="e" type="email" autocomplete="username">' +
    '<label for="p">Password' + (su ? " (min 6 characters)" : "") + '</label><input id="p" type="password" autocomplete="' + (su ? "new" : "current") + '-password">' +
    '<button class="btn pri full" id="go">' + (su ? "Create account" : "Log in") + '</button>' +
    '<div class="err" id="er"></div>' +
    '<p style="margin:14px 0 0"><button class="btn sm" id="sw">' + (su ? "I already have an account" : "Create new account") + '</button></p></div></div>';

  if(msg){ $("er").style.color = good ? "var(--ok)" : "var(--bad)"; $("er").textContent = msg; }
  $("sw").onclick = function(){ mode = su ? "login" : "signup"; authScreen(); };
  $("go").onclick = submit;
  document.querySelectorAll("input").forEach(function(i){
    i.addEventListener("keydown", function(ev){ if(ev.key === "Enter") submit(); });
  });
}

async function submit(){
  var su = mode === "signup";
  var e = $("e").value.trim().toLowerCase(), p = $("p").value;
  if(!/^\S+@\S+\.\S+$/.test(e)) return authScreen("Enter a valid email.");

  if(su){
    var n = $("n").value.trim();
    if(!n) return authScreen("Enter your name.");
    if(p.length < 6) return authScreen("Password must be at least 6 characters.");
    var r = await sb.auth.signUp({ email: e, password: p, options: { data: { name: n } } });
    if(r.error) return authScreen(r.error.message);
    await sb.auth.signOut();
    mode = "login";
    authScreen("Account created. Please log in.", true);
  }else{
    var r2 = await sb.auth.signInWithPassword({ email: e, password: p });
    if(r2.error) return authScreen("Email or password is incorrect.");
    try{ sessionStorage.removeItem("amc_alert"); }catch(x){}
    location.href = "home.html";
  }
}

/* already logged in? go straight to home */
sb.auth.getSession().then(function(r){
  if(r.data.session) location.href = "home.html"; else authScreen();
});
