const $ = (id) => document.getElementById(id),
  app = $("app");
let s;
try {
  s = JSON.parse(localStorage.getItem("mafia-referee-v2"));
} catch {}
s ||= { phase: "setup", names: [], m: 1, d: 1, seconds: 120 };
delete s.judge;
let revealed = false,
  timer;
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const roles = { mafia: "مافيا", doctor: "طبيب", citizen: "مواطن" };
const icons = { mafia: "♠", doctor: "✚", citizen: "♟" };
function save() {
  try {
    localStorage.setItem("mafia-referee-v2", JSON.stringify(s));
  } catch {}
}
function go(p) {
  s.phase = p;
  revealed = false;
  save();
  render();
}
function btn(t, a, cl = "") {
  return `<button class="${cl}" onclick="${a}">${t}</button>`;
}
function alive() {
  return s.players.filter((p) => p.alive);
}
function options(list) {
  return list
    .map((p) => `<option value="${p.id}">${esc(p.name)}</option>`)
    .join("");
}
function reset() {
  if (confirm("إنهاء اللعبة والعودة للإعدادات؟")) {
    s = { phase: "setup", names: s.names, m: s.m, d: s.d, seconds: s.seconds };
    go("setup");
  }
}
function add() {
  let n = $("name").value.trim();
  if (!n) return;
  if (s.names.includes(n)) {
    $("err").textContent = "الاسم موجود مسبقاً";
    return;
  }
  if (s.names.length >= 30) return;
  s.names.push(n);
  save();
  render();
  $("name").focus();
}
function remove(i) {
  s.names.splice(i, 1);
  save();
  render();
}
function settings() {
  s.m = Number($("m").value);
  s.d = Number($("d").value);
  s.seconds = Number($("seconds").value);
  save();
}
function start() {
  settings();
  let n = s.names.length;
  if (
    !Number.isInteger(s.m) ||
    !Number.isInteger(s.d) ||
    !Number.isInteger(s.seconds) ||
    s.seconds < 30 ||
    s.seconds > 600 ||
    n < 4 ||
    s.m < 1 ||
    s.d < 0 ||
    s.m + s.d >= n ||
    s.m >= n - s.m
  ) {
    $("err").textContent =
      "يلزم 4 لاعبين على الأقل، ومافيا أقل من نصف اللاعبين، ومواطن واحد على الأقل.";
    return;
  }
  let r = [
    ...Array(s.m).fill("mafia"),
    ...Array(s.d).fill("doctor"),
    ...Array(n - s.m - s.d).fill("citizen"),
  ];
  for (let i = r.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  s.players = s.names.map((name, id) => ({
    name,
    id,
    role: r[id],
    alive: true,
  }));
  s.i = 0;
  s.round = 1;
  s.log = [];
  go("deal");
}
function nextDeal() {
  s.i++;
  if (s.i === s.players.length) {
    night();
  } else go("deal");
}
function night() {
  s.target = null;
  s.saved = [];
  s.doctors = alive()
    .filter((p) => p.role === "doctor")
    .map((p) => p.id);
  s.di = 0;
  go("nightIntro");
}
function mafiaPick() {
  s.target = Number($("pick").value);
  go(s.doctors.length ? "doctorPass" : "morning");
}
function doctorPick() {
  s.saved.push(Number($("pick").value));
  s.di++;
  go(s.di < s.doctors.length ? "doctorPass" : "morning");
}
function dawn() {
  let p = s.players[s.target];
  s.news = s.saved.includes(s.target)
    ? "نجا الجميع هذه الليلة."
    : `${p.name} خرج من اللعبة هذه الليلة.`;
  if (!s.saved.includes(s.target)) p.alive = false;
  s.log.push("الليلة " + s.round + ": " + s.news);
  if (win()) return;
  s.end = Date.now() + s.seconds * 1000;
  go("day");
}
function win() {
  let a = alive(),
    m = a.filter((p) => p.role === "mafia").length;
  if (!m || m >= a.length - m) {
    s.winner = m ? "المافيا" : "المواطنون";
    go("win");
    return true;
  }
  return false;
}
function voteStart() {
  go("judgeVote");
}
function judgeVote() {
  let id = $("pick").value;
  if (
    id !== "skip" &&
    !confirm("تأكيد استبعاد " + s.players[Number(id)].name + "؟")
  )
    return;
  if (id !== "skip") s.players[Number(id)].alive = false;
  s.log.push(
    "تصويت اليوم " +
      s.round +
      ": " +
      (id === "skip" ? "لا استبعاد" : s.players[Number(id)].name),
  );
  if (win()) return;
  s.round++;
  night();
}
function vote() {
  let id = $("pick").value;
  s.votes[id] = (s.votes[id] || 0) + 1;
  s.vi++;
  go(s.vi === s.voters.length ? "tally" : "votePass");
}
function tally() {
  let entries = Object.entries(s.votes).sort((a, b) => b[1] - a[1]);
  if (
    !entries.length ||
    entries[0][0] === "skip" ||
    (entries[1] && entries[0][1] === entries[1][1])
  )
    return null;
  return Number(entries[0][0]);
}
function finishVote() {
  let id = tally();
  if (id !== null) s.players[id].alive = false;
  if (win()) return;
  s.round++;
  night();
}
function reveal() {
  revealed = true;
  render();
}
function render() {
  clearInterval(timer);
  let h = "";
  let p = s.players?.[s.i];
  switch (s.phase) {
    case "setup":
      h = `<img class="mafia-art" src="mafia-art.jpg" alt="شعار المافيا"><h1>ليلة المافيا</h1><p>مين فيكم بخبّي الحقيقة؟ اجمع أصحابك وابدأ ليلة مليانة شك.</p><section><h2>اللاعبون <span class="badge">${s.names.length}/30</span></h2><div class="row"><input id="name" maxlength="30" placeholder="اسم اللاعب" onkeydown="if(event.key==='Enter')add()">${btn("إضافة", "add()")}</div>${s.names.map((n, i) => `<div class="player"><span>${i + 1}. ${esc(n)}</span>${btn("×", `remove(${i})`)}</div>`).join("")}</section><section><h2>قوانين الليلة</h2><label>عدد المافيا</label><input id="m" type="number" min="1" max="10" value="${s.m}" onchange="settings()"><label>عدد الأطباء</label><input id="d" type="number" min="0" max="10" value="${s.d}" onchange="settings()"><label>مدة النقاش بالثواني</label><input id="seconds" type="number" min="30" max="600" value="${s.seconds}" onchange="settings()"><p class="muted">الباقي مواطنون. الطبيب يستطيع حماية نفسه. التعادل يعني عدم استبعاد أحد.</p></section><div id="err" class="error"></div>${btn("ابدأ توزيع الأدوار", "start()")}`;
      break;
    case "deal":
      h = `<section class="center"><span class="badge">${s.i + 1} / ${s.players.length}</span><div class="deal-art">${revealed ? `<img src="${p.role}-art.jpg" alt="${roles[p.role]}">` : '<div class="card-back" aria-label="بطاقة مخفية">♠<small>ليلة المافيا</small></div>'}</div><h2>${esc(p.name)}</h2>${revealed ? `<div class="role deal-title">${roles[p.role]}</div><p class="deal-description">${p.role === "mafia" ? "اتفق مع المافيا على إخراج لاعب كل ليلة." : p.role === "doctor" ? "احمِ لاعباً كل ليلة." : "اكتشف المافيا وصوّت ضدها."}</p>${btn("إخفاء • اللاعب التالي", "nextDeal()")}` : `<div class="role deal-title">دور مخفي</div><p class="deal-description">الحكم: اعرض الدور لهذا اللاعب وحده أو أخبره به سراً.</p>${btn("كشف الدور", "reveal()")}`}</section>`;
      break;
    case "nightIntro":
      h = `<section class="center"><div class="symbol">☾</div><h2>الليلة ${s.round}</h2><p>يا حكم، اطلب من الجميع إغلاق عيونهم، ثم اطلب من المافيا الاستيقاظ. الهاتف يبقى معك.</p>${btn("تسجيل قرار المافيا", "go('mafia')")}</section>`;
      break;
    case "mafia":
      h = `<section><img class="mafia-art" src="mafia-art.jpg" alt="شعار المافيا"><h2>♠ قرار المافيا</h2><p>المافيا: ${alive()
        .filter((p) => p.role === "mafia")
        .map((p) => esc(p.name))
        .join(
          "، ",
        )}</p><label>سجّل اللاعب الذي أشارت إليه المافيا</label><select id="pick">${options(alive().filter((p) => p.role !== "mafia"))}</select>${btn("تأكيد الاختيار", "mafiaPick()")}</section>`;
      break;
    case "doctorPass":
      h = `<section class="center"><div class="symbol">✚</div><h2>دور الطبيب</h2><p>اطلب من المافيا إغلاق عيونهم، ثم أيقظ الطبيب وسجّل اختياره بالإشارة. إذا كان هناك أكثر من طبيب، أيقظ كل واحد بدوره.</p>${btn("تسجيل حماية الطبيب", "go('doctor')")}</section>`;
      break;
    case "doctor":
      h = `<section><h2>✚ حماية لاعب</h2><p>الطبيب: ${esc(s.players[s.doctors[s.di]].name)}</p><select id="pick">${options(alive())}</select>${btn("تأكيد الاختيار", "doctorPick()")}</section>`;
      break;
    case "morning":
      h = `<section class="center"><div class="symbol">☀</div><h2>أشرقت الشمس</h2><p>اطلب من الجميع إغلاق عيونهم أولاً ثم أعلن الصباح.</p>${btn("إعلان نتيجة الليلة", "dawn()")}</section>`;
      break;
    case "day":
      h = `<section class="center"><span class="badge">اليوم ${s.round}</span><h2>${esc(s.news)}</h2><p>أعلن النتيجة للاعبين وابدأ النقاش الشفهي.</p><div class="timer" id="clock"></div>${btn("تسجيل نتيجة التصويت", "voteStart()")}</section><section><h2>اللاعبون</h2>${s.players.map((p) => `<div class="player ${p.alive ? "" : "dead"}">${esc(p.name)}</div>`).join("")}</section>`;
      break;
    case "judgeVote":
      h = `<section><h2>نتيجة التصويت الشفهي</h2><p>اطلب من اللاعبين التصويت، ثم اختر من حصل على أعلى عدد أصوات. في حالة التعادل اختر لا استبعاد.</p><select id="pick"><option value="skip">لا استبعاد / تعادل</option>${options(alive())}</select>${btn("اعتماد النتيجة", "judgeVote()")}${btn("رجوع للنقاش", "go('day')", "secondary")}</section>`;
      break;
    case "votePass":
      h = `<section class="center"><span class="badge">${s.vi + 1} / ${s.voters.length}</span><h2>${esc(s.players[s.voters[s.vi]].name)}</h2><p>مرّر الهاتف لهذا اللاعب للتصويت بسرية.</p>${btn("صوّت الآن", "go('vote')")}</section>`;
      break;
    case "vote":
      h = `<section><h2>مين بتشك فيه؟</h2><select id="pick">${options(alive().filter((p) => p.id !== s.voters[s.vi]))}<option value="skip">امتناع</option></select>${btn("تأكيد التصويت", "vote()")}</section>`;
      break;
    case "tally": {
      let id = tally();
      h = `<section><h2>نتيجة التصويت</h2>${Object.entries(s.votes)
        .map(
          ([id, n]) =>
            `<div class="player">${id === "skip" ? "امتناع" : esc(s.players[id].name)} <b>${n}</b></div>`,
        )
        .join(
          "",
        )}<p>${id === null ? "لا أحد يخرج بسبب التعادل أو الامتناع." : esc(s.players[id].name) + " خرج من اللعبة."}</p>${btn("متابعة", "finishVote()")}</section>`;
      break;
    }
    case "win":
      h = `<section class="center"><div class="symbol">♛</div><h2>فاز ${s.winner}!</h2><p>انكشفت الحقيقة.</p>${s.players.map((p) => `<div class="player">${esc(p.name)} <b>${roles[p.role]}</b></div>`).join("")}${btn("لعبة جديدة", "reset()")}</section>`;
      break;
  }
  if (!["setup", "deal", "win"].includes(s.phase)) {
    h =
      `<div class="badge">لوحة الحكم • الجولة ${s.round}</div>` +
      h +
      `<section><h2>الأدوار السرية</h2><p class="muted">للحكم فقط — لا تعرض الشاشة للاعبين</p>${s.players.map((p) => `<div class="player ${p.alive ? "" : "dead"}"><span>${esc(p.name)}</span><b class="${p.role}">${icons[p.role]} ${roles[p.role]} · ${p.alive ? "حي" : "مستبعد"}</b></div>`).join("")}</section><section><h2>سجل الأحداث</h2>${s.log.map((x) => `<p>${esc(x)}</p>`).join("") || "<p>لا أحداث بعد.</p>"}</section>`;
  }
  app.innerHTML =
    h +
    (s.phase !== "setup" && s.phase !== "win"
      ? btn("إنهاء اللعبة", "reset()", "secondary")
      : "");
  if (s.phase === "day") {
    let tick = () => {
      let t = Math.max(0, Math.ceil((s.end - Date.now()) / 1000));
      $("clock").textContent =
        `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    };
    tick();
    timer = setInterval(tick, 250);
  }
}
render();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
