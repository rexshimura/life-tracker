export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  latestCommitSha: string;
  latestCommitMessage: string;
  releaseUrl: string;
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
      checkedAt: Date.now(),
      error: 'Offline',
    };
  }

  try {
    const [commitRes, pkgRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/commits/main`, {
        cache: 'no-store',
      }),
      fetch(`https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/package.json`, {
        cache: 'no-store',
      }),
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
      checkedAt: Date.now(),
      error: err instanceof Error ? err.message : 'Update check failed',
    };
  }
}
