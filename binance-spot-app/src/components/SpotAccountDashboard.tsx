'use client';

import { useCallback, useMemo, useState } from 'react';

type Balance = {
  asset: string;
  free: string;
  locked: string;
};

type BinanceAccount = {
  makerCommission: number;
  takerCommission: number;
  buyerCommission: number;
  sellerCommission: number;
  canTrade: boolean;
  canWithdraw: boolean;
  canDeposit: boolean;
  accountType: string;
  balances: Balance[];
  updateTime: number;
};

type AccountResponse = {
  account: BinanceAccount;
};

const numberFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 8,
});

const stableAssets = new Set(['USDT', 'USDC', 'BUSD', 'FDUSD', 'TUSD', 'DAI']);

export function SpotAccountDashboard() {
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [account, setAccount] = useState<BinanceAccount | null>(null);
  const [useServerCredentials, setUseServerCredentials] = useState(true);

  const filteredBalances = useMemo(() => {
    if (!account) return [];

    return account.balances
      .map((balance) => ({
        ...balance,
        free: parseFloat(balance.free),
        locked: parseFloat(balance.locked),
      }))
      .filter(({ free, locked }) => free > 0 || locked > 0)
      .sort((a, b) => {
        const aStable = stableAssets.has(a.asset);
        const bStable = stableAssets.has(b.asset);
        if (aStable && !bStable) return -1;
        if (!aStable && bStable) return 1;
        return b.free + b.locked - (a.free + a.locked);
      });
  }, [account]);

  const fetchAccount = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const shouldUseServerSide = useServerCredentials || (!apiKey && !apiSecret);
      const response = await fetch('/api/binance/account', {
        method: shouldUseServerSide ? 'GET' : 'POST',
        headers: shouldUseServerSide
          ? undefined
          : {
              'Content-Type': 'application/json',
            },
        body: shouldUseServerSide
          ? undefined
          : JSON.stringify({
              apiKey,
              apiSecret,
            }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? 'Unable to fetch account information.');
      }

      setAccount(data.account);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error fetching account.';
      setError(message);
      setAccount(null);
    } finally {
      setLoading(false);
    }
  }, [apiKey, apiSecret, useServerCredentials]);

  const accountSummary = useMemo(() => {
    if (!account) return null;
    const totalFree = filteredBalances.reduce(
      (sum, { free }) => sum + free,
      0,
    );
    const totalLocked = filteredBalances.reduce(
      (sum, { locked }) => sum + locked,
      0,
    );

    return {
      totalFree,
      totalLocked,
    };
  }, [account, filteredBalances]);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <header className="mb-6 flex flex-col gap-2">
          <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
            Binance Spot Portfolio
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Connect using credentials stored on the server or enter keys locally
            for a one-off session. Keys provided here never persist.
          </p>
        </header>

        <div className="space-y-4">
          <label className="flex items-center gap-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-zinc-300 text-amber-500 focus:ring-amber-500 dark:border-zinc-700"
              checked={useServerCredentials}
              onChange={(event) => setUseServerCredentials(event.target.checked)}
            />
            Use server-side credentials (environment variables)
          </label>

          {!useServerCredentials && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="apiKey"
                  className="text-sm font-medium text-zinc-700 dark:text-zinc-200"
                >
                  API Key
                </label>
                <input
                  id="apiKey"
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-amber-400 dark:focus:ring-amber-900/40"
                  placeholder="Enter your Binance API key"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value.trim())}
                  autoComplete="off"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="apiSecret"
                  className="text-sm font-medium text-zinc-700 dark:text-zinc-200"
                >
                  API Secret
                </label>
                <input
                  id="apiSecret"
                  type="password"
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-amber-400 dark:focus:ring-amber-900/40"
                  placeholder="Enter your Binance API secret"
                  value={apiSecret}
                  onChange={(event) => setApiSecret(event.target.value.trim())}
                  autoComplete="off"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={fetchAccount}
              disabled={loading || (!useServerCredentials && (!apiKey || !apiSecret))}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2 text-sm font-semibold text-white shadow transition hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-amber-300 disabled:text-white/70 dark:focus:ring-offset-zinc-900"
            >
              {loading ? 'Fetching…' : 'Load Spot Balances'}
            </button>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Ensure your keys have read-only access.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-200">
              {error}
            </div>
          )}
        </div>
      </section>

      {account ? (
        <section className="space-y-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
              Account Overview
            </h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                <dt className="text-xs uppercase tracking-wide text-amber-600 dark:text-amber-400">
                  Total Free Assets
                </dt>
                <dd className="mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {accountSummary
                    ? numberFormatter.format(accountSummary.totalFree)
                    : '0'}
                </dd>
              </div>

              <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
                <dt className="text-xs uppercase tracking-wide text-blue-600 dark:text-blue-400">
                  Total Locked Assets
                </dt>
                <dd className="mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {accountSummary
                    ? numberFormatter.format(accountSummary.totalLocked)
                    : '0'}
                </dd>
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
                <dt className="text-xs uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                  Trading Enabled
                </dt>
                <dd className="mt-2 text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                  {account.canTrade ? 'Yes' : 'No'}
                </dd>
              </div>

              <div className="rounded-lg border border-purple-500/20 bg-purple-500/5 p-4">
                <dt className="text-xs uppercase tracking-wide text-purple-600 dark:text-purple-400">
                  Account Type
                </dt>
                <dd className="mt-2 text-lg font-semibold text-purple-600 dark:text-purple-400">
                  {account.accountType}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <header className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                Asset Breakdown
              </h2>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Last Sync:{' '}
                {new Date(account.updateTime).toLocaleString(undefined, {
                  hour12: false,
                })}
              </span>
            </header>

            <div className="max-h-[480px] overflow-y-auto">
              <table className="min-w-full divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
                <thead className="bg-zinc-50/60 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-800/40 dark:text-zinc-400">
                  <tr>
                    <th className="px-6 py-3 text-left">Asset</th>
                    <th className="px-6 py-3 text-right">Free</th>
                    <th className="px-6 py-3 text-right">Locked</th>
                    <th className="px-6 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white dark:divide-zinc-800 dark:bg-zinc-900">
                  {filteredBalances.map((balance) => {
                    const total = balance.free + balance.locked;
                    return (
                      <tr key={balance.asset} className="hover:bg-amber-50/40 dark:hover:bg-amber-500/10">
                        <td className="px-6 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                          {balance.asset}
                        </td>
                        <td className="px-6 py-3 text-right text-zinc-700 dark:text-zinc-200">
                          {numberFormatter.format(balance.free)}
                        </td>
                        <td className="px-6 py-3 text-right text-zinc-700 dark:text-zinc-200">
                          {numberFormatter.format(balance.locked)}
                        </td>
                        <td className="px-6 py-3 text-right font-semibold text-zinc-900 dark:text-zinc-100">
                          {numberFormatter.format(total)}
                        </td>
                      </tr>
                    );
                  })}

                  {filteredBalances.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-6 py-12 text-center text-sm text-zinc-500 dark:text-zinc-400"
                      >
                        No spot balances with positive amounts.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center text-sm text-zinc-500 shadow-inner dark:border-zinc-700 dark:bg-zinc-900/40 dark:text-zinc-400">
          Spot balances will appear here after you connect to Binance.
        </section>
      )}
    </div>
  );
}

