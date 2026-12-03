"use client";
import { use, useEffect, useState } from "react";
import { createWalletClient, custom, erc20Abi, type EIP1193Provider } from "viem";
import { celo } from "viem/chains";
import { withAttribution } from "@celo/attribution-tags";
import { CELO_CHAIN_ID, TOKENS, txUrl } from "@/lib/chain";
import { usdtForNaira } from "@/lib/money";
import { naira, useEvent, usd } from "@/components/useEvent";

const PRESETS = [500, 1000, 2000, 5000, 10000];
type Eth = EIP1193Provider & { isMiniPay?: boolean };

export default function Spray({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id);
  const [rate, setRate] = useState<bigint | null>(null);
  const [amount, setAmount] = useState(1000);
  const [name, setName] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle");
  const [msg, setMsg] = useState("");
  const [tx, setTx] = useState("");

  useEffect(() => {
    fetch("/api/rate").then((r) => r.json()).then((r) => r.rateMicro && setRate(BigInt(r.rateMicro))).catch(() => {});
  }, []);

  const price = rate ? usdtForNaira(amount, rate) : null;

  async function spray() {
    const eth = (window as unknown as { ethereum?: Eth }).ethereum;
    if (!eth || !data || !price) return setMsg("Open this link in MiniPay or a Celo wallet.");
    setState("sending");
    setMsg("");
    try {
      const [account] = (await eth.request({ method: "eth_requestAccounts" })) as `0x${string}`[];
      const wallet = createWalletClient({ account, chain: celo, transport: custom(eth) }).extend(
        withAttribution(process.env.NEXT_PUBLIC_ATTRIBUTION_CODE ?? "naira_rain"),
      );
      if ((await wallet.getChainId()) !== CELO_CHAIN_ID) await wallet.switchChain({ id: CELO_CHAIN_ID });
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
      });
      setState("done");
    } catch (e) {
      setState("failed");
      setMsg((e as Error).message.split("\n")[0].slice(0, 160));
    }
  }

  if (error && !data) return <Shell>{error}</Shell>;
  if (!data) return <Shell>Loading</Shell>;

  return (
    <Shell>
      <p className="text-sm uppercase tracking-widest text-emerald-200/80">{data.event.name}</p>
      <h1 className="mt-1 text-4xl font-bold">Spray {data.event.celebrantName}</h1>
      <p className="mt-2 text-white/70">Your dollars land as naira for the celebrant and pay the vendors. {data.totals.count} sprays so far.</p>

      {state === "done" ? (
        <div className="mt-8 rounded-2xl bg-white/10 p-5">
          <p className="text-2xl font-semibold">Sprayed {naira(amount)}</p>
          <p className="mt-1 text-white/70">You'll show up on the board in a few seconds.</p>
          <a className="mt-3 inline-block underline" href={txUrl(tx)} target="_blank" rel="noreferrer">See your transaction</a>
          <button className="mt-4 block w-full rounded-xl bg-emerald-400 py-3 font-semibold text-emerald-950" onClick={() => setState("idle")}>Spray again</button>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          <input className="w-full rounded-xl bg-white/10 px-4 py-3 text-lg placeholder-white/40" placeholder="Your name on the board" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
          <div className="grid grid-cols-3 gap-2">
            {PRESETS.map((n) => (
              <button key={n} onClick={() => setAmount(n)} className={`rounded-xl py-3 text-lg font-semibold ${amount === n ? "bg-emerald-400 text-emerald-950" : "bg-white/10"}`}>
                {naira(n)}
              </button>
            ))}
          </div>
          <p className="text-center text-white/70">{price ? `You pay about $${usd(price)} USD₮` : "Getting today's rate"}</p>
          <button disabled={!price || state === "sending"} onClick={spray} className="w-full rounded-2xl bg-emerald-400 py-4 text-xl font-bold text-emerald-950 disabled:opacity-50">
            {state === "sending" ? "Confirm in your wallet" : `Spray ${naira(amount)}`}
          </button>
          {msg && <p className="text-center text-amber-200">{msg}</p>}
        </div>
      )}
      <p className="mt-10 text-center text-sm text-white/50">
        <a href={`/e/${id}/board`} className="underline">Live board</a> · <a href={`/e/${id}/proof`} className="underline">Proof</a>
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-md px-5 py-10">{children}</main>;
}
