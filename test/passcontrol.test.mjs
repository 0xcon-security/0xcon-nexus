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
