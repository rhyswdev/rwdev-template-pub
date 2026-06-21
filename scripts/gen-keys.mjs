#!/usr/bin/env node
/**
 * gen-keys.mjs — generate a throwaway RS256 keypair for LOCAL DEVELOPMENT and
 * write it into .env as base64-encoded JWKs.
 *
 *   pnpm keys:gen
 *
 * The portal serves the PUBLIC jwk as a JWKS; apps sign short-lived Hasura JWTs
 * with the PRIVATE jwk; Hasura validates against the portal's JWKS. These keys
 * are for local dev only and are git-ignored. Generate fresh keys per
 * environment for anything real — never commit private keys.
 *
 * Uses only Node's built-in crypto (no install required).
 */
import { generateKeyPairSync } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(root, '.env');
const examplePath = resolve(root, '.env.example');
const kid = process.env.JWT_KID || 'acme-dev-key';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' };
const privateJwk = { ...privateKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' };

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64');

if (!existsSync(envPath)) {
  if (existsSync(examplePath)) {
    copyFileSync(examplePath, envPath);
    console.log('• Created .env from .env.example');
  } else {
    writeFileSync(envPath, '');
  }
}

let env = readFileSync(envPath, 'utf8');
const upsert = (key, value) => {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, 'm');
  env = re.test(env) ? env.replace(re, line) : `${env.replace(/\n?$/, '\n')}${line}\n`;
};

upsert('JWT_KID', kid);
upsert('JWT_PRIVATE_JWK_B64', b64(privateJwk));
upsert('JWT_PUBLIC_JWK_B64', b64(publicJwk));

writeFileSync(envPath, env);
console.log(`✓ Wrote RS256 dev keypair (kid="${kid}") to .env`);
console.log('  JWT_PRIVATE_JWK_B64, JWT_PUBLIC_JWK_B64 updated.');
