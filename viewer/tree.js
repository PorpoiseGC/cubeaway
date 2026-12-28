// The list of parts as a tree, as in the version that runs on a GameCube: groups, the parts in them, the parts on those, and numbered screws gathered into sets.
// Arrow keys work like the D-pad there: up and down move, right opens, left closes, Enter goes to the part. Whatever the cursor is on lights up.
const el = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
/** hooks: { info, parent(id), listed(id), exists(id), tag(id), go(id), light(id), glow(ids, name) }. fill() rebuilds the rows, reveal(id) opens the way to a part and marks it. */
export function createTree(box, count, hooks) {
  const { info } = hooks, open = new Set(); let at = null, query = '', nodes = new Map(), tops = [];
  /** Works out what is under what. A part goes under the part it is fixed to if both are in the same group, and under the group if not. */
  function grow() {
    nodes = new Map(); tops = []; const node = (id, name, up) => { const n = { id, name, up, kids: [] }; nodes.set(id, n); (up ? up.kids : tops).push(n); return n; }, ids = Object.keys(info.parts).filter(id => query ? hooks.exists(id) : hooks.listed(id)), here = new Set(ids);
    if (query) { for (const [g, name] of Object.entries(info.groups)) { const hits = ids.filter(id => info.parts[id].group === g && `${id} ${info.parts[id].name} ${info.parts[id].text}`.toLowerCase().includes(query)); if (hits.length) { const top = node(`group:${g}`, name, null); for (const id of hits) node(id, info.parts[id].name, top).part = true; } } return; }
    for (const [g, name] of Object.entries(info.groups)) node(`group:${g}`, name, null);
    const over = (id) => { const up = hooks.parent(id); return up && here.has(up) && info.parts[up].group === info.parts[id].group ? up : `group:${info.parts[id].group}`; }, kin = new Map(), key = (id) => `${over(id)}/${id.replace(/\d+$/, '')}`, screw = (id) => /screw-.*\d$/.test(id);
    for (const id of ids) if (screw(id)) kin.set(key(id), (kin.get(key(id)) || 0) + 1);
    const place = (id) => { if (nodes.has(id)) return nodes.get(id); const u = over(id); let up = nodes.get(u) || place(u); if (screw(id) && kin.get(key(id)) > 1) { const k = `set:${key(id)}`; up = nodes.get(k) || node(k, `${info.parts[id].name.replace(/ \d+ of \d+$/, '')}s`, up); } const n = node(id, info.parts[id].name, up); n.part = true; return n; };
    ids.forEach(place); tops = tops.filter(n => n.kids.length);
  }
  const all = (n) => [...(n.part ? [n.id] : []), ...n.kids.flatMap(all)], isOpen = (n) => n.kids.length > 0 && (!!query || open.has(n.id)), rows = () => [...box.children].filter(r => r.dataset.id), row = (id) => rows().find(r => r.dataset.id === id);
  function draw() {
    const focus = box.contains(document.activeElement), top = box.scrollTop, out = [], walk = (n, depth, i, l) => {
      const r = el('div', n.part ? 'part' : 'kind'), more = n.kids.length > 0, tag = n.part ? hooks.tag(n.id) : String(all(n).length); r.dataset.id = n.id; r.role = 'treeitem'; r.tabIndex = -1; r.style.setProperty('--depth', depth); r.setAttribute('aria-level', depth + 1); r.setAttribute('aria-posinset', i + 1); r.setAttribute('aria-setsize', l); r.setAttribute('aria-selected', n.id === at); if (more) r.setAttribute('aria-expanded', isOpen(n));
      if (n.part && tag) r.classList.add('away'); r.append(el('i', ''), el('span', '', n.name)); if (tag) r.append(el('small', '', tag)); out.push(r); if (isOpen(n)) n.kids.forEach((k, j) => walk(k, depth + 1, j, n.kids.length)); };
    tops.forEach((n, i) => walk(n, 0, i, tops.length)); if (!out.length) out.push(el('p', '', 'No part matches that.')); box.replaceChildren(...out); box.scrollTop = top;
    const home = row(at) || rows()[0]; if (home) home.tabIndex = 0; if (focus) home?.focus({ preventScroll: true }); const n = tops.reduce((s, t) => s + all(t).length, 0); count.textContent = query ? `${n} found` : n;
  }
  const flip = (n, on = !open.has(n.id)) => { if (query || !n.kids.length) return; open[on ? 'add' : 'delete'](n.id); draw(); };
  /** Scrolls the list, and only the list, so that the row and one more on either side show. */
  const show = (r) => { if (!r || box.scrollHeight <= box.clientHeight) return; const h = r.offsetHeight, y = r.offsetTop - box.offsetTop; box.scrollTop = Math.min(y - h, Math.max(box.scrollTop, y + 2 * h - box.clientHeight)); };
  const mark = (id) => { at = id; for (const r of rows()) { const on = r.dataset.id === id; r.setAttribute('aria-selected', on); r.tabIndex = on ? 0 : -1; } if (!row(id) && rows()[0]) rows()[0].tabIndex = 0; };
  /** Moves the cursor. A part is chosen without moving the camera, and a group or set lights up as a whole. */
  const move = (n) => { if (!n) return; mark(n.id); if (n.part) hooks.light(n.id); else hooks.glow(all(n), n.name); at = n.id; mark(n.id); const r = row(n.id); show(r); r?.focus({ preventScroll: box.scrollHeight > box.clientHeight }); };
  box.role = 'tree'; box.onclick = (e) => { const r = e.target.closest('[data-id]'), n = r && nodes.get(r.dataset.id); if (!n) return; if (e.target.tagName === 'I' && n.kids.length) { flip(n); return; } if (n.part) { if (!open.has(n.id)) flip(n, true); hooks.go(n.id); } else { const on = !open.has(n.id); move(n); flip(n, on); } };
  box.onkeydown = (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const l = rows().map(r => nodes.get(r.dataset.id)), n = nodes.get(document.activeElement?.dataset.id), i = l.indexOf(n); if (i < 0) return;
    const act = { ArrowDown: () => move(l[i + 1]), ArrowUp: () => move(l[i - 1]), Home: () => move(l[0]), End: () => move(l.at(-1)), ArrowRight: () => { if (!n.kids.length) return; if (isOpen(n)) move(n.kids[0]); else flip(n, true); }, ArrowLeft: () => { if (isOpen(n) && !query) flip(n, false); else move(n.up); }, Enter: () => n.part ? hooks.go(n.id) : flip(n), ' ': () => n.part ? hooks.go(n.id) : flip(n) }[e.key]; if (act) { e.preventDefault(); e.stopPropagation(); act(); } };
  return { fill(q = '') { query = q.trim().toLowerCase(); grow(); draw(); }, focus() { (row(at) || rows()[0])?.focus(); },
    reveal(id) { const n = nodes.get(id); if (!n) { mark(null); return; } let shut = false; if (!query) for (let u = n.up; u; u = u.up) if (!open.has(u.id)) { open.add(u.id); shut = true; } at = id; if (shut) draw(); mark(id); show(row(id)); } };
}
