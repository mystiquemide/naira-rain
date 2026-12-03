"use client";
import { use, useCallback, useEffect, useState } from "react";
import { createPublicClient, createWalletClient, custom, erc20Abi, type EIP1193Provider } from "viem";
import { celo } from "viem/chains";
import { withAttribution } from "@celo/attribution-tags";
import { StatusScreen } from "@/components/Status";
import { CELO_CHAIN_ID, TOKENS, txUrl } from "@/lib/chain";
import { copy, explainWalletError, lowFunds, naira, usdFrom } from "@/lib/copy";
import { usdtForNaira } from "@/lib/money";
import { useEvent } from "@/components/useEvent";

const PRESETS = [500, 1000, 2000, 5000, 10000];
type Eth = EIP1193Provider & { isMiniPay?: boolean };
type State = "idle" | "sending" | "done" | "failed";

export default function Spray({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id);
  const [rate, setRate] = useState<bigint | null>(null);
  const [rateFailed, setRateFailed] = useState(false);
  const [amount, setAmount] = useState(1000);
  const [name, setName] = useState("");
  const [state, setState] = useState<State>("idle");
  const [msg, setMsg] = useState("");
  const [tx, setTx] = useState("");

  const loadRate = useCallback(() => {
    setRateFailed(false);
    fetch("/api/rate")
      .then((r) => r.json())
      .then((r) => (r.rateMicro ? setRate(BigInt(r.rateMicro)) : setRateFailed(true)))
      .catch(() => setRateFailed(true));
  }, []);
  useEffect(loadRate, [loadRate]);

  const price = rate ? usdtForNaira(amount, rate) : null;

  async function spray() {
    const eth = (window as unknown as { ethereum?: Eth }).ethereum;
    if (!eth) return setMsg(copy.noWallet);
    if (!data || !price) return;
    setState("sending");
    setMsg("");
    try {
      const [account] = (await eth.request({ method: "eth_requestAccounts" })) as `0x${string}`[];
      const wallet = createWalletClient({ account, chain: celo, transport: custom(eth) }).extend(
        withAttribution(process.env.NEXT_PUBLIC_ATTRIBUTION_CODE ?? "naira_rain"),
      );
      if ((await wallet.getChainId()) !== CELO_CHAIN_ID) {
        try {
          await wallet.switchChain({ id: CELO_CHAIN_ID });
        } catch (e) {
          console.error(e);
          setState("failed");
          return setMsg("Switch your wallet to Celo to spray.");
        }
      }
      const balance = await createPublicClient({ chain: celo, transport: custom(eth) }).readContract({
        address: TOKENS.USDT.address,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [account],
      });
      if (balance < price) {
        setState("failed");
        return setMsg(lowFunds(usdFrom(price)));
      }
      const hash = await wallet.writeContract({
        address: TOKENS.USDT.address,
        abi: erc20Abi,
        functionName: "transfer",
        args: [data.event.wallet as `0x${string}`, price],
        // MiniPay holds stablecoins only, so gas is paid in USD₮ through its fee adapter
        ...(eth.isMiniPay ? { feeCurrency: TOKENS.USDT.feeAdapter } : {}),
      });
      setTx(hash);
      await fetch(`/api/events/${id}/intent`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ txHash: hash, displayName: name.trim() || "Anonymous guest", amountNgn: amount }),
      }).catch(() => {});
      setState("done");
    } catch (e) {
      console.error(e);
      const { kind, message } = explainWalletError(e);
      setState(kind === "cancelled" ? "idle" : "failed");
      setMsg(message);
    }
  }

  if (error && !data) return <StatusScreen message={error} />;
  if (!data) return <StatusScreen message={copy.loading} loading />;

  if (data.event.status === "done") {
    return (
      <Shell>
        <p className="text-sm uppercase tracking-widest text-emerald-200">{data.event.name}</p>
        <h1 className="mt-1 text-3xl font-bold">{copy.ended}</h1>
        <a className="mt-6 inline-block rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-emerald-950" href={`/e/${id}/proof`}>
          See the proof
        </a>
      </Shell>
    );
  }

  return (
    <Shell>
      <p className="text-sm uppercase tracking-widest text-emerald-200">{data.event.name}</p>
      <h1 className="mt-1 text-4xl font-bold">Spray {data.event.celebrantName}</h1>
      <p className="mt-2 text-white/80">
        Your dollars land as naira for the celebrant and pay the vendors. {data.totals.count} {data.totals.count === 1 ? "spray" : "sprays"} so far.
      </p>

      {state === "done" ? (
        <div className="mt-8 rounded-2xl bg-white/10 p-5" role="status">
          <p className="text-2xl font-semibold">Sprayed {naira(amount)}</p>
          <p className="mt-1 text-white/80">{copy.sprayDone}</p>
          <a className="mt-3 inline-block underline" href={txUrl(tx)} target="_blank" rel="noreferrer">
            {copy.viewOnCeloscan}
          </a>
          <button className="mt-4 block w-full rounded-xl bg-emerald-400 py-3 font-semibold text-emerald-950" onClick={() => setState("idle")}>
            Spray again
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          <div>
            <label htmlFor="name" className="block text-sm text-white/80">
              {copy.nameLabel}
            </label>
            <input
              id="name"
              className="mt-1 w-full rounded-xl bg-white/10 px-4 py-3 text-lg placeholder-white/50"
              placeholder="For example, Auntie Ngozi"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
            <p className="mt-1 text-sm text-white/70">{copy.nameHelp}</p>
          </div>

          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Amount to spray">
            {PRESETS.map((n) => (
              <button
                key={n}
                aria-pressed={amount === n}
                onClick={() => setAmount(n)}
                className={`rounded-xl py-3 text-lg font-semibold ${amount === n ? "bg-emerald-400 text-emerald-950 ring-2 ring-white" : "bg-white/10"}`}
              >
                {amount === n ? "✓ " : ""}
                {naira(n)}
              </button>
            ))}
          </div>

          <p className="text-center text-white/80" aria-live="polite">
            {rateFailed ? (
              <>
                {copy.rateFailed}{" "}
                <button className="underline" onClick={loadRate}>
                  Retry
                </button>
              </>
            ) : price && rate ? (
              `About ${usdFrom(price)} in USD₮ leaves your wallet, plus a tiny network fee. Today's rate: ${naira(Math.round(Number(rate) / 1e6))} per $1.`
            ) : (
              copy.rateLoading
            )}
          </p>

          <button
            disabled={!price || state === "sending"}
            onClick={spray}
            className="w-full rounded-2xl bg-emerald-400 py-4 text-xl font-bold text-emerald-950 disabled:opacity-60"
          >
            {state === "sending" ? copy.waitingForWallet : `Spray ${naira(amount)}`}
          </button>
          <p className="min-h-6 text-center text-amber-200" role="alert">
            {msg}
          </p>
        </div>
      )}
      <p className="mt-10 text-center text-sm text-white/70">
        <a href={`/e/${id}/board`} className="underline">Live board</a> · <a href={`/e/${id}/proof`} className="underline">Proof</a>
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-md px-5 py-10">{children}</main>;
}
