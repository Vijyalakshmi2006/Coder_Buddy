const $ = (id) => document.getElementById(id),
  editor = $("source"),
  frame = document.querySelector("iframe");
let files = [
  '<h1>My counter</h1>\n<button id="add">Add one</button>\n<p id="value">0</p>',
  "body {font:18px system-ui; padding:25px; text-align:center; color:#24354b}\nbutton {background:#493cc5; color:white; padding:12px 20px; border:0; border-radius:18px}\np {font-size:48px}",
  "let count=0;\ndocument.getElementById('add').onclick = () => {\n  document.getElementById('value').textContent=++count;\n  console.log('Count', count);\n};",
];
let index = 0,
  dirty = false;
const tabs = [...document.querySelectorAll("#tabs button")];
function count() {
  $("count").textContent =
    editor.value.split("\n").length +
    " lines · " +
    editor.value.length +
    " characters";
}
function choose(i) {
  index = i;
  editor.value = files[i];
  tabs.forEach((btn, k) => btn.setAttribute("aria-pressed", k === i));
  count();
}
tabs.forEach((b, i) => (b.onclick = () => choose(i)));
editor.oninput = () => {
  dirty = true;
  files[index] = editor.value;
  count();
  $("status").textContent = "Unsaved changes";
};
const bridge = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'"><script>
function say(...args){parent.postMessage(args.map(String).join(' ').slice(0,1500),'*')}
console.log=console.warn=console.error=say;
window.onerror=(message,url,line)=>say(message,'at line',line)
window.onunhandledrejection=e=>say(e.reason)
</script>`;
function build(preview) {
  return (
    '<!doctype html><meta charset="utf-8">' +
    (preview ? bridge : "") +
    "<style>" +
    files[1] +
    "</style><body>" +
    files[0] +
    "<script>\n" +
    files[2] +
    "\n</script></body>"
  );
}
function run() {
  $("log").textContent = "Running…";
  frame.srcdoc = build(true);
}
window.onmessage = (e) => {
  if (e.source === frame.contentWindow && typeof e.data === "string")
    $("log").textContent = ($("log").textContent + "\n" + e.data).slice(-6000);
};
$("run").onclick = run;
function refresh() {
  const list = $("projects");
  list.replaceChildren(new Option("Open project…", ""));
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("buddy:"))
      .sort()
      .forEach((k) => list.add(new Option(k.slice(6), k)));
  } catch {
    $("status").textContent =
      "Storage unavailable. Export to keep your project.";
  }
}
$("save").onclick = () => {
  const name = $("name").value.trim();
  if (!name) return ($("status").textContent = "Enter a project name.");
  try {
    localStorage.setItem("buddy:" + name, JSON.stringify(files));
    refresh();
    dirty = false;
    $("status").textContent = "Saved " + name + " locally.";
  } catch {
    $("status").textContent = "Could not save. Use Export HTML.";
  }
};
function openProject(name, parts) {
  if (dirty && !confirm("Discard unsaved edits?")) return;
  files = parts;
  dirty = false;
  $("name").value = name;
  choose(0);
  run();
  $("status").textContent = name || "New project";
}
$("projects").onchange = (e) => {
  const k = e.target.value;
  if (k) {
    openProject(k.slice(6), JSON.parse(localStorage.getItem(k)));
    e.target.value = "";
  }
};
$("fresh").onclick = () => openProject("", ["", "", ""]);
$("download").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([build(false)], { type: "text/html" }));
  a.download = ($("name").value || "Project") + ".html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
document.onkeydown = (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    run();
  }
};
choose(0);
run();
refresh();
