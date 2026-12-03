import { fmt } from "./money";

/** Every user-facing line lives here, so wording and tone stay consistent. */
export const copy = {
  loading: "Loading the party",
  notFound: "We can't find this party. Check the link or ask the host for a new QR code.",
  offline: "Connection dropped. Reconnecting...",
  noWallet: "Open this page in MiniPay to spray. On a computer, use a wallet that supports Celo.",
  rateLoading: "Checking today's rate",
  rateFailed: "Can't get today's rate right now. Try again in a minute.",
  waitingForWallet: "Waiting for you to confirm in your wallet",
  nameLabel: "Your name",
  nameHelp: "Shown to everyone at the party. Leave it empty to stay a guest.",
  sprayDone: "You'll show up on the board in a few seconds.",
  viewOnCeloscan: "View on Celoscan",
  ended: "This party is over. See where the money went.",
  boardEmpty: "No sprays yet. Scan the QR code and be the first.",
  vendorUnpaid: "Not paid yet",
  vendorPaid: "Paid",
  proofEmpty: "Nothing yet. The agent starts once the host taps Convert and pay vendors now.",
  sessionMissing: "The host hasn't set up the agent yet.",
  sessionRevoked: "The host switched the agent off. It can't move any money.",
  tokenLabel: "Admin token",
  tokenHelp: "The token you set when you created this event.",
  tokenBad: "That token didn't work. Check it and try again.",
  settleFailed: "Settling didn't start. Try again, and check the agent log below if it keeps failing.",
  settleStarted: "Settling started. This takes about a minute. Watch the log below.",
  settleButton: "Convert and pay vendors now",
} as const;

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
/** Atomic 6-decimal amounts to readable money. */
export const usdFrom = (atomic: bigint | string) => `$${fmt(BigInt(atomic), 2)}`;
export const nairaFrom = (atomic: bigint | string) => `₦${fmt(BigInt(atomic), 2)}`;

export function lowFunds(priceUsd: string) {
  return `You need about ${priceUsd} plus a small fee. Add funds in MiniPay, then try again.`;
}

export type WalletProblem = "cancelled" | "funds" | "network" | "other";

/** Maps wallet and RPC errors to a short, blame-free message. Raw errors stay in the console. */
export function explainWalletError(e: unknown): { kind: WalletProblem; message: string } {
  const err = e as { code?: number; name?: string; message?: string; shortMessage?: string };
  const text = `${err?.name ?? ""} ${err?.shortMessage ?? ""} ${err?.message ?? ""}`;
  if (err?.code === 4001 || /user rejected|user denied|rejected the request|cancel/i.test(text)) {
    return { kind: "cancelled", message: "You cancelled. No money moved. Tap Spray to try again." };
  }
  if (/insufficient funds|exceeds balance|transfer amount exceeds|insufficient balance/i.test(text)) {
    return { kind: "funds", message: "Your balance is too low for this. Add funds in MiniPay, then try again." };
  }
  if (/chain|network|switch/i.test(text)) {
    return { kind: "network", message: "Switch your wallet to Celo to spray." };
  }
  return { kind: "other", message: "That didn't go through and nothing was taken. Try again in a moment." };
}

/** Older log lines were written with raw units. Show them in plain money. */
export function tidy(detail: string) {
  return detail
    .replace(/Sold (\d+) atomic USD₮ for (\d+) atomic cNGN/, (_, a, b) => `Sold ${usdFrom(a)} USD₮ for ${nairaFrom(b)} cNGN`)
    .replace(/\bN(\d[\d,]*)\b/g, (_, n) => naira(Number(n.replace(/,/g, ""))));
}

export const when = (s: string | number | Date) =>
  new Date(s).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
