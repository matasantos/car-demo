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

// Read the data with the GitHub REST API "repository contents" endpoint:
// https://docs.github.com/en/rest/repos/contents
async function github() {
  const { owner, repo } = repoInfo();
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${CONFIG.path}?ref=${encodeURIComponent(CONFIG.branch)}`;
  const res = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2026-03-10" },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  return res.json();
}

// base64 -> UTF-8 text (keeps accented characters intact)
const decode = (b64) =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, "")), (c) => c.charCodeAt(0)));

// Returns { data, source }.
async function loadDb() {
  if (repoInfo()) {
    try {
      const file = await github();
      return { data: JSON.parse(decode(file.content)), source: "GitHub repository" };
    } catch (err) {
      console.warn("GitHub API read failed:", err.message);
    }
  }
  const res = await fetch(CONFIG.path, { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not read ${CONFIG.path} (${res.status})`);
  return { data: await res.json(), source: "published copy (may be behind)" };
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
