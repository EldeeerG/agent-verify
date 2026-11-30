const tasks = [
  { id: 1, judul: "Kirim laporan bulanan", status: "selesai", tenggat: "2026-11-20", catatan: "Lampirkan rekap pengeluaran." },
  { id: 2, judul: "Perbarui jadwal piket", status: "jalan", tenggat: "2026-11-30", catatan: "Tunggu konfirmasi dua orang." },
  { id: 3, judul: "Pesan ruang rapat", status: "belum", tenggat: "2026-12-02", catatan: "Ruang lantai tiga, 10 orang." },
  { id: 4, judul: "Bayar tagihan internet", status: "selesai", tenggat: "2026-11-25", catatan: "Simpan bukti transfer." },
  { id: 5, judul: "Susun materi presentasi", status: "jalan", tenggat: "2026-12-05", catatan: "Bagian anggaran belum ada." },
  { id: 6, judul: "Rapikan arsip kontrak", status: "belum", tenggat: "2026-12-10", catatan: "Mulai dari kontrak 2024." },
];

const statusLabel = { belum: "Belum", jalan: "Sedang dikerjakan", selesai: "Selesai" };

const filters = {
  semua: () => true,
  belum: (t) => t.status === "belum",
  selesai: (t) => t.status !== "belum",
};

const state = { filter: "semua", selectedId: null };

const listEl = document.getElementById("task-list");
const detailEl = document.getElementById("detail");
const settingsEl = document.getElementById("settings");
const settingsForm = document.getElementById("settings-form");

function visibleTasks() {
  return tasks.filter(filters[state.filter]);
}

function renderList() {
  listEl.replaceChildren(
    ...visibleTasks().map((t) => {
      const li = document.createElement("li");
      li.dataset.id = t.id;
      li.dataset.status = t.status;
      li.tabIndex = 0;
      li.setAttribute("aria-selected", String(t.id === state.selectedId));
      li.innerHTML = `<span class="task-title"></span><span class="task-status"></span>`;
      li.querySelector(".task-title").textContent = t.judul;
      li.querySelector(".task-status").textContent = statusLabel[t.status];
      return li;
    }),
  );
}

function renderDetail(task) {
  if (detailEl.dataset.id) return;
  detailEl.dataset.id = task.id;
  detailEl.innerHTML = `
    <h2 class="detail-title"></h2>
    <dl>
      <dt>Status</dt><dd class="detail-status"></dd>
      <dt>Tenggat</dt><dd class="detail-due"></dd>
      <dt>Catatan</dt><dd class="detail-notes"></dd>
    </dl>`;
  detailEl.querySelector(".detail-title").textContent = task.judul;
  detailEl.querySelector(".detail-status").textContent = statusLabel[task.status];
  detailEl.querySelector(".detail-due").textContent = task.tenggat;
  detailEl.querySelector(".detail-notes").textContent = task.catatan;
}

function select(id) {
  state.selectedId = id;
  renderList();
  renderDetail(tasks.find((t) => t.id === id));
}

function setFilter(name) {
  state.filter = name;
  document.querySelectorAll("[data-filter]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.filter === name));
  });
  renderList();
}

function moveSelection(step) {
  const ids = visibleTasks().map((t) => t.id);
  if (ids.length === 0) return;
  const at = ids.indexOf(state.selectedId);
  const next = at === -1 ? 0 : Math.min(Math.max(at + step, 0), ids.length - 1);
  select(ids[next]);
}

function savedTheme() {
  return localStorage.getItem("tema") || "terang";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

function openSettings() {
  settingsForm.elements.tema.value = savedTheme();
  settingsEl.showModal();
}

listEl.addEventListener("click", (e) => {
  const li = e.target.closest("li[data-id]");
  if (li) select(Number(li.dataset.id));
});

listEl.addEventListener("keydown", (e) => {
  const li = e.target.closest("li[data-id]");
  if (li && e.key === "Enter") select(Number(li.dataset.id));
});

document.querySelector(".sidebar").addEventListener("click", (e) => {
  const button = e.target.closest("[data-filter]");
  if (button) setFilter(button.dataset.filter);
});

document.querySelector('[data-action="open-settings"]').addEventListener("click", openSettings);
document.querySelector('[data-action="close-settings"]').addEventListener("click", () => settingsEl.close());

settingsForm.addEventListener("submit", () => {
  localStorage.setItem("tema", settingsForm.elements.tema.value);
});

document.addEventListener("keydown", (e) => {
  if (settingsEl.open || e.target.matches("input, textarea")) return;
  if (e.key === ",") openSettings();
  if (e.key === "j") moveSelection(1);
  if (e.key === "k") moveSelection(-1);
});

applyTheme(savedTheme());
renderList();
