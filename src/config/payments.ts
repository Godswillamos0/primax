import { isSolanaAddress } from '@/lib/base58';

export type Currency = 'USDC' | 'USDT' | 'SOL';
export type SolanaNetwork = 'mainnet-beta' | 'devnet';

const env = import.meta.env;

/** Defaults to devnet, so real money only moves when mainnet is set on purpose. */
export const NETWORK: SolanaNetwork =
  env.VITE_SOLANA_NETWORK === 'mainnet-beta' ? 'mainnet-beta' : 'devnet';

const recipient: string = (env.VITE_SOLANA_RECIPIENT ?? '').trim();

/** Wallet that receives payments. Null when missing or not a valid address. */
export const RECIPIENT: string | null = isSolanaAddress(recipient) ? recipient : null;

export const RPC_URL: string =
  env.VITE_SOLANA_RPC_URL ||
  (NETWORK === 'mainnet-beta' ? 'https://api.mainnet-beta.solana.com' : 'https://api.devnet.solana.com');

/** Without a wallet set, local development can still walk through the checkout. Never on in a normal build. */
export const DEMO_PAYMENTS = !RECIPIENT && (env.DEV || env.VITE_DEMO_PAYMENTS === 'true');

interface Token {
  label: string;
  /** Official token logos, from Web3 Icons (MIT) */
  icon: string;
  decimals: number;
  /** SPL mint address, null for native SOL, undefined when the token is not on this network. */
  mint: string | null | undefined;
}

const MAINNET = NETWORK === 'mainnet-beta';

export const TOKENS: Record<Currency, Token> = {
  USDC: {
    label: 'USD Coin',
    icon: '/tokens/usdc.svg',
    decimals: 6,
    mint: MAINNET
      ? 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
      : '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  },
  USDT: {
    label: 'Tether',
    icon: '/tokens/usdt.svg',
    decimals: 6,
    // Tether does not issue USDT on devnet.
    mint: MAINNET ? 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB' : undefined,
  },
  SOL: { label: 'Solana', icon: '/tokens/sol.svg', decimals: 9, mint: null },
};

export const CURRENCIES = Object.keys(TOKENS) as Currency[];
