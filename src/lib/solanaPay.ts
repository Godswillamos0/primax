import { RPC_URL, TOKENS, type Currency } from '@/config/payments';
import { encodeBase58 } from '@/lib/base58';

/** Solana Pay transfer requests: https://docs.solanapay.com/spec */

/** One-time public key added to the transaction, so this exact payment can be found on chain. */
export function createReference(): string {
  return encodeBase58(crypto.getRandomValues(new Uint8Array(32)));
}

export function buildPaymentUrl(opts: {
  recipient: string;
  amount: number;
  currency: Currency;
  reference: string;
  message: string;
}): string {
  const { decimals, mint } = TOKENS[opts.currency];
  // Plain decimal with no trailing zeros. The spec forbids scientific notation.
  const amount = opts.amount.toFixed(decimals).replace(/\.?0+$/, '');
  const params = [
    ['amount', amount],
    ...(mint ? [['spl-token', mint]] : []),
    ['reference', opts.reference],
    ['label', 'Primax'],
    ['message', opts.message],
  ];
  return `solana:${opts.recipient}?${params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`Solana RPC returned ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(body.error.message);
  return body.result;
}

interface TokenBalance {
  mint: string;
  owner?: string;
  uiTokenAmount: { amount: string };
}

interface ParsedTransaction {
  meta: {
    err: unknown;
    preBalances: number[];
    postBalances: number[];
    preTokenBalances?: TokenBalance[];
    postTokenBalances?: TokenBalance[];
  } | null;
  transaction: { message: { accountKeys: Array<{ pubkey: string }> } };
}

/** What the recipient gained in this transaction, in the token's smallest unit. */
function amountReceived(tx: ParsedTransaction, recipient: string, mint: string | null): bigint {
  const meta = tx.meta;
  if (!meta || meta.err) return 0n;
  if (mint === null) {
    const i = tx.transaction.message.accountKeys.findIndex((k) => k.pubkey === recipient);
    return i < 0 ? 0n : BigInt(meta.postBalances[i]) - BigInt(meta.preBalances[i]);
  }
  const total = (balances: TokenBalance[] = []) =>
    balances
      .filter((b) => b.mint === mint && b.owner === recipient)
      .reduce((sum, b) => sum + BigInt(b.uiTokenAmount.amount), 0n);
  return total(meta.postTokenBalances) - total(meta.preTokenBalances);
}

export type PaymentCheck =
  | { status: 'waiting' }
  | { status: 'paid'; signature: string }
  | { status: 'short'; signature: string; received: number };

/** Looks for a confirmed transaction carrying the reference, then checks token, wallet and amount. */
export async function checkPayment(opts: {
  recipient: string;
  amount: number;
  currency: Currency;
  reference: string;
}): Promise<PaymentCheck> {
  const { decimals, mint } = TOKENS[opts.currency];
  if (mint === undefined) return { status: 'waiting' };
  const expected = BigInt(Math.round(opts.amount * 10 ** decimals));

  const signatures = await rpc<Array<{ signature: string; err: unknown }>>('getSignaturesForAddress', [
    opts.reference,
    { limit: 10, commitment: 'confirmed' },
  ]);

  let short: PaymentCheck | null = null;
  for (const { signature, err } of signatures) {
    if (err) continue;
    const tx = await rpc<ParsedTransaction | null>('getTransaction', [
      signature,
      { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 },
    ]);
    if (!tx) continue;
    const received = amountReceived(tx, opts.recipient, mint);
    if (received >= expected) return { status: 'paid', signature };
    if (received > 0n) short = { status: 'short', signature, received: Number(received) / 10 ** decimals };
  }
  return short ?? { status: 'waiting' };
}
