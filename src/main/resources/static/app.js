import { icon } from "./icons.js";
import { stages, options, table, board, renderPipeline, renderActivity, stairArt } from "./workspace.js";

const $ = selector => document.querySelector(selector);
const api = "/api/applications";
const titles = { overview: "Application overview", applications: "Applications", board: "Pipeline board" };
let jobs = [];
let ready = false;
let editing = null;
let busy = false;
let lastLoad = 0;
let dragged = null;
let toastTimer;
let openButton;

class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

async function request(path, method = "GET", data) {
  let response;
  try {
    response = await fetch(path, {
      method, cache: "no-store",
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined
    });
  } catch {
    throw new Error("Could not reach CareerTrack. Check that the server is running and try again.");
  }
  if (!response.ok) {
    const issue = await response.json().catch(() => ({}));
    throw new ApiError(response.status, issue.message || `Request failed (${response.status}). Please try again.`, issue.fields);
  }
  return response.status === 204 ? null : response.json();
}

function notify(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  toastTimer = setTimeout(() => { $("#toast").textContent = ""; }, 4200);
}

function route() {
  const [name = "", query = ""] = location.hash.slice(1).split("?");
  return { view: Object.hasOwn(titles, name) ? name : "overview", params: new URLSearchParams(query) };
}

function showDirectory(params) {
  const search = (params.get("q") || "").trim().toLowerCase();
  const stage = Object.hasOwn(stages, params.get("stage")) ? params.get("stage") : "";
  const sort = ["oldest", "company", "date"].includes(params.get("sort")) ? params.get("sort") : "recent";
  $("#search").value = params.get("q") || "";
  $("#stage-filter").value = stage;
  $("#sort").value = sort;
  const result = jobs.filter(job => (!stage || job.status === stage)
    && (!search || job.jobTitle.toLowerCase().includes(search) || job.company.toLowerCase().includes(search)));
  if (sort === "oldest") result.reverse();
  if (sort === "company") result.sort((a, b) => a.company.localeCompare(b.company));
  if (sort === "date") result.sort((a, b) => (b.appliedDate || "").localeCompare(a.appliedDate || ""));
  $("#result-count").textContent = `${result.length} of ${jobs.length} ${jobs.length === 1 ? "application" : "applications"}`;
  $("#all-table").innerHTML = table(result, Boolean(search || stage));
}

function updateFilters() {
  const params = new URLSearchParams();
  if ($("#search").value) params.set("q", $("#search").value);
  if ($("#stage-filter").value) params.set("stage", $("#stage-filter").value);
  if ($("#sort").value !== "recent") params.set("sort", $("#sort").value);
  history.replaceState(null, "", "#applications" + (params.size ? "?" + params : ""));
  showDirectory(params);
}

function render() {
  const { view, params } = route();
  $("#page-title").textContent = titles[view];
  document.title = `${titles[view]} · CareerTrack`;
  for (const el of document.querySelectorAll("[data-route]")) {
    if (el.dataset.route === view) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  }
  for (const key of Object.keys(titles)) $("#" + key).hidden = !ready || key !== view;
  if (!ready) return;
  if (view === "overview") {
    renderPipeline(jobs);
    renderActivity(jobs, $("#period").value);
    $("#recent-table").innerHTML = table(jobs.slice(0, 5));
  } else if (view === "applications") showDirectory(params);
  else $("#lanes").innerHTML = board(jobs);
}

async function load() {
  const token = ++lastLoad;
  $("#load-error").hidden = true;
  $("#loading").hidden = ready;
  try {
    const [rows, workspace] = await Promise.all([request(api), request("/api/workspace")]);
    if (token !== lastLoad) return;
    jobs = rows;
    ready = true;
    $("#workspace-name").textContent = { demo: "Demo workspace", mysql: "MySQL workspace", local: "Personal workspace" }[workspace.mode] || "Workspace";
    $("#demo-notice").hidden = workspace.mode !== "demo";
  } catch (error) {
    if (token !== lastLoad) return;
    $("#load-message").textContent = error.message;
    $("#load-error").hidden = false;
  } finally {
    if (token === lastLoad) {
      $("#loading").hidden = true;
      $('.intro [data-action="new"]').disabled = !ready;
      render();
    }
  }
}

