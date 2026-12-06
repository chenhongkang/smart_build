import { createRequire } from 'node:module';
import process from 'node:process';

let input = '';
for await (const chunk of process.stdin) input += chunk;
const payload = JSON.parse(input);
const require = createRequire(import.meta.url);
const sm2 = require('../vendor/sm-crypto/sm2.js');

if (!payload.publicKey || !Array.isArray(payload.values)) {
    throw new Error('publicKey and values are required');
}

const result = payload.values.map((value) => {
    const text = String(value ?? '');
    return text.trim() ? sm2.doEncrypt(text, payload.publicKey, 1) : text;
});
process.stdout.write(JSON.stringify(result));
