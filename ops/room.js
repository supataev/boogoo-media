const topics=[
 ['energy','Энергия',/энерг|электр|жарык|тариф|газопровод|гэс|energy|electric|oil price|power grid|gas prices/i,'Как это отразится на счёте семьи или работе мастерской?','Сверьте тариф, дату вступления и пример расчёта по квитанции.'],
 ['water','Вода и среда',/климат|суунун|суу[гнс ]|вод[аыоуе]|ледник|эколог|воздух|смог|аба ырай|climate|water|glacier|flood|pollution/i,'Кто первым заметит последствия в своём районе?','Сопоставьте замеры за одинаковый период и спросите жителя, что изменилось.'],
 ['money','Экономика',/эконом|инвест|рын[ок]|рынка|финанс|цен[аыу]|сом[ а]|банк|баа[с ]|соода|экспорт|импорт|доллар|econom|trade|inflation|tariff|exports?|banking|markets/i,'Какая часть мирового изменения может дойти до местной цены?','Уточните долю импорта и сравните цены на один товар до и после события.'],
 ['mobility','Дороги и связь',/транспорт|дорог|жол|авто|рейс|связь|интернет|авиа|traffic|aviation|flights|transport|railway/i,'Что изменится в обычном маршруте между домом и работой?','Найдите карту или расписание и проверьте маршрут с пассажиром.'],
 ['people','Здоровье и образование',/здоров|медиц|врач|больниц|школ|образован|мектеп|билим|саламат|оорукана|health|hospital|education|school/i,'Кому стало проще получить услугу и кому всё ещё трудно?','Уточните условия доступа и проверьте их у учреждения. Сохраните приватность.'],
 ['culture','Культура и спорт',/культур|спорт|кино|китеп|театр|фестив|музей|искусств|маданият|футбол|music|sport|film|museum|football/i,'Как эту историю расскажут участники из разных поколений?','Попросите каждого назвать один запомнившийся момент. Не обобщайте за всех.'],
 ['public','Общество',/выбор|шайлоо|парламент|закон|депутат|министр|укук|кенеш|кеңеш|election|parliament|legislation/i,'Какие положения подтверждены первичным документом?','Отделите действующие правила от заявлений. Для избирательных тем нужна правовая проверка.'],
 ['other','Другие темы',/./,'Какой факт здесь можно проверить независимо?','Откройте первоисточник и отделите наблюдение от предположения.']
]
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=x=>x==null?'—':Number(x).toLocaleString('ru-RU')
const stamp=t=>t?new Date(Date.parse(t)+21600000).toISOString().slice(5,16).replace(/(\d+)-(\d+)T/,'$2.$1 · '):'—'
const cat=s=>topics.find(t=>t[2].test(s))||topics.at(-1)
const link=(url,title)=>/^https:\/\/[a-z0-9.-]+\//i.test(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`:esc(title)
export function worldItems(xml){
 if(xml.length>800000)return []
 return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([,item])=>{
 const field=k=>item.split('<'+k+'>')[1]?.split('</'+k+'>')[0].replace(/^<!\[CDATA\[|\]\]>$/g,'').replaceAll('&amp;','&').trim()
 return {headline:field('title'),url:field('link'),published_at:field('pubDate')}
 }).filter(a=>a.headline&&/^https:\/\/www\.bbc\.(co\.uk|com)\/news\//.test(a.url)&&Number.isFinite(Date.parse(a.published_at))).slice(0,25)
}
async function world(){
 try{
 const r=await fetch('https://feeds.bbci.co.uk/news/world/rss.xml',{redirect:'manual',cf:{cacheEverything:true,cacheTtl:900},signal:AbortSignal.timeout(5000)})
 return r.ok?worldItems(await r.text()):[]
 }catch{return []}
}
const paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M3 18l6-7 4 3 8-10M15 4h6v6','M2 12h20M12 2a10 10 0 1 0 .01 0M12 2q-9 10 0 20q9-10 0-20','M4 20V10M12 20V4M20 20v-7','M3 5h18v5H3z M3 14h18v5H3z M7 7h1M7 16h1','M3 7h7m4 0h7M3 17h12m4 0h2M10 4v6m8 4v6']
const icon=i=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[i]}"/></svg>`
const insights=(data,n)=>{
 const list=(data.reports||[]).filter(x=>x.channel===n)
 const r=list[0]||{},prev=list.find(p=>Date.parse(r.ending)-Date.parse(p.ending)===604800000)
 const delta=prev?.views>0&&r.views!=null?Math.round((r.views/prev.views-1)*100):null
 const ig=n==='instagram'&&data.brand?.ig
 const label=n==='threads'?'Threads':'Instagram'
 return `<article class="channel"><header><h3>${label}</h3><a href="https://www.${n}.com/@boogoo.media" target="_blank" rel="noreferrer">@boogoo.media ↗</a></header>
 <small>${r.ending?'7 дней по '+esc(r.ending)+' · '+(r.origin==='manual'?'вручную':'Meta'):'Нет недельных данных'}</small>
 <div class="numbers"><div>Просмотры<strong>${num(r.views)}</strong></div><div>Реакции<strong>${num(r.interactions)}</strong></div><div>Подписчики<strong>${num(r.followers??ig?.followers)}</strong></div></div>
 ${delta==null?'':`<p>Просмотры · ${delta>0?'+':''}${delta}% к прошлой неделе</p>`}
 ${n==='threads'&&r.ending==='2026-12-27'&&data.brand?.week?bars(data.brand.week,'Просмотры по дням'):''}
 ${ig?`<p>Meta · ${esc(ig.at)} · ${num(ig.posts)} публикации<br>${num(ig.likes)} отметок «нравится» · ${num(ig.comments)} комментариев за всё время. Недельные Insights недоступны.</p>`:''}
 ${list.slice(1,5).map(x=>`<small>по ${esc(x.ending)} · ${num(x.views)} просмотров</small><br>`).join('')}</article>`.replace('instagram.com/@','instagram.com/')
}
function bars(values,label){
 const max=Math.max(1,...values)
 return `<div class="bars" role="img" aria-label="${label} · ${values.join(', ')}">${values.map((v,i)=>`<div title="${i+1} · ${v}"><small>${v}</small><i style="height:${Math.max(2,Math.round(65*v/max))}px;opacity:${v?1:.2}"></i></div>`).join('')}</div>`
}
export async function room(data,q,page){
 const views=['today','topics','world','channels','feeds','settings']
 const names=['Обзор','Темы и динамика','Мир и Кыргызстан','Соцсети','Источники','Настройки']
 const choose=(key,opts)=>opts.find(x=>String(x)===q.get(key))??opts[0]
 const view=choose('view',views), hours=choose('hours',[24,168]),limit=choose('stale',[24,12,48]),refresh=choose('refresh',[0,60,300])
 const lang=choose('lang',['all','ky','ru','en'])
 const url=(v,more={})=>'/admin?'+esc(new URLSearchParams({view:v,hours,stale:limit,refresh,lang,...more}).toString())
 const age=t=>(Date.parse(data.at)-Date.parse(t))/36e5
 const feeds=(data.feeds||[]).map(f=>({...f,state:!f.active?'Пауза':!f.last||age(f.last)>.5?'Задержка':f.status!=='ok'?'Ошибка':!f.latest||age(f.latest)>limit?'Нет свежих':'В норме'}))
 const active=feeds.filter(f=>f.active), healthy=active.filter(f=>f.state==='В норме')
 const news=(data.news||[]).filter(a=>age(a.published_at)>=0&&age(a.published_at)<=hours&&(lang==='all'||a.language===lang))
 const groups=topics.map(([key,title,,ask,check])=>{
 const items=news.filter(a=>cat(a.headline)[0]===key)
 return {key,title,ask,check,items,n:items.length,sources:new Set(items.map(a=>a.publisher)).size}
 }).sort((a,b)=>b.n-a.n)
 const ranked=groups.filter(g=>g.key!=='other'&&g.n)
 const lead=ranked[0]||groups[0]
 const selected=groups.find(g=>g.key===q.get('topic'))
 const timeline=items=>Array.from({length:hours===24?12:7},(_,i)=>items.filter(a=>Math.floor(age(a.published_at)/(hours===24?2:24))===(hours===24?11:6)-i).length)
 const story=a=>`<section><small>${stamp(a.published_at)} &nbsp; ${esc(a.publisher)} · ${esc(a.language).toUpperCase()}</small><div>${link(a.url,a.headline)}</div></section>`
 const chart=g=>`<article><header><h3>${g?g.title:'Динамика публикаций'}</h3><small>${hours===24?'Шаг 2 часа':'Шаг 24 часа'}</small></header>${bars(timeline(g?g.items:news),'Число публикаций')}<header><small>${stamp(new Date(Date.parse(data.at)-hours*36e5).toISOString())}</small><small>Сейчас</small></header></article>`
 const menu=(all=false)=>`<article><header><h3>Темы в заголовках</h3><small>Материалы</small></header>${(all?groups:ranked.slice(0,5)).map(g=>`<a class="rank ${selected===g?'chosen':''}" href="${url('topics',{topic:g.key})}"><span>${g.title}</span><i><em style="width:${100*g.n/Math.max(1,lead.n,g.n)}%"></em></i><b>${g.n}</b></a>`).join('')||'<p>Нет совпадений</p>'}<small>По ключевым словам · один заголовок в одной рубрике. Переводы учитываются отдельно.</small></article>`
 const brief=g=>`<article class="brief"><b>РЕДАКЦИОННЫЙ ВОПРОС</b><h2>${g.ask}</h2><p>${g.check}</p><small>${g.title} · ${g.n} материалов · изданий ${g.sources}</small></article>`
 const audit=data.brand?.audit||[]
 const sort=choose('sort',['views','other','reposts','likes','quotes'])
 const formats=[['IMAGE','Фото'],['TEXT_POST','Текст'],['VIDEO','Видео'],['CAROUSEL_ALBUM','Карусель']].map(([type,title])=>{
 const posts=audit.filter(a=>a.format===type).sort((a,b)=>a.views-b.views)
 const n=posts.length
 if(!n)return ''
 const med=(posts[Math.floor(n/2)].views+posts[Math.floor((n-1)/2)].views)/2
 return `<tr><td>${title}</td><td>${n}</td><td>${num(med)}</td><td>${posts.filter(p=>p.other>0).length} / ${posts.filter(p=>p.other!=null).length}</td><td>${posts.reduce((x,p)=>x+p.reposts,0)}</td></tr>`
 }).join('')
 const channels=()=>['threads','instagram'].map(n=>insights(data,n)).join('')
 const listing=(items,size=12)=>{
 const n=Math.min(Math.max(1,Number.parseInt(q.get('p'))||1),Math.max(1,Math.ceil(items.length/size)))
 const go=i=>url(view,{p:i,...selected?{topic:selected.key}:{}})
 return `<article><header><h3>Лента · ${items.length}</h3><small>${n} / ${Math.max(1,Math.ceil(items.length/size))}</small></header>${items.slice((n-1)*size,n*size).map(story).join('')||'<p>За этот период нет материалов.</p>'}<header>${n>1?`<a href="${go(n-1)}">← Новее</a>`:'<span></span>'}${n*size<items.length?`<a href="${go(n+1)}">Ранее →</a>`:''}</header></article>`
 }
 const select=(name,label,rows,current)=>`<label>${label}<select name="${name}">${rows.map(([v,t])=>`<option value="${v}" ${v===current?'selected':''}>${t}</option>`).join('')}</select></label>`
 const filter=`<form class="filters" action="/admin"><input type="hidden" name="view" value="${view==='settings'?'today':view}">${selected?`<input type="hidden" name="topic" value="${selected.key}">`:''}
 ${select('hours','Период',[[24,'24 часа'],[168,'7 дней']],hours)}
 ${select('lang','Язык ленты',[['all','Все языки'],['ky','Кыргызча'],['ru','Русский'],['en','English']],lang)}
 ${select('stale','Давность',[[12,'12 ч'],[24,'24 ч'],[48,'48 ч']],limit)}
 ${select('refresh','Обновление',[[0,'Вручную'],[60,'1 мин'],[300,'5 мин']],refresh)}
 <button>Применить</button></form>`
 const radar=`<article><h3>RADAR · Обновление каждые 15 минут</h3><div class="scroll"><table><thead><tr><th>Источник</th><th>Статус</th><th>Последний опрос</th><th>Публикация</th><th>За ${hours} ч</th></tr></thead><tbody>${feeds.map(f=>`<tr><td>${esc(f.name)} · ${esc(f.lang)}</td><td class="${f.state==='В норме'?'good':'warn'}">${f.state}</td><td>${stamp(f.last)}</td><td>${stamp(f.latest)}</td><td>${num(hours===24?f.day:f.week)}</td></tr>`).join('')}</tbody></table></div><p>Все языки · В архиве ${num(data.total)} записей. Задержка означает, что опроса не было больше 30 минут. Порог свежести публикаций — ${limit} ч.</p></article>`
 let body=''
 if(view==='today'){
 body=`<div class="tiles">${[[news.length,'За '+hours+' ч','topics'],[ranked.length,'Активных рубрик','topics'],[healthy.length+' / '+active.length,'Свежих лент','feeds'],[new Set(news.map(a=>a.publisher)).size,'Изданий в выборке','feeds']].map(([n,s,v])=>`<a href="${url(v)}"><small>${s} ↗</small><strong>${n}</strong></a>`).join('')}</div>
 <div class="split"><div>${lead.n?brief(lead):''}${chart()}${listing(news,6)}</div><div>${menu()}<header><h3>Каналы</h3><a href="${url('channels')}">Метрики →</a></header>${channels()}</div></div>`
 }else if(view==='topics'){
 const g=selected||lead
 body=`<div class="split"><div>${menu(true)}${g.n?brief(g):''}</div><div>${chart(g)}${listing(g.items)}</div></div>`
 }else if(view==='feeds')body=radar
 else if(view==='world'){
 const items=(await world()).filter(x=>age(x.published_at)<=hours&&age(x.published_at)>=0)
 const pairs=items.map(a=>({a,g:groups.find(g=>g.key===cat(a.headline)[0])})).filter(x=>x.g.key!=='other'&&x.g.n)
 body=`<article><h3>Международная лента · BBC News</h3><p>Совпадения по рубрике дают повод проверить связь. Причинная связь не установлена. Фильтр языка применяется к местным материалам.</p>${!items.length?'<a href="https://www.bbc.com/news/world">Нет свежих данных · открыть BBC ↗</a>':''}</article>
 ${pairs.slice(0,5).map(({a,g})=>`<article><b>${g.title}</b><div class="split"><div>${story({...a,publisher:'BBC News',language:'en'})}</div><div>${story(g.items[0])}</div></div><h3>${g.ask}</h3><p>${g.check}</p><a href="${url('topics',{topic:g.key})}">Все местные материалы →</a></article>`).join('')}
 <article><h3>Мир · все заголовки</h3>${items.map(a=>story({...a,publisher:'BBC News',language:'en'})).join('')}</article>`
 }else if(view==='channels'){
 body=`<div class="split"><div>${insights(data,'threads')}</div><div>${insights(data,'instagram')}</div></div>
 <article id="rank"><header><h3>Threads · По публикациям</h3><small>${stamp(data.brand?.at)} · Бишкек</small></header>
 <p>${audit.length} публикаций с метриками · ${(data.brand?.count??0)-audit.length} репостов без собственной статистики. Даты постов указаны по UTC. Показатели накопительные, без фильтра по датам. Подписчики указаны на дату замера.</p>
 <div class="numbers"><div>Просмотры<strong>${num(audit.reduce((s,x)=>s+x.views,0))}</strong></div><div>Ответы Meta<strong>${num(audit.reduce((s,x)=>s+x.replies,0))}</strong></div><div>Прямые от других<strong>${audit.some(x=>x.other==null)?'≥ ':''}${num(audit.reduce((s,x)=>s+(x.other||0),0))}</strong></div></div>
 <div class="scroll"><table><thead><tr><th>Формат</th><th>Посты</th><th>Медиана просмотров</th><th>С ответом извне / проверено</th><th>Репосты</th></tr></thead><tbody>${formats}</tbody></table></div>
 <p>Сравните лидера по просмотрам с лидером по прямым ответам. Чтобы оценить разговор, исключите продолжения от редакции. Вложенные ответы могут попадать в общий счётчик Meta.</p>
 <div class="scroll"><table><thead><tr><th>Дата</th><th>Начало публикации ↗</th>${[['views','Просмотры'],['other','От других'],['likes','Нравится'],['reposts','Репосты'],['quotes','Цитаты']].map(([k,t])=>`<th><a href="${url('channels',{sort:k})}#rank">${t} ${sort===k?'↓':''}</a></th>`).join('')}</tr></thead>
 <tbody>${[...audit].sort((a,b)=>(b[sort]??-1)-(a[sort]??-1)).map(a=>`<tr><td>${esc(a.published)}</td><td class="post">${link(a.url,a.title)}<br><small>${esc(a.format)} · ответов Meta ${num(a.replies)} · своих прямых ${num(a.own)}</small></td>${['views','other','likes','reposts','quotes'].map(k=>`<td>${num(a[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></article>
  <article><h3>Добавить недельный отчёт</h3><p>Только @boogoo.media. Укажите последний полный день периода из семи дней (UTC). Сохранение за ту же дату заменяет ручную запись. Импорт Meta защищён. Не заполняйте неизвестные поля.</p>
 ${q.get('saved')==='1'?'<p class="good">Отчёт сохранён</p>':''}
 <form class="filters" method="post" action="/admin/report">${select('network','Канал',[['threads','Threads'],['instagram','Instagram']],'threads')}<label>Конец периода<input required type="date" name="period_end"></label>
 ${[['audience','Подписчики'],['impressions','Просмотры'],['actions','Реакции']].map(([k,v])=>`<label>${v}<input type="number" name="${k}" min="0" max="2147483647"></label>`).join('')}<button>Сохранить</button></form></article>`
 }else body=`<article><h3>Отображение</h3>${filter}<p>Сохраните адрес страницы в закладках, чтобы вернуться к выбранным параметрам. Они не меняют расписание RADAR.</p></article>
 <article><h3>THE BRAINS · на вашем Mac</h3><p>Проверяйте исходное сообщение, другую точку зрения и границы доказательств. Выберите материал в ленте и перенесите его в локальную редакцию вручную.</p><a href="http://127.0.0.1:8771/" target="_blank" rel="noreferrer">Открыть редакцию на Mac ↗</a></article>${radar}`
 return page(`<style>${styles}</style><div class="workspace"><aside><div class="brand"><img src="/brand/mark-mono-white.svg" width="38" height="38" alt="">BooGoo <span>Media</span></div><nav>${views.map((v,i)=>`<a class="${v===view?'active':''}" href="${url(v)}">${icon(i)}${names[i]}</a>`).join('')}</nav><form method="post" action="/admin/logout"><button>Выйти ↗</button></form></aside>
 <main><header><div><b>СИТУАЦИОННАЯ КОМНАТА</b><h1>${names[views.indexOf(view)]}</h1></div><a class="clock" href="${url(view,selected?{topic:selected.key}:{})}">↻ &nbsp; Бишкек · ${stamp(data.at)}</a></header>
 ${['today','topics','world'].includes(view)?filter+'<p>RADAR · '+((data.news||[]).length>=800?'Выборка из 800 последних записей. ':'')+'Частота публикаций отражает освещение в СМИ. Общественное мнение требует отдельного исследования.</p>':''}
 ${body}<footer>BOOGOO MEDIA &nbsp; / &nbsp; Внутренняя панель · Сеанс до 30 минут</footer></main></div>`,200,refresh&&view!=='channels'&&view!=='settings'?{Refresh:String(refresh)}:{})
}
const styles=`
body{background:#f2f5fa;color:#16223b;max-width:none;padding:0;margin:0;font:15px/1.45 system-ui}body>header{display:none}
.workspace{display:grid;grid-template-columns:235px minmax(0,1fr)}aside{padding:30px 16px;background:#101c39;color:white;height:100vh;position:sticky;top:0;display:flex;flex-direction:column}
.brand,nav a{display:flex;align-items:center;gap:10px}.brand{padding:0 9px;font-size:20px;font-weight:750;letter-spacing:-.6px}.brand span{color:#9dadd0;margin-left:-6px;font-weight:400}
nav{margin-top:46px}nav a{padding:13px 12px;color:#bdc9e3;border-radius:10px;white-space:nowrap;margin-bottom:5px;font-size:14px;font-weight:550}nav a.active{background:#3456dd;color:white}nav a:hover,aside button:hover{background:#273f75;color:white}aside form{margin-top:auto}aside button{background:transparent;color:#ccd8f2}
main{padding:36px clamp(18px,3vw,56px);max-width:1520px;width:100%;margin:auto;min-width:0;align-self:start;margin-top:0}
h1{margin:5px 0 12px;font-weight:700}h3{margin:0;font-size:17px;letter-spacing:-.4px}b{color:#3456db;font-size:11px}a{text-decoration:none;color:#294ecb}a:hover{text-decoration:underline}
p,small,label,footer,.numbers{color:#5c6b84;font-size:13px}small{font-size:12px}footer{margin:24px 0;font-size:11px;letter-spacing:1px}
.clock,select,input,button{background:white;border:1px solid #d7dfeb;border-radius:9px;padding:9px 13px;color:#203451;font-size:14px}button{background:#274acc;color:white;border:0;padding:10px 17px}button:hover{background:#173790}
.filters{align-items:end;margin:12px 0;gap:10px}.filters label{font-size:12px}.filters input,.filters select{margin-top:4px;display:block;max-width:165px}
.tiles,.split,.numbers{display:grid;gap:18px;grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:18px}
.tiles a,article{min-width:0;background:white;border:1px solid #e1e7f1;border-radius:17px;padding:21px;box-shadow:0 3px 8px #1c366005}
.tiles a{color:#16223b}.tiles a:hover{border-color:#809cfa;text-decoration:none}strong{letter-spacing:-1px}
article{margin-bottom:18px}.split{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}.split>div{min-width:0}
.brief{background:linear-gradient(125deg,#132451,#294ba2);color:white;border:none;padding:26px}.brief b,.brief small{color:#badcff}.brief p{color:#e4edff;font-size:15px}.brief h2{font-size:clamp(22px,2vw,32px);line-height:1.2;margin:15px 0;letter-spacing:-.6px}
.rank{display:grid;grid-template-columns:1.7fr 1fr 26px;align-items:center;gap:10px;margin:17px 0;font-size:14px;color:#172d50}.rank i,.rank em{display:block;background:#edf1f9;border-radius:6px;height:8px}.rank em{background:#4d70eb}.rank b{text-align:right;font-size:14px}.rank.chosen{font-weight:750;color:#254ac5}
.bars{height:105px;display:flex;align-items:flex-end;gap:5px;margin:10px 0}.bars div{flex:1;text-align:center}.bars i{display:block;background:#4c6eef;border-radius:4px 4px 1px 1px}.bars div:last-child i{background:#109a92}
section,th,td{border-color:#e4e9f0}section{margin-bottom:6px}section div{margin-top:5px;font-weight:520}section a{color:#14284d}th{color:#567}.post{white-space:normal;min-width:240px;max-width:360px;overflow-wrap:anywhere}.scroll{overflow:auto}.good{color:#007661}.warn{color:#995600}
.channel header{margin-bottom:8px}.channel a{font-size:13px}.numbers{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:16px 0 0;font-size:12px;overflow-wrap:anywhere}.numbers strong{color:#182a4b;font-size:23px}.split header+article{margin-top:14px}
@media(max-width:1080px){.workspace{display:block}aside{position:static;height:auto;padding:13px 18px;display:grid;grid-template-columns:1fr auto}.brand{padding:0}nav{margin-top:12px;display:flex;overflow:auto;grid-row:2;grid-column:1/-1;gap:4px}nav a{padding:9px;margin:0}main{padding-top:20px}}
@media(max-width:820px){.split{display:block}.tiles{grid-template-columns:1fr 1fr;gap:10px}.tiles a,article{padding:16px}.filters{display:grid;grid-template-columns:1fr 1fr}.filters select,.filters input{max-width:100%;width:100%;min-width:0}.filters label{min-width:0}.bars small{font-size:10px}.bars{gap:2px}.numbers{font-size:11px}h1{font-size:28px}.clock{font-size:12px}main>header{gap:2px}.channel{margin-top:12px}.brief{padding:20px}}
`
