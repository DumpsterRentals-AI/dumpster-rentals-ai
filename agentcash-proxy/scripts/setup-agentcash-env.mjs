import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const filePath = resolve(process.cwd(), '.env.local');

if (existsSync(filePath) && !process.argv.includes('--force')) {
  console.error('.env.local already exists. Use --force to replace it.');
  process.exit(1);
}

const { privateKeyToAccount } = await import('viem/accounts');

const operatorPrivateKey = `0x${randomBytes(32).toString('hex')}`;
const feePayerPrivateKey = `0x${randomBytes(32).toString('hex')}`;
const mppSecretKey = randomBytes(32).toString('hex');

const operatorAddress = privateKeyToAccount(operatorPrivateKey).address.toLowerCase();
const feePayerAddress = privateKeyToAccount(feePayerPrivateKey).address.toLowerCase();

const envContents = [
  'BASE_URL=http://127.0.0.1:3001',
  '',
  '# x402',
  `EVM_PAYEE_ADDRESS=${operatorAddress}`,
  'CDP_API_KEY_ID=replace-with-cdp-key-id',
  'CDP_API_KEY_SECRET=replace-with-cdp-key-secret',
  '',
  '# MPP',
  `MPP_SECRET_KEY=${mppSecretKey}`,
  'MPP_CURRENCY=0x20c000000000000000000000b9537d11c60e8b50',
  `MPP_OPERATOR_KEY=${operatorPrivateKey}`,
  '# Optional gas sponsor (disabled by default)',
  `# MPP_FEE_PAYER_KEY=${feePayerPrivateKey}`,
  '',
  '# Discovery metadata',
  'AGENTCASH_OWNERSHIP_PROOFS=',
  '',
  '# Upstream API',
  'UPSTREAM_ADVISOR_URL=http://127.0.0.1:54321/functions/v1/ai-project-advisor',
  'UPSTREAM_ADVISOR_API_KEY=',
  '',
].join('\n');

writeFileSync(filePath, envContents, 'utf8');

console.log(`Created ${filePath}`);
console.log(`Operator address: ${operatorAddress}`);
console.log(`Fee payer address: ${feePayerAddress}`);
console.log('Next steps:');
console.log('1) Add your CDP API key ID and secret.');
console.log('2) Fund the operator wallet with USDC for settlement as needed.');
console.log('3) Start proxy with: npm run dev');
