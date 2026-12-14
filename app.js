async function hash(file) {
  if (!globalThis.crypto?.subtle)
    throw Error("Open in a current browser on localhost or HTTPS.");
  const data = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(data), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function parse(s) {
  let x = JSON.parse(s);
  if (
    x.format !== "traceleaf-1" ||
    !Array.isArray(x.files) ||
    !x.files.length ||
    x.files.length > 5000
  )
    throw Error("Invalid snapshot format.");
  let m = new Map();
  for (const entry of x.files) {
    if (!Array.isArray(entry) || entry.length !== 2)
      throw Error("Invalid entry.");
    let [p, h] = entry;
    if (
      typeof p !== "string" ||
      !p ||
      p.length > 1024 ||
      m.has(p) ||
      typeof h !== "string" ||
      !/^[a-f0-9]{64}$/.test(h)
    )
      throw Error("Invalid path, duplicate or malformed hash.");
    m.set(p, h);
  }
  return m;
}
function diff(a, b) {
  return [...new Set([...a.keys(), ...b.keys()])]
    .sort()
    .map((path) => ({
      path,
      state: !a.has(path)
        ? "Added"
        : !b.has(path)
          ? "Removed"
          : a.get(path) === b.get(path)
            ? "Unchanged"
            : "Changed",
      before: a.get(path) ?? null,
      after: b.get(path) ?? null,
    }));
}
function download(name, data) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const el = (id) => document.getElementById(id),
  states = ["Changed", "Added", "Removed", "Unchanged"];
let trusted = null,
  rows = null,
  busy = false,
  historyList = [],
  stamp = "",
  sample = false;
function element(tag, text, cls = "") {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = cls;
  return e;
}
function controls() {
  for (const id of [
    "pick",
    "load",
    "reset",
    "demo",
    "save",
    "compare",
    "report",
    "pdf",
  ])
    el(id).disabled =
      busy ||
      (["save", "compare"].includes(id) && !trusted) ||
      (["report", "pdf"].includes(id) && !rows);
}
async function scan(files) {
  if (!files.length || files.length > 5000)
    throw Error("Choose 1 to 5,000 files.");
  const map = new Map(),
    bar = el("progress");
  bar.hidden = false;
  bar.max = files.length;
  bar.value = 0;
  let last = performance.now();
  for (const { file, path } of files) {
    if (!path || path.length > 1024 || map.has(path) || file.size > 67108864)
      throw Error("Invalid or duplicate path, or file larger than 64 MiB.");
    el("msg").textContent = "Hashing " + (map.size + 1) + " of " + files.length;
    map.set(path, await hash(file));
    bar.value = map.size;
    if (performance.now() - last > 50) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      last = performance.now();
    }
  }
  return map;
}
// Directory readers may return several batches. Stop only after an empty batch.
async function collect(root) {
  if (!root?.isDirectory)
    throw Error("Drop one folder, or use the folder button.");
  const list = [],
    queue = [[root, ""]];
  while (queue.length) {
    const [dir, prefix] = queue.pop(),
      reader = dir.createReader();
    while (true) {
      const batch = await new Promise((ok, fail) =>
        reader.readEntries(ok, fail),
      );
      if (!batch.length) break;
      for (const item of batch) {
        const path = prefix + item.name;
        if (item.isDirectory) queue.push([item, path + "/"]);
        else if (item.isFile) {
          if (list.length >= 5000) throw Error("Choose at most 5,000 files.");
          list.push({
            file: await new Promise((ok, fail) => item.file(ok, fail)),
            path,
          });
        } else throw Error("Unsupported folder entry.");
      }
    }
  }
  return list;
}
function totals() {
  return states.map((s) => rows?.filter((r) => r.state === s).length || 0);
}
function chart() {
  const ctx = document.querySelector("canvas").getContext("2d"),
    sizes = totals(),
    colors = getComputedStyle(document.documentElement);
  ctx.clearRect(0, 0, 260, 260);
  ctx.lineWidth = 26;
  let start = -Math.PI / 2;
  el("counts").replaceChildren();
  el("total").textContent = rows?.length || 0;
  states.forEach((s, i) => {
    const box = element("div", s, s);
    box.append(element("b", sizes[i]));
    el("counts").append(box);
    const end =
      start + 2 * Math.PI * (rows ? sizes[i] / rows.length : i === 0 ? 1 : 0);
    if (end > start) {
      ctx.strokeStyle = colors
        .getPropertyValue(rows ? "--" + s.toLowerCase() : "--line")
        .trim();
      ctx.beginPath();
      ctx.arc(130, 130, 113, start, end);
      ctx.stroke();
    }
    start = end;
  });
}
function entries(box, r) {
  for (const key of ["before", "after"])
    box.append(element("code", key + "  " + (r[key] || "absent")));
}
function results() {
  const box = el("results"),
    q = el("search").value.toLowerCase();
  box.replaceChildren();
  if (!rows) {
    box.textContent = "Compare a folder to see results.";
    return;
  }
  const list = rows.filter(
    (r) =>
      (!el("filter").selectedIndex || el("filter").value === r.state) &&
      r.path.toLowerCase().includes(q),
  );
  let i = 0;
  function more() {
    const end = Math.min(i + 100, list.length);
    for (; i < end; i++) {
      const r = list[i],
        d = element("details", ""),
        s = element("summary", "");
      s.append(element("span", r.state, r.state), element("bdi", r.path));
      d.append(s);
      entries(d, r);
      box.append(d);
    }
    if (i < list.length) {
      let b = element("button", "Show more (" + (list.length - i) + " left)");
      b.onclick = () => {
        b.remove();
        more();
      };
      box.append(b);
    }
  }
  more();
  if (!list.length) box.textContent = "No matching files.";
}
function summary() {
  return totals()
    .map((v, i) => states[i] + " " + v)
    .join(" · ");
}
function log() {
  el("log").replaceChildren(...historyList.map((x) => element("div", x)));
}
function baseline(m, name) {
  trusted = m;
  sample = name === "Sample";
  el("label").textContent = m
    ? name + " · " + m.size + " files"
    : "Drop a folder here or import a snapshot.";
}
function complete(m) {
  rows = diff(trusted, m);
  stamp = new Date().toLocaleString();
  historyList.unshift((sample ? "Sample · " : "") + stamp + " · " + summary());
  historyList.length = Math.min(historyList.length, 10);
  log();
  return (
    (sample ? "Sample comparison" : "Comparison") +
    " complete. Expand a file to inspect its hashes."
  );
}
async function run(fn) {
  if (busy) return;
  busy = true;
  rows = null;
  el("paper").replaceChildren();
  el("filter").selectedIndex = 0;
  el("search").value = "";
  controls();
  chart();
  results();
  el("msg").textContent = "Reading folder…";
  try {
    el("msg").textContent = await fn();
  } catch (e) {
    el("msg").textContent = "Stopped. " + e.message;
  } finally {
    busy = false;
    el("progress").hidden = true;
    chart();
    results();
    controls();
  }
}
async function processFolder(kind, getFiles) {
  if (kind === "current" && !trusted)
    throw Error("Select a trusted snapshot first.");
  if (kind === "base") baseline(null);
  const m = await scan(await getFiles());
  if (kind === "current") return complete(m);
  baseline(m, "Local snapshot");
  return "Ready. Save your snapshot outside the folder.";
}
for (const [zone, kind] of [
  ["left", "base"],
  ["right", "current"],
]) {
  const z = el(zone);
  z.ondragover = (e) => {
    e.preventDefault();
    z.classList.add("over");
  };
  z.ondragleave = () => z.classList.remove("over");
  z.ondrop = (e) => {
    e.preventDefault();
    z.classList.remove("over");
    const items = e.dataTransfer.items,
      root = items.length === 1 ? items[0].webkitGetAsEntry?.() : null;
    run(() => processFolder(kind, () => collect(root)));
  };
}
for (const event of ["dragover", "drop"])
  window.addEventListener(event, (e) => e.preventDefault());
