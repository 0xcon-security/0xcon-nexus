'use strict';
const $=id=>document.getElementById(id),agents=['Claude Code','Muse','ChatGPT','Copilot','Grok','Gemini','Other'],colors=['#ffb26e','#c391ff','#4de9ff','#75aaff','#ff759b','#53efb8','#b2bfd5'],statuses=['queued','in_progress','review','blocked','done','archived'];
const label=v=>String(v??'unknown').replaceAll('_',' '),fmt=v=>v?new Date(v).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—',short=v=>new Date(v).toLocaleTimeString([],{hour12:false}),num=v=>Number(v).toLocaleString(),tone=v=>['success','merged','done','active','ok','low'].includes(v)?'good':['failure','failed','startup_failure','blocked','critical','high','cancelled','timed_out','action_required','canceled'].includes(v)?'bad':['review','stale','pending','queued','medium','unavailable','skipped','partial','syncing'].includes(v)?'warn':'';
function el(tag,cls='',text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}function svg(tag,attrs={},text){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;}const badge=v=>el('span','tag '+tone(v),label(v));
function empty(p,title,body){const x=el('div','empty');x.append(el('b','',title),el('span','',body));p.append(x);}function row(p,title,detail,status,url){const r=el('div','row'),m=el('div','row-main');if(url){const a=el('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.append(el('b','',title+' ↗'));m.append(a);}else m.append(el('b','',title));if(detail)m.append(el('small','',detail));r.append(m);if(status)r.append(badge(status));p.append(r);return r;}
let d=null,editing=null,paused=false,refreshing=false,noticeTimer,rendered={};function notice(v){$('notice').textContent=v;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,4500);}function changed(k,v){const s=JSON.stringify(v);if(rendered[k]===s)return false;rendered[k]=s;return true;}
async function post(path,data={}){if(!d)throw Error('NEXUS is not connected.');const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json','x-nexus-token':d.csrf},body:JSON.stringify(data)});if(!r.ok){let e;try{e=await r.json();}catch{}throw Error(e?.error||'Request failed.');}return r;}
async function mutate(path,data){try{await post(path,data);await poll(true);return true;}catch(e){notice(e.message);return false;}}
function stateOf(name){const list=d.sessions.filter(s=>s.agent===name);return list.some(s=>s.state==='active')?'active':list.some(s=>s.state==='stale')?'stale':list.length?'idle':'unavailable';}
function renderAgents(){if(!changed('agents',d.sessions))return;const p=$('agents'),q=$('sessions');p.replaceChildren();q.replaceChildren();for(let i=0;i<agents.length;i++){const name=agents[i],list=d.sessions.filter(s=>s.agent===name),a=stateOf(name);const r=el('div','row'),m=el('div','row-main');r.append(el('span','agent-symbol agent-'+i,name.split(' ').map(v=>v[0]).join('').slice(0,2)));m.append(el('b','',name),el('small','',list.length?`${list.length} retained session${list.length===1?'':'s'} · ${list[0].source}`:name==='Claude Code'?'Hook not observed':'Manual / adapter only'));r.append(m,badge(a==='unavailable'?'no feed':a));p.append(r);}for(const s of d.sessions.slice(0,20))row(q,s.agent+' · '+s.id.slice(0,8),fmt(s.at)+' · '+s.tools+' tool events',s.state);if(!q.children.length)empty(q,'No observed sessions','Enable the Claude hook or an opt-in adapter.');}
function renderOrders(force=false){if(!d)return;const p=$('order-list');const filter=$('order-filter').value,agentFilter=$('order-agent-filter').value,query=$('order-query').value.trim().toLowerCase();if(!force&&(p.contains(document.activeElement)||!changed('orders',[d.tasks,filter,agentFilter,query])))return;const tasks=d.tasks.filter(t=>(filter==='all'?t.status!=='archived':t.status===filter)&&(agentFilter==='all'||t.agent===agentFilter)&&[t.title,t.agent,t.notes].join(' ').toLowerCase().includes(query));p.replaceChildren();if(!tasks.length){empty(p,'No matching work orders','Create an assignment or change the filter.');return;}for(const t of tasks){const card=el('article','order-card '+t.priority),m=el('div','meta');m.append(el('span','agent-'+agents.indexOf(t.agent),t.agent.toUpperCase()),badge(t.priority));card.append(m,el('h3','',t.title));if(t.notes)card.append(el('p','',t.notes));if(Number.isInteger(t.progress))card.append(el('small','reported-progress',`Reported: ${t.progress}% · ${fmt(t.updated)}`));const a=el('div','order-actions'),sel=el('select');sel.setAttribute('aria-label','Status for '+t.title);for(const st of statuses){const o=el('option','',label(st));o.value=st;o.selected=st===t.status;sel.append(o);}sel.onchange=async()=>{sel.disabled=true;const ok=await mutate('/api/tasks/'+t.id,{status:sel.value});if(!ok)sel.value=t.status;sel.disabled=false;renderOrders(true);};const b=el('button','','Edit');b.onclick=()=>openOrder(t);a.append(sel,b);if(t.status==='archived'){const del=el('button','danger','Delete');del.onclick=async()=>{if(confirm('Permanently delete this archived local work order?')){await mutate('/api/tasks/'+t.id,{delete:true});renderOrders(true);}};a.append(del);}card.append(a);p.append(card);}}
function openOrder(t=null){editing=t?.id||null;const f=$('order-form');f.reset();$('order-title').textContent=t?'Edit work order':'New work order';$('order-history').replaceChildren();if(t){for(const k of ['title','agent','priority','notes','progress'])f.elements[k].value=t[k]??'';for(const h of t.history.slice(-8).reverse())$('order-history').append(el('div','',fmt(h.at)+' · '+h.action));}$('order-dialog').showModal();}
function renderCharts(){if(changed('chart',[d.stats.toolTypes,d.stats.buckets.map(x=>[x.count,x.failures])])){const v=$('velocity'),b=d.stats.buckets,max=Math.max(1,...b.map(x=>x.count));v.replaceChildren();for(let i=0;i<=3;i++){const y=15+i*35;v.append(svg('line',{x1:25,y1:y,x2:370,y2:y,stroke:'#354660','stroke-dasharray':'3 5'}),svg('text',{x:0,y:y+3,fill:'#9aabc4','font-size':9},Math.round(max*(3-i)/3)));}for(let i=0;i<b.length;i++){const x=32+i*28,h=b[i].count/max*105,fail=b[i].failures/max*105;v.append(svg('rect',{x,y:120-h,width:19,height:h,rx:3,fill:'#4de9ff',opacity:.8}),svg('rect',{x,y:120-fail,width:19,height:fail,rx:2,fill:'#ff759b'}));}v.append(svg('text',{x:25,y:145,fill:'#a4b5cc','font-size':10},'−60 min'),svg('text',{x:370,y:145,fill:'#a4b5cc','font-size':10,'text-anchor':'end'},'NOW'));const p=$('tool-bars');p.replaceChildren();const items=Object.entries(d.stats.toolTypes).sort((a,b)=>b[1]-a[1]).slice(0,7),top=Math.max(1,...items.map(x=>x[1]));for(let i=0;i<items.length;i++){const [name,count]=items[i],r=el('div','bar-row'),s=svg('svg',{viewBox:'0 0 100 12',preserveAspectRatio:'none','aria-hidden':'true'});s.append(svg('rect',{width:100,height:12,rx:3,fill:'#26364e'}),svg('rect',{width:count/top*100,height:12,rx:3,fill:colors[i]}));r.append(el('span','',name),s,el('span','mono',num(count)));p.append(r);}if(!items.length)empty(p,'No tool events','Charts populate as telemetry arrives.');}const runs=d.github?.health.runs==='ok'?d.github.runs:[];if(changed('ring',runs)){const done=runs.filter(r=>r.status==='completed'),success=done.filter(r=>r.conclusion==='success').length,pct=done.length?Math.round(100*success/done.length):null,g=$('ring');g.replaceChildren(svg('circle',{cx:60,cy:60,r:48,fill:'none',stroke:'#2c3b53','stroke-width':10}));if(pct!==null)g.append(svg('circle',{cx:60,cy:60,r:48,fill:'none',stroke:'#53efb8','stroke-width':10,'stroke-linecap':'round','stroke-dasharray':`${pct*3.016} 301.6`,transform:'rotate(-90 60 60)'}));g.append(svg('text',{x:60,y:63,fill:'#eaf3ff','font-size':24,'font-weight':700,'text-anchor':'middle'},pct===null?'—':pct+'%'),svg('text',{x:60,y:79,fill:'#9caac2','font-size':9,'text-anchor':'middle'},'SUCCESS'));const p=$('ci-breakdown');p.replaceChildren();row(p,'Succeeded',success+' completed runs','success');row(p,'Other outcomes',(done.length-success)+' completed runs');row(p,'In progress / queued',(runs.length-done.length)+' sampled runs');if(!done.length)p.append(el('small','mono','No completed data'));}}
function statusFeed(p,source,key,items,render){p.replaceChildren();if(!source||source.health[key]!=='ok'){empty(p,'Feed unavailable','Connect the service or verify permissions.');return;}for(const x of items)render(x);if(!p.children.length)empty(p,'No recent results','The latest successful query returned no entries.');}
function renderDelivery(){if(!changed('delivery',[d.github,d.gitlab,d.demo]))return;const h=d.github,l=d.gitlab,gh=h&&!d.demo?'https://github.com/'+h.repo:null,gl=l&&!d.demo?'https://gitlab.com/'+l.path:null;statusFeed($('prs'),h,'prs',h?.prs||[],p=>row($('prs'),'#'+p.number+' '+p.title,`${p.draft===true?"Draft | ":""}${p.headBranch||"Unknown branch"} -> ${p.baseBranch||"Unknown target"} | ${p.headSha?.slice(0,8)||"Unknown SHA"} | ${fmt(p.at)}`,p.state,gh&&gh+'/pull/'+p.number));statusFeed($('commits'),h,'commits',h?.commits||[],c=>row($('commits'),c.title,c.sha.slice(0,8)+' · '+fmt(c.at),null,gh&&gh+'/commit/'+c.sha));statusFeed($('runs'),h,'runs',h?.runs||[],r=>row($('runs'),r.name,fmt(r.at),r.conclusion||r.status,gh&&gh+'/actions/runs/'+r.id));if(h?.health.runs==='ok'){
  for(const diagnostic of h.diagnostics||[]){
    const parent=$('runs');
    if(diagnostic.status!=='ok'){
      row(parent,'Run #'+diagnostic.runId,'Job diagnostics unavailable','unavailable');
      continue;
    }
    for(const job of diagnostic.jobs){
      row(parent,job.name,job.steps.map(s=>s.name).join(' | ')||'No failed step details',job.conclusion,gh&&gh+'/actions/runs/'+diagnostic.runId+'/job/'+job.id);
    }
    if(diagnostic.truncated)row(parent,'Partial diagnostics','Job sample limit reached','partial');
  }
}
statusFeed($('alerts'),h,'alerts',h?.alerts||[],a=>row($('alerts'),a.title,'#'+a.number+' · '+fmt(a.at),a.severity,gh&&gh+'/security/dependabot/'+a.number));statusFeed($('pipelines'),l,'pipelines',l?.pipelines||[],p=>row($('pipelines'),'Pipeline #'+p.id,fmt(p.at),p.status,gl&&gl+'/-/pipelines/'+p.id));statusFeed($('mrs'),l,'mrs',l?.mrs||[],m=>row($('mrs'),'!'+m.iid+' '+m.title,fmt(m.at),m.state,gl&&gl+'/-/merge_requests/'+m.iid));$('pr-status').textContent=h?.health.prs==='ok'?'RECENT SAMPLE':'NO FEED';$('alert-status').textContent=h?.health.alerts==='ok'?'RECENT OPEN':'NO FEED';}
function renderEvents(force=false){if(!d||paused)return;const f=$('event-filter').value,q=$('event-query').value.toLowerCase();if(!force&&!changed('events',[d.events,f,q]))return;const p=$('events'),list=d.events.filter(e=>(f==='all'||e.agent===f)&&[e.agent,e.type,e.tool,e.session,e.source].join(' ').toLowerCase().includes(q));p.replaceChildren();$('event-count').textContent=`${list.length} / ${d.events.length} RECENT`;for(const e of list){const r=el('div','event');r.append(el('time','',short(e.at)),el('span','agent-'+agents.indexOf(e.agent),e.agent),el('span',e.type==='PostToolUseFailure'?'bad':'',e.type+(e.tool?' · '+e.tool:'')+' · '+e.session.slice(0,8)+(e.subagent?' · sub '+e.subagent.slice(0,6):'')));p.append(r);}if(!list.length)empty(p,'No matching events','Waiting for local telemetry or adjust the filter.');}
function renderUsage(){if(!changed('usage',d.usage))return;$('tokens').textContent=num(d.usage.reduce((n,u)=>n+u.tokens,0));$('cost').textContent=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(d.usage.reduce((n,u)=>n+u.cents,0)/100);const p=$('usage');p.replaceChildren();for(const u of d.usage){const r=row(p,u.agent+' · '+num(u.tokens)+' tokens',fmt(u.at)+' · $'+(u.cents/100).toFixed(2)+(u.note?' · '+u.note:''));const b=el('button','danger','Remove');b.onclick=()=>{if(confirm('Remove this local usage entry?'))void mutate('/api/usage/'+u.id,{delete:true});};r.append(b);}if(!p.children.length)empty(p,'No usage recorded','Add figures from actual provider reports.');}
function freshness(feed,sync){if(sync.busy)return 'syncing';if(sync.error)return 'unavailable';if(!feed)return 'unavailable';return Date.now()-Date.parse(feed.at)>Math.max(180,d.config.pollSeconds*3)*1000?'stale':Object.values(feed.health).includes('unavailable')?'partial':'ok';}
function renderHealth(){const p=$('health');p.replaceChildren();for(const [name,key] of [['GitHub','github'],['GitLab','gitlab']]){const f=d[key],s=d.sync[key];row(p,name,s.error||(f?`Last sync ${fmt(f.at)} · ${Object.entries(f.health).map(([k,v])=>k+': '+v).join(' / ')}`:!d.config[key]?'Not configured':'No successful sync'),!d.config[key]?'not configured':freshness(f,s));}row(p,'Claude hook','Metadata only · start with generated settings',d.sessions.some(s=>s.source==='claude-hook')?'ok':d.demo?'demo':'no feed');row(p,'Other assistants','No native connection claimed · use adapter or work orders','manual');const s=d.system;$('system').textContent=`Node ${s.node} · ${s.platform} · ${s.cpus} logical CPUs · ${(s.memoryUsed/1073741824).toFixed(1)}/${(s.memoryTotal/1073741824).toFixed(1)} GiB system RAM · server uptime ${Math.floor(s.uptime/60)}m`;}
function render(){ $('demo-banner').hidden=!d.demo;$('connection').textContent=d.demo?'DEMO ONLINE':'LOCAL ONLINE';$('dot').classList.add('online');$('refresh').disabled=d.demo||d.sync.github.busy||d.sync.gitlab.busy;$('refresh').textContent=$('refresh').disabled&&!d.demo?'Syncing…':'↻ Sync';$('settings').disabled=d.demo;$('repo-link').textContent=d.config.github+' ↗';if(!d.demo)$('repo-link').href='https://github.com/'+d.config.github;else $('repo-link').removeAttribute('href');$('source-summary').textContent='GitHub: '+freshness(d.github,d.sync.github)+' · GitLab: '+(d.config.gitlab?freshness(d.gitlab,d.sync.gitlab):'not configured');$('m-active').textContent=num(d.sessions.filter(s=>s.state==='active').length);$('m-tools').textContent=num(d.stats.tools);$('m-prs').textContent=d.github?.health.prs==='ok'?num(d.github.prs.filter(p=>p.state==='open').length):'—';$('m-orders').textContent=num(d.tasks.filter(t=>!['done','archived'].includes(t.status)).length);for(const [id,feed,key,sync] of [['m-ci',d.github,'runs',d.sync.github],['m-gl',d.gitlab,'pipelines',d.sync.gitlab]]){const x=feed?.health[key]==='ok'?feed[key][0]:null,status=x&&(x.conclusion||x.status);$(id).textContent=status?label(status):'—';$(id).className='compact '+tone(status);$(id).title=freshness(feed,sync);}renderAgents();renderFleetProgress();renderGraph();renderMission();renderOrders();renderCharts();renderDelivery();renderEvents();renderUsage();renderHealth();}
let pending=false;async function poll(force=false){if(pending){if(force)setTimeout(()=>poll(true),100);return;}pending=true;try{const r=await fetch('/api/state',{cache:'no-store'});if(!r.ok)throw Error('Offline');d=await r.json();render();if(force)renderOrders(true);}catch(e){$('connection').textContent='LOCAL OFFLINE';$('dot').classList.remove('online');}finally{pending=false;}}
for(const id of ['order-agent','usage-agent','event-filter','order-agent-filter'])for(const a of agents){const o=el('option','',a);o.value=a;$(id).append(o);}for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>$(b.dataset.close).close();$('new-order').onclick=()=>openOrder();$('order-query').oninput=()=>renderOrders(true);$('order-filter').onchange=()=>renderOrders(true);$('order-agent-filter').onchange=()=>renderOrders(true);$('event-query').oninput=()=>renderEvents(true);$('event-filter').onchange=()=>renderEvents(true);$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume':'Pause';if(!paused)renderEvents(true);};$('order-form').onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));v.progress=v.progress===''?null:Number(v.progress);const b=e.target.querySelector('button[type=submit]');b.disabled=true;if(await mutate(editing?'/api/tasks/'+editing:'/api/tasks',v)){$('order-dialog').close();notice('Work order saved.');}b.disabled=false;};$('copy-order').onclick=async()=>{const v=Object.fromEntries(new FormData($('order-form')));try{await navigator.clipboard.writeText(`${v.title}\nAgent: ${v.agent}\nPriority: ${v.priority}\n\n${v.notes}`);notice('Brief copied.');}catch{notice('Clipboard unavailable; select and copy the notes manually.');}};$('settings').onclick=()=>{if(!d)return;for(const k of ['github','gitlab','pollSeconds'])$('settings-form').elements[k].value=d.config[k];$('settings-dialog').showModal();};$('settings-form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button[type=submit]');b.disabled=true;if(await mutate('/api/config',Object.fromEntries(new FormData(e.target)))){$('settings-dialog').close();notice('Settings saved.');}b.disabled=false;};$('new-usage').onclick=()=>{$('usage-form').reset();$('usage-dialog').showModal();};$('usage-form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button[type=submit]');b.disabled=true;const v=Object.fromEntries(new FormData(e.target));if(await mutate('/api/usage',{agent:v.agent,tokens:Number(v.tokens),cents:Math.round(Number(v.cost)*100),note:v.note})){$('usage-dialog').close();notice('Usage recorded.');}b.disabled=false;};$('refresh').onclick=async()=>{try{await post('/api/refresh');await poll(true);notice('Sync requested.');}catch(e){notice(e.message);}};$('export').onclick=async()=>{try{const r=await post('/api/export');const url=URL.createObjectURL(await r.blob()),a=el('a');a.href=url;a.download='nexus-export.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Local export requested.');}catch(e){notice(e.message);}};setInterval(()=>{$('clock').textContent=new Date().toLocaleString();},1000);setInterval(poll,1500);poll();


;(() => {
  const panel = document.getElementById('pc-receipts');
  const status = document.getElementById('pc-status');
  if (!panel || !status) return;

  let busy = false;

  function line(parent, label, value) {
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = label + ': ';
    p.append(strong, document.createTextNode(String(value)));
    parent.append(p);
  }

  async function refreshPassControl() {
    if (busy) return;
    busy = true;

    try {
      const response = await fetch('/api/passcontrol/receipts', {
        cache: 'no-store',
        signal: AbortSignal.timeout(5000)
      });

      if (!response.ok) throw Error('Unavailable');

      const data = await response.json();

      if (!Array.isArray(data.receipts)) {
        throw Error('Invalid evidence');
      }

      panel.replaceChildren();

      status.textContent =
        (data.enabled ? 'IMPORT ENABLED' : 'IMPORT DISABLED') +
        ' | SANDBOX | ' + data.receipts.length +
        ' retained receipt(s)';

      for (const r of [...data.receipts].reverse()) {
        const item = document.createElement('article');

        line(item, 'Signature',
          r.signatureValid === true
            ? 'VERIFIED AT IMPORT'
            : 'UNVERIFIED');

        line(item, 'Decision', r.decision.toUpperCase());
        line(item, 'Reason', r.reason);
        line(item, 'Requested amount',
          (r.amountMinor / 100).toFixed(2) + ' ' + r.currency);
        line(item, 'Issued at', r.issuedAt);
        line(item, 'Source', r.issuer);

        line(item, 'SHA-256', r.evidenceHash);

        panel.append(item, document.createElement('hr'));
      }

      if (!data.receipts.length) {
        panel.textContent = 'No authorization receipts imported.';
      }
    } catch {
      panel.replaceChildren();
      status.textContent = 'PASSCONTROL EVIDENCE UNAVAILABLE';
    } finally {
      busy = false;
    }
  }

  refreshPassControl();
  setInterval(refreshPassControl, 3000);
})();