function cacheRow(row) {
  lastLoad++;
  jobs = [row, ...jobs.filter(job => job.id !== row.id)].sort((a, b) => b.id - a.id);
  render();
}

function listingLink() {
  const link = $("#visit-listing");
  link.hidden = true;
  link.removeAttribute("href");
  try {
    const url = new URL($("#jobUrl").value);
    if (["http:", "https:"].includes(url.protocol)) {
      link.href = url.href;
      link.hidden = false;
    }
  } catch { /* An empty or unfinished URL has no external link. */ }
}

function openEditor(button, job = null, initialStage = "SAVED") {
  openButton = button;
  editing = job;
  const form = $("#job-form");
  form.reset();
  form.querySelectorAll("[aria-invalid]").forEach(field => field.removeAttribute("aria-invalid"));
  for (const input of form.querySelectorAll("input,select,textarea")) {
    input.setCustomValidity("");
    input.value = job?.[input.name] ?? (input.name === "status" ? initialStage : "");
  }
  $("#editor-title").textContent = job ? "Edit application" : "Add application";
  $('[data-action="confirm-delete"]').hidden = !job;
  $("#form-error").hidden = true;
  listingLink();
  $("#editor").showModal();
  $("#jobTitle").focus();
}

function showError(error) {
  const lines = [error.message];
  for (const [name, reason] of Object.entries(error.fields || {})) {
    const field = $("#job-form").elements.namedItem(name);
    if (!field) continue;
    field.setAttribute("aria-invalid", "true");
    lines.push(`${field.labels[0].textContent.replace("*", "").trim()} ${reason}.`);
  }
  $("#form-error").textContent = lines.join(" ");
  $("#form-error").hidden = false;
  $("#form-error").scrollIntoView({ block: "nearest" });
}

function setBusy(value) {
  busy = value;
  for (const button of document.querySelectorAll("dialog button")) button.disabled = value;
  for (const field of $("#job-form").querySelectorAll("input,textarea,select")) field.disabled = value;
}

async function save(event) {
  event.preventDefault();
  if (busy) return;
  const form = event.currentTarget;
  for (const field of [form.jobTitle, form.company]) {
    if (!field.value.trim()) {
      field.setCustomValidity("Enter a value.");
      field.reportValidity();
      return;
    }
  }
  const data = Object.fromEntries(new FormData(form));
  if (!data.appliedDate) data.appliedDate = null;
  if (editing) data.version = editing.version;
  const isEdit = Boolean(editing);
  $("#form-error").hidden = true;
  setBusy(true);
  try {
    const row = await request(isEdit ? `${api}/${editing.id}` : api, isEdit ? "PUT" : "POST", data);
    cacheRow(row);
    $("#editor").close();
    notify(isEdit ? "Application updated." : "Application added.");
  } catch (error) {
    showError(error);
    if ([404, 409].includes(error.status)) await load();
  } finally { setBusy(false); }
}

async function removeJob() {
  if (!editing || busy) return;
  setBusy(true);
  try {
    await request(`${api}/${editing.id}?version=${editing.version}`, "DELETE");
    lastLoad++;
    jobs = jobs.filter(job => job.id !== editing.id);
    render();
    $("#confirm").close();
    $("#editor").close();
    notify("Application deleted.");
  } catch (error) {
    $("#confirm").close();
    showError(error);
    if ([404, 409].includes(error.status)) await load();
  } finally { setBusy(false); }
}

