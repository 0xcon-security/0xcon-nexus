import {writeHook} from '../core.mjs';
// Never log or persist original hook input. Hooks must not block Claude on telemetry errors.
try{let size=0,parts=[];for await(const c of process.stdin){size+=c.length;if(size>2_000_000)break;parts.push(c);}if(size<=2_000_000)writeHook(JSON.parse(Buffer.concat(parts).toString('utf8')));}catch{}
