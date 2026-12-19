export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  latestCommitSha: string;
  latestCommitMessage: string;
  releaseUrl: string;
  downloadExeUrl: string | null;
  checkedAt: number;
  error?: string;
}

const REPO_OWNER = 'rexshimura';
const REPO_NAME = 'life-tracker';
export const RELEASES_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}/releases/latest`;

export function openUpdateDownload(url: string = RELEASES_URL): void {
  if (window.electronWindow?.openExternal) {
    window.electronWindow.openExternal(url);
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export async function resolveLatestExeUrl(): Promise<string | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const release = (await res.json()) as {
      assets?: { name?: string; browser_download_url?: string }[];
    };
    const assets = release.assets ?? [];
    const portable = assets.find(
      (a) =>
        a.name?.endsWith('.exe') &&
        !a.name.includes('Setup') &&
        !a.name.includes('__uninstaller')
    );
    const anyExe = portable || assets.find((a) => a.name?.endsWith('.exe'));
    return anyExe?.browser_download_url ?? null;
  } catch {
    return null;
  }
}

export async function downloadAndInstallUpdate(
  downloadExeUrl?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const url = downloadExeUrl || (await resolveLatestExeUrl());
  if (!url) {
    return { ok: false, error: 'No .exe asset found in the latest GitHub Release yet.' };
  }

  if (window.electronWindow?.installUpdate) {
    return window.electronWindow.installUpdate(url);
  }

  openUpdateDownload(url);
  return { ok: true };
}

export async function checkForGitHubUpdate(): Promise<UpdateCheckResult> {
  const currentVersion = __APP_VERSION__;
  const currentCommit = __BUILD_COMMIT__;

  if (!navigator.onLine) {
    return {
      hasUpdate: false,
      currentVersion,
      latestVersion: currentVersion,
      latestCommitSha: currentCommit,
      latestCommitMessage: '',
      releaseUrl: RELEASES_URL,
      downloadExeUrl: null,
      checkedAt: Date.now(),
      error: 'Offline',
    };
  }

  try {
    const [commitRes, pkgRes, exeUrl] = await Promise.all([
      fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/commits/main`, {
        cache: 'no-store',
      }),
      fetch(`https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/package.json`, {
        cache: 'no-store',
      }),
      resolveLatestExeUrl(),
    ]);

    let latestCommitSha = currentCommit;
    let latestCommitMessage = '';
    if (commitRes.ok) {
      const commitData = (await commitRes.json()) as {
        sha?: string;
        commit?: { message?: string };
      };
      latestCommitSha = commitData.sha ?? currentCommit;
      latestCommitMessage = (commitData.commit?.message ?? '').split('\n')[0];
    }

    let latestVersion = currentVersion;
    if (pkgRes.ok) {
      const pkgData = (await pkgRes.json()) as { version?: string };
      if (pkgData.version) latestVersion = pkgData.version;
    }

    const versionChanged = latestVersion !== currentVersion;
    const commitChanged =
      Boolean(currentCommit) && Boolean(latestCommitSha) && latestCommitSha !== currentCommit;

    return {
      hasUpdate: versionChanged || commitChanged,
      currentVersion,
      latestVersion,
      latestCommitSha,
      latestCommitMessage,
      releaseUrl: RELEASES_URL,
      downloadExeUrl: exeUrl,
      checkedAt: Date.now(),
    };
  } catch (err) {
    return {
      hasUpdate: false,
      currentVersion,
      latestVersion: currentVersion,
      latestCommitSha: currentCommit,
      latestCommitMessage: '',
      releaseUrl: RELEASES_URL,
      downloadExeUrl: null,
      checkedAt: Date.now(),
      error: err instanceof Error ? err.message : 'Update check failed',
    };
  }
}