for (const [button, input] of [
  ["pick", "base"],
  ["load", "manifest"],
  ["compare", "current"],
]) {
  el(button).onclick = () => el(input).click();
  el(input).onchange = () => {
    const files = Array.from(el(input).files);
    el(input).value = "";
    if (!files.length) return;
    run(async () => {
      if (input !== "manifest")
        return processFolder(input, () =>
          files.map((file) => ({
            file,
            path:
              file.webkitRelativePath?.split("/").slice(1).join("/") ||
              file.name,
          })),
        );
      baseline(null);
      if (files[0].size > 33554432) throw Error("Snapshot exceeds 32 MiB.");
      baseline(parse(await files[0].text()), "Imported snapshot");
      return "Snapshot imported. Select the current folder.";
    });
  };
}
el("demo").onclick = () =>
  run(async () => {
    const set = (v, n) =>
      scan(
        [
          ["notes.txt", v],
          ["index.html", "stable"],
          [n, "example"],
        ].map(([path, text]) => ({ path, file: new File([text], path) })),
      );
    baseline(await set("draft", "old.csv"), "Sample");
    return complete(await set("final", "new.csv"));
  });
el("clear").onclick = () => {
  historyList = [];
  log();
};
el("reset").onclick = () =>
  run(async () => {
    baseline(null);
    historyList = [];
    log();
    return "Session cleared.";
  });
el("save").onclick = () =>
  download("traceleaf-snapshot", {
    format: "traceleaf-1",
    files: [...trusted],
  });
el("report").onclick = () =>
  download("traceleaf-report", { algorithm: "SHA-256", files: rows });
el("pdf").onclick = () => {
  const paper = el("paper");
  paper.replaceChildren(
    element("h2", "Traceleaf 2.0 | SHA-256 comparison"),
    element("div", (sample ? "Sample · " : "") + stamp),
    element("div", summary()),
  );
  for (const r of rows) {
    const line = element("article", r.state + " | " + r.path);
    entries(line, r);
    paper.append(line);
  }
  window.print();
};
window.onafterprint = () => el("paper").replaceChildren();
el("theme").onclick = () => {
  const light = document.documentElement.classList.toggle("light");
  el("theme").textContent = light ? "Dark mode" : "Light mode";
  chart();
};
el("search").oninput = results;
el("filter").onchange = results;
controls();
chart();
results();
