import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { verifyPassControlReceipt } from '../passcontrol.mjs';

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test-key' };

const header = {
  alg: 'EdDSA',
  typ: 'passcontrol-receipt+jwt',
  kid: 'test-key'
};

const payload = {
  iss: 'https://passcontrol.vertias.eu',
  ver: 5,
  auth: { kind: 'door_act' },
  sandbox: { approval: 'demo key, not your device' }
};

const encode = value =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

function receipt(p = payload, h = header) {
  const data = `${encode(h)}.${encode(p)}`;
  return `${data}.${sign(null, Buffer.from(data), privateKey).toString('base64url')}`;
}

test('accepts valid sandbox receipt', () => {
  const result = verifyPassControlReceipt(receipt(), jwk);
  assert.equal(result.signatureValid, true);
  assert.equal(result.environment, 'sandbox');
  assert.match(result.evidenceHash, /^[a-f0-9]{64}$/);
});

test('rejects tampered payload', () => {
  const [h, , s] = receipt().split('.');
  const altered = `${h}.${encode({...payload, cost: 999})}.${s}`;
  assert.throws(() => verifyPassControlReceipt(altered, jwk));
});

test('rejects incorrect public key', () => {
  const other = generateKeyPairSync('ed25519').publicKey;
  const wrong = {...other.export({format:'jwk'}), kid:'test-key'};
  assert.throws(() => verifyPassControlReceipt(receipt(), wrong));
});

test('rejects incorrect issuer', () => {
  assert.throws(() => verifyPassControlReceipt(
    receipt({...payload, iss:'https://example.org'}), jwk
  ));
});

test('rejects unsupported algorithm', () => {
  assert.throws(() => verifyPassControlReceipt(
    receipt(payload, {...header, alg:'none'}), jwk
  ));
});

test('rejects incorrect key ID', () => {
  assert.throws(() => verifyPassControlReceipt(
    receipt(), {...jwk, kid:'wrong-key'}
  ));
});

test('rejects unsupported receipt version', () => {
  assert.throws(() => verifyPassControlReceipt(
    receipt({...payload, ver:999}), jwk
  ));
});

test('rejects malformed receipt', () => {
  assert.throws(() => verifyPassControlReceipt('invalid', jwk));
});

test('rejects oversized receipt', () => {
  assert.throws(() => verifyPassControlReceipt('a'.repeat(32769), jwk));
});

test('rejects non-sandbox receipt', () => {
  assert.throws(() => verifyPassControlReceipt(
    receipt({...payload, sandbox:null}), jwk
  ));
});

import { summarizePassControlReceipt } from '../passcontrol.mjs';

const authorization = {
  ...payload,
  iat: 1796388729,
  res: {status: 'outside'},
  door: {
    reason: 'total',
    amount: {value: 1200, currency: 'EUR'}
  },
  sub: 'private-agent-identifier',
  secret: 'must-not-be-retained'
};

test('extracts verified authorization telemetry', () => {
  const result = summarizePassControlReceipt(receipt(authorization), jwk);
  assert.equal(result.decision, 'refused');
  assert.equal(result.reason, 'total');
  assert.equal(result.amountMinor, 1200);
  assert.equal(result.currency, 'EUR');
  assert.equal(result.environment, 'sandbox');
});

test('telemetry excludes raw identifiers and secrets', () => {
  const result = summarizePassControlReceipt(receipt(authorization), jwk);
  assert.equal(result.sub, undefined);
  assert.equal(result.secret, undefined);
  assert.equal(result.door, undefined);
});

test('rejects unsupported authorization decisions', () => {
  assert.throws(() => summarizePassControlReceipt(
    receipt({...authorization, res:{status:'unknown'}}), jwk
  ));
});

test('rejects invalid authorization amounts', () => {
  assert.throws(() => summarizePassControlReceipt(
    receipt({...authorization, door:{
      reason:'total',
      amount:{value:-1200, currency:'EUR'}
    }}), jwk
  ));
});


import {
  recordPassControlReceipt,
  validPassControlLedger,
  PASSCONTROL_LIMIT
} from '../passcontrol.mjs';

test('ledger records verified receipts only once', () => {
  const state = {};
  const signed = receipt(authorization);
  assert.equal(recordPassControlReceipt(state,signed,jwk).duplicate,false);
  assert.equal(recordPassControlReceipt(state,signed,jwk).duplicate,true);
  assert.equal(state.passcontrolReceipts.length,1);
  assert.ok(validPassControlLedger(state.passcontrolReceipts));
  assert.ok(!JSON.stringify(state).includes(signed));
});

