import {normalizeAdapter,enqueue} from '../core.mjs';
// Only invoke from an explicitly authorized adapter. No shell execution or network requests.
try{let bytes=0,parts=[];for await(const c of process.stdin){bytes+=c.length;if(bytes>4096)throw Error('Adapter input too large.');parts.push(c);}const e=normalizeAdapter(JSON.parse(Buffer.concat(parts).toString('utf8')));if(!enqueue(e))throw Error('Invalid event or inbox full.');console.log('Local adapter event accepted.');}catch(e){console.error('Adapter rejected input. Use the documented metadata schema.');process.exitCode=1;}
