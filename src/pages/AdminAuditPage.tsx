import { useState } from 'react';

interface AuditLog {
  id: number;
  occurredAt: string;
  actorAccountId: string | null;
  method: string;
  action: string;
  status: number;
  details: Record<string, unknown>;
}

export function AdminAuditPage() {
  const [key, setKey] = useState('');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  async function loadLogs(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/audit-logs', {
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
        cache: 'no-store',
      });
      const payload = await response.json() as { logs?: AuditLog[]; message?: string };
      if (!response.ok) throw new Error(payload.message || 'Admin access was denied.');
      setLogs(Array.isArray(payload.logs) ? payload.logs : []);
      setAuthenticated(true);
    } catch (err) {
      setAuthenticated(false);
      setLogs([]);
      setError(err instanceof Error ? err.message : 'Could not load the audit log.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-10">
      <section className="mx-auto w-full max-w-5xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-400">Teyra AI Studio</p>
          <h1 className="mt-2 text-3xl font-bold">Admin audit log</h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-400">
            Private activity history. Only requests authorized by the server can view these records.
          </p>
        </div>

        {!authenticated && (
          <form onSubmit={loadLogs} className="max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <label htmlFor="admin-key" className="mb-2 block text-sm font-medium">Admin access key</label>
            <input
              id="admin-key"
              type="password"
              autoComplete="current-password"
              value={key}
              onChange={(event) => setKey(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-emerald-400"
              placeholder="Enter the server-configured admin key"
            />
            <button disabled={loading} className="mt-4 rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950 disabled:opacity-60">
              {loading ? 'Checking access…' : 'Sign in to admin'}
            </button>
            {error && <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p>}
          </form>
        )}

        {authenticated && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-400">Showing the latest {logs.length} records.</p>
              <button onClick={() => void loadLogs(new Event('submit') as unknown as React.FormEvent<HTMLFormElement>)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-900">Refresh</button>
            </div>
            {error && <p role="alert" className="mb-4 text-sm text-rose-300">{error}</p>}
            <div className="overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead className="bg-slate-900 text-slate-300">
                  <tr>
                    <th className="p-3">Time (UTC)</th><th className="p-3">Account</th><th className="p-3">Action</th><th className="p-3">Method</th><th className="p-3">Result</th><th className="p-3">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-t border-slate-800 align-top">
                      <td className="p-3 whitespace-nowrap">{log.occurredAt}</td>
                      <td className="p-3">{log.actorAccountId ?? 'Unknown / anonymous'}</td>
                      <td className="p-3">{log.action}</td>
                      <td className="p-3">{log.method}</td>
                      <td className="p-3">{log.status}</td>
                      <td className="max-w-md p-3"><pre className="whitespace-pre-wrap break-words text-xs text-slate-400">{JSON.stringify(log.details, null, 2)}</pre></td>
                    </tr>
                  ))}
                  {logs.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-slate-400">No activity has been recorded yet.</td></tr>}
                </tbody>
              </table>
            </div>
            <button onClick={() => { setAuthenticated(false); setLogs([]); setKey(''); }} className="mt-5 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-900">Sign out</button>
          </>
        )}
      </section>
    </main>
  );
}
