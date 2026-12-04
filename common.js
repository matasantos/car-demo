// Repository settings. Leave owner/repo empty to detect them from a *.github.io address.
const CONFIG = { owner: "", repo: "", branch: "main", path: "cars.json" };

function repoInfo() {
  let { owner, repo } = CONFIG;
  if ((!owner || !repo) && location.hostname.endsWith(".github.io")) {
    owner = owner || location.hostname.split(".")[0];
    const first = location.pathname.split("/").filter(Boolean)[0];
    repo = repo || (first && !first.endsWith(".html") ? first : location.hostname);
  }
  return owner && repo ? { owner, repo } : null;
}

// GitHub REST API "repository contents" endpoint:
// https://docs.github.com/en/rest/repos/contents
async function github(method, token, body) {
  const { owner, repo } = repoInfo();
  let url = `https://api.github.com/repos/${owner}/${repo}/contents/${CONFIG.path}`;
  if (method === "GET") url += `?ref=${encodeURIComponent(CONFIG.branch)}`;
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2026-03-10",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method, headers, cache: "no-store",
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.message || res.statusText);
    err.status = res.status;
    throw err;
  }
  return json;
}

// base64 <-> UTF-8 text (keeps accented characters intact)
const decode = (b64) =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, "")), (c) => c.charCodeAt(0)));
const encode = (text) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)));

// Returns { data, sha, source }. sha is null when read from the local/published file.
async function loadDb(token) {
  if (repoInfo()) {
    try {
      const file = await github("GET", token);
      return { data: JSON.parse(decode(file.content)), sha: file.sha, source: "GitHub repository" };
    } catch (err) {
      if (token) throw err;
      console.warn("GitHub API read failed:", err.message);
    }
  }
  const res = await fetch(CONFIG.path, { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not read ${CONFIG.path} (${res.status})`);
  return { data: await res.json(), sha: null, source: "published copy (may be behind)" };
}

function setStatus(text, isError) {
  const el = document.getElementById("status");
  el.textContent = text;
  el.className = isError ? "error" : "";
}

function cell(row, content) {
  const td = row.insertCell();
  td.append(content);
  return td;
}
