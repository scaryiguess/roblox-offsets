const REPO_OWNER = "scaryiguess";
const REPO_NAME = "roblox-offsets";
const WORKFLOW_FILE = "dump.yml";
const BRANCH = "main";
const UA = "RobloxOffsets-Watchdog/1.0";

async function getLiveRobloxVersion() {
  const r = await fetch("https://clientsettingscdn.roblox.com/v2/client-version/WindowsPlayer", {
    headers: { "User-Agent": UA, "Cache-Control": "no-cache", Pragma: "no-cache" },
    cf: { cacheTtl: 0 },
  });
  if (!r.ok) throw new Error(`Roblox CDN returned HTTP ${r.status}`);
  const data = await r.json();
  if (!data.clientVersionUpload) throw new Error("clientVersionUpload missing in CDN response");
  return data.clientVersionUpload;
}

async function githubApi(env, path, options = {}) {
  return fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${env.GH_TOKEN}`,
      "User-Agent": UA,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {}),
    },
    cf: { cacheTtl: 0 },
  });
}

async function getRepoVersion(env) {
  const r = await githubApi(env, `/contents/version?ref=${BRANCH}`, {
    headers: { Accept: "application/vnd.github.raw+json" },
  });
  if (!r.ok) throw new Error(`GitHub contents API returned HTTP ${r.status}`);
  return (await r.text()).trim();
}

async function hasActiveRun(env) {
  const r = await githubApi(
    env,
    `/actions/workflows/${WORKFLOW_FILE}/runs?per_page=5`
  );
  if (!r.ok) return false; // fail open: GitHub has its own concurrency group anyway
  const data = await r.json();
  return (data.workflow_runs || []).some(
    (run) => run.status === "in_progress" || run.status === "queued"
  );
}

async function runCheck(env) {
  const [liveVersion, repoVersion] = await Promise.all([
    getLiveRobloxVersion(),
    getRepoVersion(env),
  ]);
  const upToDate = liveVersion === repoVersion;
  const result = {
    checkedAt: new Date().toISOString(),
    liveVersion,
    repoVersion,
    upToDate,
    action: "none",
  };

  if (upToDate) return result;

  if (await hasActiveRun(env)) {
    result.action = "skipped_run_already_active";
    return result;
  }

  const disp = await githubApi(
    env,
    `/actions/workflows/${WORKFLOW_FILE}/dispatches`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref: BRANCH, inputs: { force: false } }),
    }
  );

  if (disp.status !== 204) {
    const body = await disp.text();
    throw new Error(`workflow_dispatch failed HTTP ${disp.status}: ${body}`);
  }

  result.action = "dispatched_workflow";
  return result;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      runCheck(env)
        .then((r) => console.log(JSON.stringify(r)))
        .catch((e) => console.error("Watchdog error:", e && e.message ? e.message : String(e)))
    );
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/check") {
        const result = await runCheck(env);
        return new Response(JSON.stringify(result, null, 2), {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-store",
          },
        });
      }

      const [liveVersion, repoVersion] = await Promise.all([
        getLiveRobloxVersion(),
        getRepoVersion(env),
      ]);
      return new Response(
        JSON.stringify(
          {
            service: "Roblox FFlag Watchdog (Cloudflare cron every 5 min)",
            liveVersion,
            repoVersion,
            upToDate: liveVersion === repoVersion,
            links: {
              hpp: `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${BRANCH}/FFlags.hpp`,
              json: `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${BRANCH}/FFlags.json`,
            },
          },
          null,
          2
        ),
        {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-store",
          },
        }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) }),
        { status: 500, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }
      );
    }
  },
};
