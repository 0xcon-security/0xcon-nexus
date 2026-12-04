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
