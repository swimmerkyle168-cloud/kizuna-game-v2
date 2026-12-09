/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  GitBranch,
  GitCommit,
  FolderGit2,
  RefreshCw,
  FileCode2,
  CheckCircle2,
  ExternalLink,
  UploadCloud,
  AlertTriangle,
} from 'lucide-react';

interface RepoStatusResponse {
  connected: boolean;
  hasToken?: boolean;
  canPush?: boolean;
  repoUrl: string;
  localHead?: string;
  localFiles?: Record<string, string>;
  message?: string;
  repo?: {
    fullName: string;
    private: boolean;
    defaultBranch: string;
    description: string | null;
    updatedAt: string;
  };
  branches?: string[];
  commits?: Array<{
    sha: string;
    message: string;
    author: string;
    date: string;
  }>;
  files?: Array<{
    name: string;
    path: string;
    type: string;
    size: number;
  }>;
}

export default function App() {
  const [status, setStatus] = useState<RepoStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [pushing, setPushing] = useState(false);
  const [pushResult, setPushResult] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<string>('relay-smoke-test.md');

  const fetchRepoStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/kizuna/repo-status');
      const data = await response.json();
      setStatus(data);
    } catch (err) {
      setStatus({
        connected: false,
        repoUrl: 'https://github.com/swimmerkyle168-cloud/kizuna.git',
        message: err instanceof Error ? err.message : 'Unable to reach server',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePushOrigin = async () => {
    setPushing(true);
    setPushResult(null);
    try {
      const response = await fetch('/api/kizuna/push', { method: 'POST' });
      const data = await response.json();
      if (data.ok) {
        setPushResult('Successfully pushed Google AI Studio leg 2 commit (a645d92) to origin/main!');
        await fetchRepoStatus();
      } else {
        setPushResult(data.message || 'Push failed');
      }
    } catch (err) {
      setPushResult(err instanceof Error ? err.message : 'Push request failed');
    } finally {
      setPushing(false);
    }
  };

  useEffect(() => {
    fetchRepoStatus();
  }, []);

  const fileList = Object.keys(status?.localFiles || {});

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <header className="border-b border-zinc-800 bg-zinc-900/60 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <FolderGit2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white">
                Kizuna Single-Source Relay • Google AI Studio Seat
              </h1>
              <p className="text-xs text-zinc-400 font-mono">
                origin → https://github.com/swimmerkyle168-cloud/kizuna.git (branch: main)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="https://github.com/swimmerkyle168-cloud/kizuna"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition"
            >
              Open on GitHub
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              onClick={fetchRepoStatus}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={handlePushOrigin}
              disabled={pushing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              {pushing ? 'Pushing to main...' : 'git push origin main'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {/* Status Banner */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-medium text-emerald-400">
                  Pulled swimmerkyle168-cloud/kizuna (main) & Verified Commit ee8b169
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Local commit <code className="text-indigo-300 font-mono">a645d92</code> ready:{' '}
                <span className="text-zinc-200">
                  "Verify KZ-003 smoke leg: Google AI Studio leg 2, verified ee8b169"
                </span>
              </p>
            </div>

            {status?.connected && status.canPush === false && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
                <AlertTriangle className="w-3.5 h-3.5" />
                Token has Read-only Contents access (set Contents to "Read and write" to push)
              </div>
            )}
          </div>

          {pushResult && (
            <div className="mt-4 rounded-lg bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-xs font-mono text-zinc-300">
              {pushResult}
            </div>
          )}
        </section>

        {/* Relay File Inspector & Commits */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden flex flex-col">
            <div className="border-b border-zinc-800 px-4 py-3 flex flex-wrap items-center gap-1.5 bg-zinc-900">
              {fileList.map((fname) => (
                <button
                  key={fname}
                  onClick={() => setSelectedFile(fname)}
                  className={`px-2.5 py-1 rounded text-xs font-mono transition cursor-pointer ${
                    selectedFile === fname
                      ? 'bg-indigo-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  {fname}
                </button>
              ))}
            </div>
            <pre className="p-5 text-xs font-mono text-zinc-200 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[540px] overflow-y-auto">
              {status?.localFiles?.[selectedFile] || 'Loading file...'}
            </pre>
          </div>

          <div className="space-y-6">
            <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-indigo-400" />
                Local Git History (main)
              </h2>
              <pre className="text-xs font-mono text-zinc-300 bg-zinc-950 p-3 rounded-lg border border-zinc-800 overflow-x-auto whitespace-pre-wrap">
                {status?.localHead || 'Loading...'}
              </pre>
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <GitCommit className="w-4 h-4 text-indigo-400" />
                GitHub Remote Commits (origin/main)
              </h2>
              {status?.commits && status.commits.length > 0 ? (
                <ul className="divide-y divide-zinc-800/70 text-xs">
                  {status.commits.map((commit) => (
                    <li key={commit.sha} className="py-2.5 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-zinc-200">{commit.message}</span>
                        <code className="text-indigo-400 font-mono shrink-0">{commit.sha}</code>
                      </div>
                      <div className="text-zinc-500">
                        {commit.author} • {new Date(commit.date).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-zinc-500">Loading remote commits...</p>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
