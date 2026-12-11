// Shared helpers for the save/read code (runs in the raina-learning Cloudflare Worker).
// The GitHub token is NOT in this file. Add it in Cloudflare:
//   Workers & Pages -> raina-learning -> Settings -> Variables and Secrets -> Add
//   Type: Secret   Name: GITHUB_TOKEN   Value: your fine-grained token (Contents: Read and write, this repo only)
// Optional plain variables: GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH (defaults below).

export function cfg(env) {
  return {
    owner: env.GITHUB_OWNER || 'kacharo',
    repo: env.GITHUB_REPO || '8thGrade',
    branch: env.GITHUB_BRANCH || 'main',
    token: env.GITHUB_TOKEN || ''
  };
}

export function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

export function gh(c, path, init = {}) {
  const headers = Object.assign({
    'Authorization': 'Bearer ' + c.token,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': '8thgrade-learning-hub'          // GitHub rejects requests without one
  }, init.headers || {});
  return fetch('https://api.github.com/repos/' + encodeURIComponent(c.owner) + '/' + encodeURIComponent(c.repo) + path,
    Object.assign({}, init, { headers }));
}

export function encPath(p) { return p.split('/').map(encodeURIComponent).join('/'); }

// No ".", "..", empty or odd path parts.
export function cleanParts(p) {
  return typeof p === 'string' && p.length > 0 && p.length < 300 &&
    p.split('/').every(s => s && s !== '.' && s !== '..' && /^[A-Za-z0-9_.-]+$/.test(s));
}
