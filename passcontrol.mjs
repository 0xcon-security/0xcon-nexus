import { createPublicKey, verify, createHash } from 'node:crypto';

const ISSUER = 'https://passcontrol.vertias.eu';

function decode(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error('Invalid base64url encoding');
  }
  const bytes = Buffer.from(value, 'base64url');
  if (bytes.toString('base64url') !== value) {
    throw new Error('Noncanonical encoding');
  }
  return bytes;
}

export function verifyPassControlReceipt(receipt, trustedJwk) {
  if (typeof receipt !== 'string' || receipt.length > 32768) {
    throw new Error('Invalid receipt size');
  }

  const parts = receipt.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed receipt');
  }

  const [h, p, s] = parts;
  const header = JSON.parse(decode(h).toString('utf8'));

  if (
    header.alg !== 'EdDSA' ||
    header.typ !== 'passcontrol-receipt+jwt' ||
    header.crit !== undefined ||
    header.b64 !== undefined
  ) {
    throw new Error('Unsupported receipt header');
  }

  if (
    !trustedJwk ||
    trustedJwk.kty !== 'OKP' ||
    trustedJwk.crv !== 'Ed25519' ||
    typeof header.kid !== 'string' ||
    !header.kid ||
    trustedJwk.kid !== header.kid ||
    trustedJwk.d !== undefined ||
    decode(trustedJwk.x).length !== 32
  ) {
    throw new Error('Untrusted verification key');
  }

  const signature = decode(s);
  if (signature.length !== 64) {
    throw new Error('Invalid signature length');
  }

  const key = createPublicKey({
    key: trustedJwk,
    format: 'jwk'
  });

  if (!verify(null, Buffer.from(`${h}.${p}`), key, signature)) {
    throw new Error('Invalid receipt signature');
  }

  const payload = JSON.parse(decode(p).toString('utf8'));

  if (
    payload.iss !== ISSUER ||
    payload.ver !== 5 ||
    payload.auth?.kind !== 'door_act' ||
    payload.sandbox?.approval !== 'demo key, not your device'
  ) {
    throw new Error('Unsupported receipt scope');
  }

  return Object.freeze({
    signatureValid: true,
    source: 'passcontrol',
    environment: 'sandbox',
    issuer: ISSUER,
    keyId: header.kid,
    receiptVersion: payload.ver,
    evidenceHash: createHash('sha256')
      .update(receipt)
      .digest('hex')
  });
}

export function summarizePassControlReceipt(receipt, trustedJwk) {
  const evidence = verifyPassControlReceipt(receipt, trustedJwk);
  const payload = JSON.parse(decode(receipt.split('.')[1]).toString('utf8'));

  const reasons = new Set([
    'per_act',
    'bad_signature',
    'replay',
    'unknown_key',
    'total'
  ]);

  if (payload.res?.status !== 'outside') {
    throw new Error('Unsupported authorization decision');
  }

  const amount = payload.door?.amount;

  if (
    !Number.isSafeInteger(amount?.value) ||
    amount.value < 0 ||
    amount.currency !== 'EUR'
  ) {
    throw new Error('Unsupported transaction amount');
  }

  if (
    !Number.isSafeInteger(payload.iat) ||
    payload.iat < 0 ||
    payload.iat > 253402300799
  ) {
    throw new Error('Invalid receipt timestamp');
  }

  return Object.freeze({
    ...evidence,
    type: 'authorization_receipt',
    decision: 'refused',
    reason: reasons.has(payload.door?.reason)
      ? payload.door.reason
      : 'unrecognized',
    amountMinor: amount.value,
    currency: amount.currency,
    issuedAt: new Date(payload.iat * 1000).toISOString()
  });
}


export const PASSCONTROL_LIMIT = 200;

export function validPassControlLedger(rows) {
  const reasons = [
    'per_act', 'bad_signature', 'replay',
    'unknown_key', 'total', 'unrecognized'
  ];
  return Array.isArray(rows) &&
    rows.length <= PASSCONTROL_LIMIT &&
    rows.every(r =>
      r && typeof r === 'object' &&
      Object.keys(r).length === 13 &&
      r.signatureValid === true &&
      r.source === 'passcontrol' &&
      r.environment === 'sandbox' &&
      r.issuer === ISSUER &&
      r.receiptVersion === 5 &&
      r.type === 'authorization_receipt' &&
      r.decision === 'refused' &&
      typeof r.keyId === 'string' &&
      /^[A-Za-z0-9_-]{1,128}$/.test(r.keyId) &&
      typeof r.evidenceHash === 'string' &&
      /^[a-f0-9]{64}$/.test(r.evidenceHash) &&
      reasons.includes(r.reason) &&
      Number.isSafeInteger(r.amountMinor) &&
      r.amountMinor >= 0 &&
      r.currency === 'EUR' &&
      typeof r.issuedAt === 'string' &&
      Number.isFinite(Date.parse(r.issuedAt)) &&
      new Date(r.issuedAt).toISOString() === r.issuedAt
    ) &&
    new Set(rows.map(r => r.evidenceHash)).size === rows.length;
}

export function recordPassControlReceipt(state, receipt, trustedJwk) {
  const record = summarizePassControlReceipt(receipt, trustedJwk);
  const rows = Object.hasOwn(state, 'passcontrolReceipts')
    ? state.passcontrolReceipts : [];

  if (!validPassControlLedger(rows) ||
      !validPassControlLedger([record])) {
    throw Error('Invalid PassControl ledger');
  }

  if (rows.some(r => r.evidenceHash === record.evidenceHash)) {
    return {duplicate: true, record};
  }

  if (rows.length >= PASSCONTROL_LIMIT) {
    throw Error('PassControl ledger capacity reached');
  }

  state.passcontrolReceipts = [...rows, record];
  return {duplicate: false, record};
}
