import {execFile} from 'node:child_process';import {promisify} from 'node:util';import {safeText as txt,configOf,iso} from './core.mjs';
const exec=promisify(execFile);
export async function cliRead(cli,endpoint){const args=cli==='gh'?['api','--hostname','github.com','--method','GET',endpoint]:['api','--hostname','gitlab.com','--method','GET',endpoint];const {stdout}=await exec(cli,args,{timeout:20000,maxBuffer:8*1024*1024,windowsHide:true,env:{...process.env,GH_PROMPT_DISABLED:'1',GIT_TERMINAL_PROMPT:'0',GLAB_ENABLE_CI_AUTOLOGIN:'false'}});return JSON.parse(stdout);}
const arr=v=>Array.isArray(v)?v:[];const n=v=>Number.isSafeInteger(v)&&v>0?v:null;const sha=v=>/^[a-f0-9]{7,64}$/i.test(v||'')?v:null;const at=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?v:null;
export async function readGitHub(config,read=ep=>cliRead('gh',ep)){const {github}=configOf(config);const base='repos/'+github;const meta=await read(base);const branch=txt(meta.default_branch,150);if(!branch)throw Error('No default branch');const ref=encodeURIComponent(branch);const requests=[base+'/pulls?state=all&per_page=30',base+'/actions/runs?per_page=30&branch='+ref,base+'/commits?sha='+ref+'&per_page=20',base+'/dependabot/alerts?state=open&per_page=30'];const results=await Promise.allSettled(requests.map(read));const val=i=>results[i].status==='fulfilled'?results[i].value:null;const health=Object.fromEntries(['prs','runs','commits','alerts'].map((k,i)=>[k,results[i].status==='fulfilled'?'ok':'unavailable']));const snapshot = {at:iso(),repo:github,branch,private:meta.private===true,health,prs:arr(val(0)).slice(0,30).filter(p=>n(p.number)).map(p=>({number:p.number,draft:typeof p.draft==="boolean"?p.draft:null,headSha:sha(p.head?.sha),headBranch:txt(p.head?.ref,150),baseBranch:txt(p.base?.ref,150),title:txt(p.title,180),state:at(p.merged_at)?'merged':txt(p.state,24),createdAt:at(p.created_at),mergedAt:at(p.merged_at),closedAt:at(p.closed_at),at:at(p.updated_at)})),runs:arr(val(1)?.workflow_runs).slice(0,30).filter(r=>n(r.id)).map(r=>({id:r.id,headSha:sha(r.head_sha),headBranch:txt(r.head_branch,150),attempt:n(r.run_attempt),name:txt(r.name||r.display_title||'Workflow',180),status:txt(r.status,40),conclusion:txt(r.conclusion,40),at:at(r.created_at)})),commits:arr(val(2)).slice(0,20).filter(c=>sha(c.sha)).map(c=>({sha:c.sha,title:txt(c.commit?.message?.split('\n')[0],180),at:at(c.commit?.committer?.date)})),alerts:arr(val(3)).slice(0,30).filter(a=>n(a.number)).map(a=>({number:a.number,title:txt(a.security_advisory?.summary||'Dependency alert',180),severity:txt(a.security_vulnerability?.severity||a.security_advisory?.severity||'unknown',20),at:at(a.created_at)}))};snapshot.diagnostics=await readFailureDiagnostics(base,snapshot.runs,read);return snapshot;}
export async function readGitLab(config,read=ep=>cliRead('glab',ep)){const {gitlab}=configOf(config);if(!gitlab)return null;const base='projects/'+encodeURIComponent(gitlab),meta=await read(base);if(!n(meta.id)||!meta.default_branch||!/^[-\w.]+(?:\/[-\w.]+)+$/.test(meta.path_with_namespace||''))throw Error('Invalid GitLab project response');const branch=txt(meta.default_branch,150),ref=encodeURIComponent(branch),root='projects/'+meta.id;const results=await Promise.allSettled([read(root+'/pipelines?per_page=30&ref='+ref),read(root+'/merge_requests?scope=all&state=all&per_page=20')]);const get=i=>results[i].status==='fulfilled'?arr(results[i].value):[];return {at:iso(),project:gitlab,path:meta.path_with_namespace,branch,health:{pipelines:results[0].status==='fulfilled'?'ok':'unavailable',mrs:results[1].status==='fulfilled'?'ok':'unavailable'},pipelines:get(0).slice(0,30).filter(p=>n(p.id)).map(p=>({id:p.id,status:txt(p.status,40),sha:sha(p.sha),at:at(p.updated_at||p.created_at)})),mrs:get(1).slice(0,20).filter(p=>n(p.iid)).map(p=>({iid:p.iid,title:txt(p.title,180),state:txt(p.state,30),at:at(p.updated_at)}))};}

export async function readFailureDiagnostics(base, runs, read) {
  const failed = runs.filter(r =>
    n(r.id) && r.status === 'completed' &&
    ['failure','timed_out','startup_failure','action_required'].includes(r.conclusion)
  ).slice(0,3);

  return Promise.all(failed.map(async r => {
    try {
      const endpoint = base + '/actions/runs/' + r.id +
        (n(r.attempt) ? '/attempts/' + r.attempt : '') +
        '/jobs?per_page=50';
      const data = await read(endpoint);
      if (!Array.isArray(data?.jobs)) throw Error('Invalid jobs response');
      return {
        runId:r.id,
        status:'ok',
        truncated:Number(data.total_count)>50 || data.jobs.length>50,
        jobs:data.jobs.slice(0,50)
          .filter(j => n(j.id) && ['failure','timed_out','action_required'].includes(j.conclusion))
          .map(j => ({
            id:j.id,
            name:txt(j.name,180),
            conclusion:txt(j.conclusion,40),
            steps:arr(j.steps).slice(0,100)
              .filter(s => s.conclusion==='failure' || s.conclusion==='timed_out')
              .map(s => ({name:txt(s.name,180),conclusion:txt(s.conclusion,40)}))
          }))
      };
    } catch {
      return {runId:r.id,status:'unavailable',jobs:[]};
    }
  }));
}
