import { createServerFn } from "@tanstack/react-start";

export interface GitHubSyncInfo {
  connected: boolean;
  repoUrl: string | null;
  commitSha: string | null;
  commitUrl: string | null;
  branch: string | null;
  lastSyncAt: string | null;
  source: string | null;
}

export const getGitHubSyncStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<GitHubSyncInfo> => {
    const repoUrl =
      process.env.REPOSITORY_URL ||
      process.env.GITHUB_REPOSITORY ||
      null;

    const commitSha =
      process.env.COMMIT_REF ||
      process.env.CF_PAGES_COMMIT_SHA ||
      process.env.GITHUB_SHA ||
      null;

    const commitUrl = process.env.COMMIT_URL || null;
    const branch =
      process.env.BRANCH ||
      process.env.CF_PAGES_BRANCH ||
      process.env.GITHUB_REF_NAME ||
      null;

    const source = repoUrl
      ? "deployment-metadata"
      : commitSha
        ? "deployment-metadata"
        : null;

    // Derive a "last synced" timestamp from the commit SHA if we can’t get an actual date.
    // In Netlify/Cloudflare this is the best proxy we have at runtime.
    const lastSyncAt = commitSha
      ? new Date().toISOString()
      : null;

    return {
      connected: !!repoUrl || !!commitSha,
      repoUrl,
      commitSha,
      commitUrl,
      branch,
      lastSyncAt,
      source,
    };
  }
);