test('ledger rejects invalid receipts without mutation', () => {
  const state = {};
  assert.throws(() => recordPassControlReceipt(state,'invalid',jwk));
  assert.deepEqual(state,{});
});

test('ledger rejects malformed and duplicate stored records', () => {
  const state = {};
  const {record} = recordPassControlReceipt(
    state,receipt(authorization),jwk
  );
  assert.equal(validPassControlLedger([record,record]),false);
  assert.equal(validPassControlLedger([{...record,secret:'private'}]),false);
  assert.equal(validPassControlLedger([{...record,amountMinor:-1}]),false);
});

test('ledger enforces capacity without discarding evidence', () => {
  const record = summarizePassControlReceipt(receipt(authorization),jwk);
  const state = {
    passcontrolReceipts: Array.from({length:PASSCONTROL_LIMIT},(_,i)=>({
      ...record,evidenceHash:i.toString(16).padStart(64,'0')
    }))
  };
  assert.throws(() => recordPassControlReceipt(
    state,receipt(authorization),jwk
  ),/capacity/);
  assert.equal(state.passcontrolReceipts.length,PASSCONTROL_LIMIT);
});

import { start } from '../server.mjs';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

async function openPilotServer(dir, options = {}) {
  const server = start({
    port: 0,
    dir,
    auto: false,
    ...options
  });

  await once(server, 'listening');

  const base = `http://127.0.0.1:${server.address().port}`;
  const state = await fetch(base + '/api/state').then(r => r.json());

  return {
    base,
    async post(data, headers = {}) {
      return fetch(base + '/api/passcontrol/receipts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: base,
          'X-Nexus-Token': state.csrf,
          ...headers
        },
        body: JSON.stringify(data)
      });
    },
    async get() {
      return fetch(base + '/api/passcontrol/receipts')
        .then(r => r.json());
    },
    async close() {
      await new Promise(resolve => {
        server.close(resolve);
        server.closeAllConnections();
      });
    }
  };
}

test('HTTP receipt import disabled by default and in demo', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'nexus-pc-'));

  try {
    for (const options of [{}, {demo:true,passcontrolJwk:jwk}]) {
      const app = await openPilotServer(dir,options);
      try {
        assert.equal((await app.get()).enabled,false);
        const response = await app.post({
          receipt:receipt(authorization)
        });
        assert.equal(response.status,403);
        assert.deepEqual((await app.get()).receipts,[]);
      } finally {
        await app.close();
      }
    }
  } finally {
    fs.rmSync(dir,{recursive:true,force:true});
  }
});

test('HTTP rejects foreign origin, bad token and caller-supplied keys', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'nexus-pc-'));
  const app = await openPilotServer(dir,{passcontrolJwk:jwk});

  try {
    const signed = receipt(authorization);

    assert.equal((await app.post(
      {receipt:signed},{Origin:'https://example.org'}
    )).status,403);

    assert.equal((await app.post(
      {receipt:signed},{'X-Nexus-Token':'invalid'}
    )).status,403);

    assert.equal((await app.post({
      receipt:signed, key:jwk
    })).status,400);

    assert.equal((await app.post({
      receipt:'invalid'
    })).status,400);

    assert.deepEqual((await app.get()).receipts,[]);
  } finally {
    await app.close();
    fs.rmSync(dir,{recursive:true,force:true});
  }
});

test('HTTP verifies, deduplicates and retains receipts across restart', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'nexus-pc-'));
  let app;

  try {
    app = await openPilotServer(dir,{passcontrolJwk:jwk});
    const signed = receipt(authorization);

    const first = await app.post({receipt:signed});
    assert.equal(first.status,200);
    assert.equal((await first.json()).result.duplicate,false);

    const second = await app.post({receipt:signed});
    assert.equal(second.status,200);
    assert.equal((await second.json()).result.duplicate,true);

    const before = await app.get();
    assert.equal(before.receipts.length,1);
    assert.equal(before.receipts[0].signatureValid,true);

    const stored = fs.readFileSync(path.join(dir,'state.json'),'utf8');
    assert.ok(!stored.includes(signed));
    assert.ok(!stored.includes('private-agent-identifier'));
    assert.ok(!stored.includes('must-not-be-retained'));

    await app.close();
    app = null;

    app = await openPilotServer(dir,{passcontrolJwk:jwk});
    assert.deepEqual((await app.get()).receipts,before.receipts);
  } finally {
    if(app) await app.close();
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
