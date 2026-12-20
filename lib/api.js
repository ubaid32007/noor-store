export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  } catch { const e = new Error('Could not reach the store. Check your connection and try again.'); e.status = 0; throw e; }
  let data = null; try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) { const e = new Error((data && data.error) || 'Something went wrong. Please try again.'); e.status = res.status; throw e; }
  return data;
}
