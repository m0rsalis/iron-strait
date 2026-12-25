// A single dropped request must not cost a match: try again twice, a little later each time.
export const again = async (f, n = 3, wait = 250) => { for (let i = 1; ; i++) try { return await f(); } catch (e) { if (i >= n) throw e; await new Promise((r) => setTimeout(r, wait * i)); } };
export const grab = (u, as) => again(async () => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[as](); });
