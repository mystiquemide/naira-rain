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
import { useRoutes } from "@/components/useRoutes";
import { Eyebrow, Page, btn } from "@/components/ui";

const PRESETS = [500, 1000, 2000, 5000, 10000];
type Eth = EIP1193Provider & { isMiniPay?: boolean };
type State = "idle" | "sending" | "done" | "failed";

export default function Spray({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id);
  const routes = useRoutes(id);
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
      <Page narrow>
        <Eyebrow>{data.event.name}</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-[450] leading-tight">{copy.ended}</h1>
        <a className={`${btn} mt-6`} href={routes.proof}>
          See the proof
        </a>
      </Page>
    );
  }

  return (
    <Page narrow>
      <Eyebrow>{data.event.name}</Eyebrow>
      <h1 className="mt-2 font-display text-5xl font-[450] leading-[1.1]">Spray {data.event.celebrantName}</h1>
      <p className="mt-3 text-base font-[360] text-graphite">
        Your dollars land as naira for the celebrant and pay the vendors. {data.totals.count} {data.totals.count === 1 ? "spray" : "sprays"} so far.
      </p>

      {state === "done" ? (
        <div className="mt-8 rounded-lg bg-ice p-6" role="status">
          <p className="font-display text-3xl font-[450]">Sprayed {naira(amount)}</p>
          <p className="mt-2 text-base text-graphite">{copy.sprayDone}</p>
          <a className="mt-3 inline-block text-sm font-semibold underline" href={txUrl(tx)} target="_blank" rel="noreferrer">
            {copy.viewOnCeloscan}
          </a>
          <button className={`${btn} mt-5 w-full`} onClick={() => setState("idle")}>
            Spray again
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-semibold">
              {copy.nameLabel}
            </label>
            <input
              id="name"
              className="mt-1 w-full border border-edge bg-paper px-3 py-2 text-base font-medium placeholder:text-steel"
              placeholder="For example, Auntie Ngozi"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
            <p className="mt-1 text-sm text-steel">{copy.nameHelp}</p>
          </div>

          <div>
            <p className="text-sm font-semibold" id="amount-label">
              Amount
            </p>
            <div className="mt-1 grid grid-cols-3 gap-2" role="group" aria-labelledby="amount-label">
              {PRESETS.map((n) => (
                <button
                  key={n}
                  aria-pressed={amount === n}
                  onClick={() => setAmount(n)}
                  className={`rounded-[2px] border py-3 text-base font-semibold ${
                    amount === n ? "border-ink bg-ink text-paper" : "border-edge bg-paper text-ink hover:border-ink"
                  }`}
                >
                  {amount === n ? "✓ " : ""}
                  {naira(n)}
                </button>
              ))}
            </div>
          </div>

          <p className="rounded-lg bg-ice p-4 text-sm text-graphite" aria-live="polite">
            {rateFailed ? (
              <>
                {copy.rateFailed}{" "}
                <button className="font-semibold underline" onClick={loadRate}>
                  Retry
                </button>
              </>
            ) : price && rate ? (
              `About ${usdFrom(price)} in USD₮ leaves your wallet, plus a tiny network fee. Today's rate: ${naira(Math.round(Number(rate) / 1e6))} per $1.`
            ) : (
              copy.rateLoading
            )}
          </p>

          <div>
            <button disabled={!price || state === "sending"} onClick={spray} className={`${btn} w-full py-3 text-lg`}>
              {state === "sending" ? copy.waitingForWallet : `Spray ${naira(amount)}`}
            </button>
            <p className="mt-3 min-h-6 text-sm font-medium text-brown" role="alert">
              {msg}
            </p>
          </div>
        </div>
      )}
      <p className="mt-10 border-t border-rule pt-4 text-sm text-steel">
        <a href={routes.board} className="underline">
          Live board
        </a>
        {" · "}
        <a href={routes.proof} className="underline">
          Proof
        </a>
      </p>
    </Page>
  );
}