const moving = new Set();
async function move(id, stage) {
  const job = jobs.find(j => j.id === id);
  if (!job || stage === job.status || !Object.hasOwn(stages, stage) || moving.has(id)) return;
  moving.add(id);
  const select = document.querySelector(`[data-move="${id}"]`);
  const restoreFocus = document.activeElement === select;
  if (select) select.disabled = true;
  try {
    const row = await request(`${api}/${id}/status`, "PATCH", { status: stage, version: job.version });
    cacheRow(row);
    notify(`${row.company} moved to ${stages[stage]}.`);
  } catch (error) {
    notify(error.message);
    await load();
  } finally {
    moving.delete(id);
    if (restoreFocus) document.querySelector(`[data-move="${id}"]`)?.focus();
  }
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const { action, id, stage } = button.dataset;
  switch (action) {
    case "new": openEditor(button, null, stage || "SAVED"); break;
    case "edit": openEditor(button, jobs.find(job => job.id === Number(id))); break;
    case "close": $("#editor").close(); break;
    case "filter": location.hash = "applications?stage=" + stage; break;
    case "clear": location.hash = "applications"; break;
    case "retry": load(); break;
    case "confirm-delete":
      $("#confirm-description").textContent = `Remove ${editing.jobTitle} at ${editing.company} from your workspace?`;
      $("#confirm").showModal();
      break;
    case "cancel-delete": $("#confirm").close(); break;
    case "delete": removeJob(); break;
  }
});

$("#editor").addEventListener("close", () => {
  const rowButtons = editing ? document.querySelectorAll(`[data-action="edit"][data-id="${editing.id}"]`) : [];
  const visibleButton = Array.from(rowButtons).find(button => button.offsetWidth);
  const target = openButton?.isConnected ? openButton : visibleButton;
  (target || $('.intro [data-action="new"]')).focus();
  editing = null;
});
document.querySelectorAll("dialog").forEach(dialog => dialog.addEventListener("cancel", e => {
  if (busy) e.preventDefault();
}));
$(".skip").addEventListener("click", event => {
  event.preventDefault();
  $("#main").focus();
});
$("#job-form").addEventListener("submit", save);
$("#job-form").addEventListener("input", e => {
  e.target.setCustomValidity("");
  e.target.removeAttribute("aria-invalid");
  if (e.target.id === "jobUrl") listingLink();
});
$("#search").addEventListener("input", updateFilters);
$("#stage-filter").addEventListener("change", updateFilters);
$("#sort").addEventListener("change", updateFilters);
$("#period").addEventListener("change", () => renderActivity(jobs, $("#period").value));
$("#lanes").addEventListener("change", event => {
  if (event.target.matches("[data-move]")) move(Number(event.target.dataset.move), event.target.value);
});
const lanes = $("#lanes");
lanes.addEventListener("dragstart", e => {
  const card = e.target.closest("[data-card]");
  if (!card) return;
  dragged = Number(card.dataset.card);
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", String(dragged));
  card.classList.add("dragging");
});
function clearDrag() {
  lanes.querySelectorAll(".over,.dragging").forEach(el => el.classList.remove("over", "dragging"));
  dragged = null;
}
lanes.addEventListener("dragover", e => {
  const lane = e.target.closest("[data-lane]");
  if (!lane || !dragged) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  lanes.querySelectorAll(".over").forEach(el => { if (el !== lane) el.classList.remove("over"); });
  lane.classList.add("over");
});
lanes.addEventListener("drop", e => {
  const lane = e.target.closest("[data-lane]");
  if (lane && dragged) {
    e.preventDefault();
    move(dragged, lane.dataset.lane);
  }
  clearDrag();
});
lanes.addEventListener("dragend", clearDrag);

document.querySelectorAll("[data-icon]").forEach(el => el.outerHTML = icon(el.dataset.icon));
$("#status").innerHTML = options("SAVED");
$("#stage-filter").innerHTML = '<option value="">All stages</option>' + options("");
$("#stair-art").innerHTML = stairArt();
$("#today").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
$('.intro [data-action="new"]').disabled = true;
window.addEventListener("hashchange", () => { render(); if (location.hash !== "#main") window.scrollTo(0, 0); });
render();
load();
