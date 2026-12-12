const $=id=>document.getElementById(id), app=$('app');const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};let selectedTopic = 'عشوائي', selectedVote = null;
let names=read('layali-names',[]),view='names',u={},c={},timer;const b=(t,a,cl='',disabled=false)=>`<button class="${cl}" onclick="${a}" ${disabled?'disabled':''}>${t}</button>`;const opt=(a)=>a.map(x=>`<option>${esc(x)}</option>`).join('');const rand=a=>a[Math.floor(Math.random()*a.length)];function go(v){clearInterval(timer);view=v;render()}function add(){let n=$('name').value.trim();if(!n||names.includes(n)||names.length>=30)return;names.push(n);store('layali-names',names);render();$('name').focus()}function remove(i){names.splice(i,1);store('layali-names',names);render()}function draw(game,cat,exclude=[]){let data=game==='u'?undercoverData:charadesData;let pool=(cat==='عشوائي'?Object.entries(data):[[cat,data[cat]]]).flatMap(([k,vs])=>vs.map(v=>({k,v})));let key='layali-used-'+game,used=read(key,[]);let eligible=pool.filter(x=>!exclude.includes(x.v)&&!used.includes(x.v));if(!eligible.length){const reset=new Set(pool.map(x=>x.v));used=used.filter(x=>!reset.has(x));eligible=pool.filter(x=>!exclude.includes(x.v))}if(!eligible.length)return null;let x=rand(eligible);used.push(x.v);store(key,used);return x}function home(){if(names.length<3){$('err').textContent='أضف ثلاثة لاعبين على الأقل';return}go('menu')}const topicIcons = {'عشوائي':'🎲','أكل':'🍔','لبس':'👕','حيوانات':'🐾','مهن':'🛠️','أماكن':'🏙️','أدوات البيت':'🏠','فواكه وخضار':'🍉','مواصلات':'🚗','رياضة':'⚽','أشياء وتقنية':'📱','بلاد ومدن':'🌍'};
function chooseTopic(i) {
    selectedTopic = ['عشوائي', ...Object.keys(undercoverData)][i];
    render();
}
function chooseVote(i) {
    if (view !== 'uVote' || i === u.voter || !names[i]) return;
    selectedVote = i;
    render();
}
function startU(){u={cat:selectedTopic,i:0,show:false,outsider:Math.floor(Math.random()*names.length)};u.word=draw('u',u.cat).v;go('uDeal')}function revealU(){u.show=true;render()}function shuffleU(list) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}
function nextU() {
    u.i++;
    u.show = false;
    if (u.i < names.length) return go('uDeal');
    const order = shuffleU(names.map((_, i) => i));
    u.questions = [1, -1].map(step => shuffleU(order.map((from, i) => ({from, to: order[(i + step + order.length) % order.length]}))));
    u.round = 0;
    u.q = 0;
    go('uTalk');
}
function nextQuestionU() {
    u.q++;
    if (u.q < names.length) return go('uTalk');
    go('uRoundEnd');
}
function secondRoundU() {
    u.round = 1;
    u.q = 0;
    go('uTalk');
}
function startVoteU() {
    selectedVote = null;
    u.voter = names.length - 1;
    u.votes = names.map(() => 0);
    go('uVotePass');
}
function castVoteU() {
    const id = selectedVote;
    if (view !== 'uVote' || id === null || !Number.isInteger(id) || id < 0 || id >= names.length || id === u.voter) return;
    u.votes[id]++;
    selectedVote = null;
    u.voter--;
    if (u.voter >= 0) return go('uVotePass');
    const max = Math.max(...u.votes);
    const leaders = u.votes.map((v,i) => v === max ? i : -1).filter(i => i >= 0);
    u.accused = leaders.length === 1 ? leaders[0] : -1;
    go('uVoteResult');
}
function guessU() {
    go(u.accused === u.outsider ? 'uGuess' : 'uResult');
}
function finishU(correct){u.correct=correct;go('uResult')}function startC(){let a=$('teamA').value.trim()||'الفريق الأول',d=$('teamB').value.trim()||'الفريق الثاني';let teams=[[],[]];names.forEach((n,i)=>teams[Number($('team'+i).value)].push(n));if(teams.some(t=>!t.length)){ $('err').textContent='لازم كل فريق يكون فيه لاعب';return}c={labels:[a,d],teams,cat:$('cat').value,seconds:Number($('seconds').value),rounds:Number($('rounds').value),turn:0,score:[0,0],actors:[0,0]};go('cReady')}function beginC(){c.seen=[];c.card=draw('c',c.cat);c.seen.push(c.card.v);c.end=Date.now()+c.seconds*1000;go('cPlay')}function changeC(){if(c.seen.length>=3||Date.now()>=c.end)return;let x=draw('c',c.cat,c.seen);if(x){c.card=x;c.seen.push(x.v);render()}}function finishC(ok){if(view!=='cPlay')return;if(ok&&Date.now()<c.end)c.score[c.turn%2]++;c.actors[c.turn%2]++;c.turn++;go(c.turn>=c.rounds*2?'cWin':'cReady')}function scores(){return `<div class="row">${c.labels.map((n,i)=>`<section class="center"><div>${esc(n)}</div><div class="score gold">${c.score[i]}</div></section>`).join('')}</div>`}function render(){clearInterval(timer);let h='';switch(view){case 'names':h=`<h1>ليالي الشطورة</h1><p>جمعتكم أحلى. أضيفوا أسماء اللاعبين مرة واحدة.</p><section><h2>اللاعبون (${names.length})</h2><div class="row"><input id="name" maxlength="30" placeholder="اسم اللاعب" onkeydown="if(event.key==='Enter')add()">${b('إضافة','add()','small')}</div>${names.map((n,i)=>`<div class="person">${esc(n)}${b('×',`remove(${i})`)}</div>`).join('')}<p id="err" class="error"></p>${b('اختاروا اللعبة','home()')}</section>`;break;case 'menu':h=`<h1>اختاروا لعبتكم</h1><p>${names.length} لاعبين جاهزين</p><a class="tile" href="games/mafia/index.html"><img src="mafia-cover.jpg"><div><h2>♠ ليلة المافيا</h2><p>الخداع والذكاء وكشف المافيا • حكم</p></div></a><button class="tile" onclick="go('uSetup')"><img src="undercover.svg"><div><h2>خارج الموضوع</h2><p>الكل بعرف الكلمة إلا واحد!</p></div></button><button class="tile" onclick="go('cSetup')"><img src="charades.svg"><div><h2>مثّلها</h2><p>فريقان • تمثيل صامت • تحدي الوقت</p></div></button>${b('تعديل الأسماء',"go('names')",'secondary')}`;break;case 'uSetup':h=`<h1>خارج الموضوع</h1><section><p>اختاروا موضوعاً. لاعب واحد لن يعرف الكلمة، والباقي يعرفونها. مرروا الهاتف بسرية.</p><h2>اختاروا الموضوع</h2><div class="choice-grid">${['عشوائي',...Object.keys(undercoverData)].map((cat,i)=>`<button type="button" class="choice topic ${selectedTopic===cat?'chosen':''}" aria-pressed="${selectedTopic===cat}" onclick="chooseTopic(${i})"><span class="choice-icon">${topicIcons[cat]||'✨'}</span><strong>${esc(cat)}</strong><small>${cat==='عشوائي'?'كل التصنيفات':undercoverData[cat].length+' كلمة'}</small></button>`).join('')}</div>${b('وزّع الكلمات','startU()')}</section>`;break;case 'uDeal':h=`<section class="center"><div class="tag">${u.i+1} / ${names.length}</div><h2>${esc(names[u.i])}</h2><div class="secret">${u.show?(u.i===u.outsider?'أنت خارج الموضوع!':esc(u.word)):'؟'}</div>${b(u.show?'إخفاء • التالي':'كشف البطاقة',u.show?'nextU()':'revealU()')}</section>`;break;case 'uTalk': {
    const pair = u.questions[u.round][u.q];
    h = `<section class="center"><div class="tag">جولة ${u.round+1} / 2 • سؤال ${u.q+1} / ${names.length}</div><h2>${esc(names[pair.from])}</h2><p>لازم يسأل</p><div class="secret">${esc(names[pair.to])}</div><p>اسأل سؤال غير مباشر بدون كشف الكلمة.</p>${b('التالي','nextQuestionU()')}</section>`;
    break;
}
case 'uRoundEnd':
    h = `<section class="center"><h2>انتهت الجولة ${u.round+1}</h2><p>الكل سأل وانسأل مرة في هذه الجولة.</p>${u.round===0?b('الجولة الثانية','secondRoundU()'):''}${b('الذهاب للتصويت','startVoteU()','secondary')}</section>`;
    break;
case 'uVotePass':
    h = `<section class="center"><div class="tag">تصويت ${names.length-u.voter} / ${names.length}</div><h2>${esc(names[u.voter])}</h2><p>مرّر الهاتف لهذا اللاعب فقط.</p>${b('ابدأ التصويت',"go('uVote')")}</section>`;
    break;
case 'uVote':
    h = `<section><h2>${esc(names[u.voter])}، مين خارج الموضوع؟</h2><p>اختار الشخص اللي بتشك فيه، ثم أكد اختيارك.</p><div class="choice-grid">${names.map((n,i)=>i===u.voter?'':`<button type="button" class="choice voter ${selectedVote===i?'chosen':''}" aria-pressed="${selectedVote===i}" onclick="chooseVote(${i})"><span class="avatar">${esc(n.trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join(''))}</span><strong>${esc(n)}</strong><small>${selectedVote===i?'✓ تم الاختيار':'اضغط للاختيار'}</small></button>`).join('')}</div>${b('تأكيد التصويت','castVoteU()','',selectedVote===null)}</section>`;
    break;
case 'uVoteResult': {
    const caught = u.accused === u.outsider;
    const highest = Math.max(...u.votes);
    const leaders = names.filter((_, i) => u.votes[i] === highest);
    h = `<section><h2>نتيجة التصويت</h2>
        ${names.map((n,i)=>`<div class="person">${esc(n)} <b>${u.votes[i]}</b></div>`).join('')}
        <div class="result-card majority-card">
            <span>${u.accused === -1 ? 'تعادل في أعلى الأصوات بين:' : 'الأغلبية صوتت على:'}</span>
            <strong>${esc(leaders.join('، '))}</strong>
            <small>${highest} أصوات${u.accused === -1 ? ' لكل لاعب' : ''}</small>
        </div>
        <div class="result-card ${caught ? 'caught-card' : 'sneaky-card'}">
            <div class="result-emoji">${caught ? '🤡' : '😈'}</div>
            <span>${caught ? 'المتهم الطاقع هو:' : 'المتهم الخبيث هو:'}</span>
            <strong>${esc(names[u.outsider])}</strong>
        </div>
        ${b('متابعة','guessU()')}</section>`;
    break;
}
case 'uGuess':h=`<section class="center"><h2>مسكتوا خارج الموضوع!</h2><p>${esc(names[u.outsider])}، خمن الكلمة بصوت عالٍ قبل كشفها.</p>${b('كشف الكلمة',"go('uCheck')")}</section>`;break;case 'uCheck':h=`<section class="center"><h2>${esc(u.word)}</h2><p>هل خمنها بشكل صحيح؟</p>${b('نعم','finishU(true)','green')}${b('لا','finishU(false)','red')}</section>`;break;case 'uResult':h=`<section class="center"><h1>${u.accused!==u.outsider||u.correct?'فاز خارج الموضوع!':'فاز اللاعبون!'}</h1><p>خارج الموضوع: ${esc(names[u.outsider])}</p><div class="secret">${esc(u.word)}</div>${b('جولة جديدة',"go('uSetup')")}</section>`;break;case 'cSetup':h=`<h1>مثّلها</h1><section><label>اسم الفريق الأول</label><input id="teamA" value="الفريق الأول"><label>اسم الفريق الثاني</label><input id="teamB" value="الفريق الثاني"><h2>توزيع اللاعبين</h2>${names.map((n,i)=>`<div class="row"><span>${esc(n)}</span><select id="team${i}"><option value="0" ${i%2?'':'selected'}>الأول</option><option value="1" ${i%2?'selected':''}>الثاني</option></select></div>`).join('')}<label>التصنيف</label><select id="cat">${opt(['عشوائي',...Object.keys(charadesData)])}</select><label>وقت الدور</label><select id="seconds"><option>30</option><option selected>60</option><option>90</option><option>120</option></select><label>عدد الأدوار لكل فريق</label><select id="rounds"><option>3</option><option selected>5</option><option>10</option></select><p id="err" class="error"></p>${b('ابدأ','startC()')}</section>`;break;case 'cReady':{let t=c.turn%2;h=scores()+`<section class="center"><div class="tag">الجولة ${Math.floor(c.turn/2)+1} / ${c.rounds}</div><h2>${esc(c.labels[t])}</h2><p>الممثل: ${esc(c.teams[t][c.actors[t]%c.teams[t].length])}</p><p>معك ثلاث بطاقات كحد أقصى، تغييرين فقط. لا كلام ولا أصوات.</p>${b('كشف البطاقة وبدء الوقت','beginC()')}</section>`;break}case 'cPlay':h=scores()+`<section class="center"><div id="clock" class="clock"></div><div class="tag">${esc(c.card.k)} • البطاقة ${c.seen.length}/3</div><div class="secret">${esc(c.card.v)}</div>${b('تغيير البطاقة • باقي '+(3-c.seen.length),'changeC()','secondary',c.seen.length>=3)}${b('عرفوها +1','finishC(true)','green')}${b('إنهاء الدور','finishC(false)','red')}</section>`;break;case 'cWin':h=scores()+`<section class="center"><h1>${c.score[0]===c.score[1]?'تعادل!':'فاز '+esc(c.labels[c.score[0]>c.score[1]?0:1])}</h1>${b('لعبة جديدة',"go('cSetup')")}</section>`;break}if(!['names','menu'].includes(view))h+=b('قائمة الألعاب',"if(confirm('العودة لقائمة الألعاب؟'))go('menu')",'secondary');app.innerHTML=h;if(view==='cPlay'){let tick=()=>{let t=Math.max(0,Math.ceil((c.end-Date.now())/1000));$('clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');if(!t)finishC(false)};timer=setInterval(tick,200);tick()}}render();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.error);
