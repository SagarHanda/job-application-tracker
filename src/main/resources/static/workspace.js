import { icon } from "./icons.js";

export const stages = {
  SAVED: "Saved", APPLIED: "Applied", ASSESSMENT: "Assessment",
  INTERVIEW: "Interview", OFFER: "Offer", REJECTED: "Rejected"
};

const colours = [
  ["#e9e4f8", "#604da0"], ["#e3eee9", "#34634d"], ["#f8e5dd", "#92523a"],
  ["#dfebf8", "#3d6390"], ["#f5e9cb", "#785b20"], ["#f2e1ea", "#86506c"]
];
const number = new Intl.NumberFormat();
const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });

export function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

export function options(selected) {
  return Object.entries(stages).map(([key, label]) =>
    `<option value="${key}" ${key === selected ? "selected" : ""}>${label}</option>`).join("");
}

function stagePill(status) {
  return `<span class="stage-pill s-${status}"><span class="dot"></span>${stages[status]}</span>`;
}

function jobButton(job) {
  const words = job.company.trim().split(/\s+/);
  const initials = (Array.from(words[0])[0] || "") + (words.length > 1 ? Array.from(words.at(-1))[0] : "");
  const hash = Array.from(job.company.toLowerCase()).reduce((sum, c) => sum + c.codePointAt(0), 0);
  const [bg, ink] = colours[hash % colours.length];
  return `<button type="button" class="job-cell" data-action="edit" data-id="${job.id}" aria-label="Edit ${escapeHtml(job.jobTitle)} at ${escapeHtml(job.company)}">
    <span class="company-mark" aria-hidden="true" style="--logo-bg:${bg};--logo-ink:${ink}">${escapeHtml(initials.toUpperCase())}</span>
    <span class="job-copy"><span class="role">${escapeHtml(job.jobTitle)}</span><span class="company-name">${escapeHtml(job.company)}</span></span></button>`;
}

function empty(filtered) {
  return `<div class="empty">${icon(filtered ? "search" : "folder")}
    <h3>${filtered ? "No matching applications" : "Add your first application"}</h3>
    <p>${filtered ? "Try another role, company or stage." : "Start with a role you saved or applied for."}</p>
    <button class="secondary" data-action="${filtered ? "clear" : "new"}">${filtered ? "Clear filters" : "Add application"}</button></div>`;
}

export function table(jobs, filtered = false) {
  if (!jobs.length) return empty(filtered);
  return `<table aria-label="Job applications"><thead><tr>
    <th scope="col">Role / Company</th><th scope="col" class="location-col">Location</th>
    <th scope="col" class="stage-col">Stage</th><th scope="col" class="date-col">Date applied</th>
    <th scope="col" class="edit-col"><span class="sr-only">Actions</span></th></tr></thead><tbody>
    ${jobs.map(job => `<tr><td>${jobButton(job)}</td>
      <td class="location-cell location-col">${job.location ? icon("pin") + escapeHtml(job.location) : "—"}</td>
      <td class="stage-col">${stagePill(job.status)}</td>
      <td class="date-cell date-col">${job.appliedDate ? dateFormat.format(new Date(job.appliedDate + "T12:00:00")) : "—"}</td>
      <td class="edit-col"><button type="button" class="icon-btn" data-action="edit" data-id="${job.id}" aria-label="Edit details for ${escapeHtml(job.jobTitle)} at ${escapeHtml(job.company)}">${icon("edit")}</button></td></tr>`).join("")}</tbody></table>`;
}

export function renderPipeline(jobs) {
  document.querySelector("#total").textContent = number.format(jobs.length);
  const counts = Object.fromEntries(Object.keys(stages).map(stage => [stage, 0]));
  jobs.forEach(job => counts[job.status]++);
  document.querySelector("#distribution").innerHTML = Object.entries(counts)
    .filter(([, count]) => count)
    .map(([stage, count]) => `<span class="s-${stage}" style="flex:${count}"></span>`).join("");
  document.querySelector("#legend").innerHTML = Object.entries(stages).map(([stage, label]) =>
    `<button class="s-${stage}" data-action="filter" data-stage="${stage}" aria-label="Show ${label.toLowerCase()} applications, ${counts[stage]}"><span class="dot"></span>${label}<strong>${number.format(counts[stage])}</strong></button>`).join("");
}

export function activityBuckets(jobs, period, today = new Date()) {
  const endDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(endDay);
  const monthly = period === "month";
  if (monthly) start.setDate(1);
  else start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  function boundary(offset) {
    const d = new Date(start);
    if (monthly) d.setMonth(d.getMonth() + offset);
    else d.setDate(d.getDate() + offset * 7);
    return d;
  }
  const fmt = new Intl.DateTimeFormat(undefined, monthly ? { month: "short" } : { month: "short", day: "numeric" });
  const buckets = Array.from({ length: 6 }, (_, i) => {
    const from = boundary(i - 5);
    return { start: from, end: boundary(i - 4), label: fmt.format(from), count: 0 };
  });
  for (const job of jobs) {
    if (!job.appliedDate) continue;
    const day = new Date(job.appliedDate + "T00:00:00");
    if (day > endDay) continue;
    const bucket = buckets.find(b => day >= b.start && day < b.end);
    if (bucket) bucket.count++;
  }
  return buckets;
}

export function renderActivity(jobs, period) {
  const buckets = activityBuckets(jobs, period);
  const max = Math.max(1, ...buckets.map(b => b.count));
  document.querySelector("#activity-total").textContent = number.format(buckets.reduce((n, b) => n + b.count, 0));
  document.querySelector("#chart").innerHTML = buckets.map(b => {
    const label = `${period === "week" ? "Week of" : "Month of"} ${dateFormat.format(b.start)}: ${b.count} ${b.count === 1 ? "application" : "applications"}`;
    return `<li title="${label}" aria-label="${label}"><div class="bar-area"><div class="bar" style="height:${b.count / max * 76}%"><b>${b.count}</b></div></div><span class="chart-label">${b.label}</span></li>`;
  }).join("");
}

export function board(jobs) {
  return Object.entries(stages).map(([stage, label]) => {
    const entries = jobs.filter(job => job.status === stage);
    return `<section class="lane s-${stage}" data-lane="${stage}" aria-label="${label} stage">
      <div class="lane-head"><span class="dot"></span><h2>${label}</h2><small>${entries.length}</small>
      <button class="icon-btn" data-action="new" data-stage="${stage}" aria-label="Add application in ${label}">${icon("plus")}</button></div>
      ${entries.map(job => `<article class="board-card s-${stage}" draggable="true" data-card="${job.id}">
        ${jobButton(job)}<select data-move="${job.id}" aria-label="Move ${escapeHtml(job.jobTitle)} at ${escapeHtml(job.company)} to stage">${options(job.status)}</select></article>`).join("") || '<p class="no-cards">No applications</p>'}</section>`;
  }).join("");
}

export function stairArt() {
  const faces = [
    ["#edaba1", "#a76975", "#784d64"], ["#f5b09a", "#be7880", "#915d73"],
    ["#ffc7aa", "#de8f81", "#a66777"], ["#ffccaa", "#e58f75", "#ba736d"],
    ["#ffdab6", "#f3aa87", "#c77f78"]
  ];
  return '<div class="steps">' + faces.map(([top, front, side], i) =>
    `<span class="step" style="left:${i * 24}px;top:${86 - i * 17}px;--top:${top};--front:${front};--side:${side}"><b class="top"></b><b class="front"></b><b class="side"></b></span>`).join("") + "</div>";
}
