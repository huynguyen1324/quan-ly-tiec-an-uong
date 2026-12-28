import { api } from "./api.js";
import { mapItemSize } from "./map-geometry.js";
import { profileUpdatePayload } from "./profile-payload.js";
import { createWizard } from "./wizard.js";
import { createMapView } from "./map-view.js";
import { createMapEditor } from "./map-editor.js";
import { createProfileActions } from "./profile-actions.js";

const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
const state = {
  profiles: [], profile: null, editMap: false, selectionMode: null,
  selectedMapItem: null, bulkServeMode: false, bulkServeDishId: "", bulkServeQueue: Promise.resolve()
};

const notify = (message) => {
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => { toast.style.display = "none"; }, 2600);
};

function escapeHtml(value) {
  const span = document.createElement("span");
  span.textContent = value == null ? "" : String(value);
  return span.innerHTML;
}

function loadProfiles() {
  return api("/api/profiles").then((profiles) => {
    state.profiles = profiles;
    renderProfiles();
  });
}

function tableComplete(table) {
  return state.profile.dishes.length > 0 && table.served.length === state.profile.dishes.length;
}

let mapView;
let mapEditor;
let actions;

const shared = {
  api,
  notify,
  escapeHtml,
  document,
  getProfile: () => state.profile,
  setProfile: (profile) => { state.profile = profile; },
  getEditMap: () => state.editMap,
  getSelectionMode: () => state.selectionMode,
  setSelectionMode: (mode) => { state.selectionMode = mode; },
  getSelectedMapItem: () => state.selectedMapItem,
  setSelectedMapItem: (item) => { state.selectedMapItem = item; },
  getBulkServeMode: () => state.bulkServeMode,
  getBulkServeDishId: () => state.bulkServeDishId,
  getBulkServeQueue: () => state.bulkServeQueue,
  setBulkServeQueue: (queue) => { state.bulkServeQueue = queue; },
  loadProfiles,
  renderProfile: () => renderProfile(),
  renderMap: () => mapView?.renderMap(),
  tableComplete,
  mapItemSize,
  profileUpdatePayload,
  mergeDishNames: (...lists) => [...new Set(lists.flat().map((name) => String(name).trim()).filter(Boolean))]
};

mapEditor = createMapEditor({
  ...shared,
  updateSelectedMapItemActions: () => mapView?.updateSelectedMapItemActions(),
  getMapItem: (...args) => mapView?.getMapItem(...args),
  getMapItemCollection: (...args) => mapView?.getMapItemCollection(...args)
});
mapView = createMapView({
  ...shared,
  ...mapEditor,
  serveDishAtTable: (...args) => actions.serveDishAtTable(...args),
  openTableModal: (...args) => actions.openTableModal(...args)
});
actions = createProfileActions({
  ...shared,
  renderMap: () => mapView.renderMap(),
  setupDishImageScan,
  confirm,
  prompt,
  crypto
});
const wizard = createWizard({ app, ...shared, renderProfile: () => renderProfile() });

function renderProfiles() {
  app.innerHTML = `
    <section class="shell">
      <div class="topbar">
        <div><h1>Quản lý mâm tiệc</h1><p>Chọn nơi tổ chức để xem map.</p></div>
        <button class="primary" id="createProfile">Tạo profile</button>
      </div>
      <div class="profile-grid">
        ${state.profiles.map((item) => `
          <button class="card profile-card" data-profile="${item.id}">
            <strong>${escapeHtml(item.name)}</strong><span>Mở map</span>
          </button>`).join("") || `<div class="card">Chưa có profile nào.</div>`}
      </div>
    </section>`;
  document.querySelector("#createProfile").onclick = wizard.openWizard;
  document.querySelectorAll("[data-profile]").forEach((button) => {
    button.onclick = () => openProfile(button.dataset.profile);
  });
}

async function openProfile(id) {
  state.profile = await api(`/api/profiles/${id}`);
  state.editMap = false;
  state.selectionMode = null;
  state.selectedMapItem = null;
  state.bulkServeMode = false;
  state.bulkServeDishId = "";
  renderProfile();
}

function warningBoxMarkup() {
  const warnings = state.profile.warnings;
  return `<div class="warning-box ${warnings.length ? "" : "empty"}">
    ${warnings.length ? warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning.message)}</div>`).join("") : "Không có cảnh báo"}
  </div>`;
}

function renderProfile() {
  const profile = state.profile;
  const editMap = state.editMap;
  const selectionMode = state.selectionMode;
  const bulkServeMode = state.bulkServeMode;
  const bulkServeDishId = state.bulkServeDishId;
  app.innerHTML = `
    <section class="shell">
      <div class="topbar profile-topbar">
        <div class="profile-heading"><button class="secondary" id="backProfiles">Danh sách</button><h1>${escapeHtml(profile.name)}</h1></div>
        <div class="actions"><button class="secondary" id="editProfile">Sửa profile</button><button class="danger" id="deleteProfile">Xóa profile</button></div>
      </div>
      ${warningBoxMarkup()}
      <div class="map-toolbar">
        <button class="secondary" id="toggleMapEdit">${editMap ? "Kết thúc sửa map" : "Sửa map"}</button>
        <button class="secondary" id="editDishes">Sửa món</button>
        ${!editMap ? `<button class="secondary bulk-serve-toggle ${bulkServeMode ? "active" : ""}" id="toggleBulkServe" aria-pressed="${bulkServeMode}">${bulkServeMode ? "Xong" : "Phục vụ nhiều bàn"}</button>
          ${bulkServeMode ? `<label class="bulk-serve-picker">Chọn món<select id="bulkServeDish" aria-label="Chọn món để phục vụ nhiều bàn">
            <option value="" ${bulkServeDishId ? "" : "selected"} disabled>Chọn món...</option>
            ${profile.dishes.map((dish) => `<option value="${dish.id}" ${bulkServeDishId === dish.id ? "selected" : ""}>${escapeHtml(dish.name)}</option>`).join("")}
          </select></label><span class="bulk-serve-help">Chọn món rồi bấm lần lượt vào các bàn nhận món đó.</span>` : ""}` : ""}
        ${editMap ? `<div class="map-tools" role="group" aria-label="Công cụ chỉnh sửa map">
          <button class="secondary tool-button ${selectionMode === null ? "active" : ""}" data-mode="select" aria-pressed="${selectionMode === null}">Chọn / kéo</button>
          <button class="secondary tool-button ${selectionMode === "table" ? "active" : ""}" data-mode="table" aria-pressed="${selectionMode === "table"}">Tạo bàn</button>
          <button class="secondary tool-button ${selectionMode === "zone" ? "active" : ""}" data-mode="zone" aria-pressed="${selectionMode === "zone"}">Tạo vùng</button>
          <button class="secondary tool-button ${selectionMode === "door" ? "active" : ""}" data-mode="door" aria-pressed="${selectionMode === "door"}">Tạo cửa</button>
        </div><div class="actions map-object-actions" id="selectedMapItemActions" hidden>
          <button class="secondary" id="rotateSelectedTable" hidden></button><button class="secondary" id="renameSelectedMapItem" hidden>Đổi tên</button><button class="danger" id="deleteSelectedMapItem" disabled></button>
        </div>` : ""}
      </div>
      ${editMap ? `<div class="grid-edge-controls">
        <div class="grid-edge-group"><strong>Thêm lưới</strong>
          <button class="secondary" id="expandGridColsLeft">← Thêm 4 cột bên trái</button><button class="secondary" id="expandGridCols">Thêm 4 cột bên phải →</button>
          <button class="secondary" id="expandGridRowsTop">↑ Thêm 4 hàng phía trên</button><button class="secondary" id="expandGridRows">Thêm 4 hàng phía dưới ↓</button>
        </div>
        <div class="grid-edge-group"><strong>Xóa lưới trống</strong>
          <button class="secondary" id="shrinkGridColsLeft">← Xóa 4 cột bên trái</button><button class="secondary" id="shrinkGridCols">Xóa 4 cột bên phải →</button>
          <button class="secondary" id="shrinkGridRowsTop">↑ Xóa 4 hàng phía trên</button><button class="secondary" id="shrinkGridRows">Xóa 4 hàng phía dưới ↓</button>
        </div>
      </div><p class="grid-size">${profile.gridCols} cột × ${profile.gridRows} hàng</p>
      <p class="map-help">${mapHelp(selectionMode)}</p>` : ""}
      ${editMap ? `<p class="map-gesture-hint">Vuốt nền để cuộn · kéo nút ⠿ trên đối tượng để di chuyển</p>` : `<p class="map-gesture-hint">Vuốt trong map để xem các bàn ở ngoài khung</p>`}
      <div class="map-scroll"><div class="map" id="map"></div></div>
    </section>`;

  document.querySelector("#backProfiles").onclick = () => {
    state.bulkServeMode = false;
    state.bulkServeDishId = "";
    loadProfiles();
  };
  document.querySelector("#deleteProfile").onclick = actions.deleteProfile;
  document.querySelector("#editProfile").onclick = actions.editProfile;
  document.querySelector("#editDishes").onclick = () => {
    state.bulkServeMode = false;
    state.bulkServeDishId = "";
    actions.editDishes();
  };
  document.querySelector("#toggleBulkServe")?.addEventListener("click", () => {
    state.bulkServeMode = !state.bulkServeMode;
    state.bulkServeDishId = "";
    renderProfile();
    document.querySelector("#bulkServeDish")?.focus();
  });
  document.querySelector("#bulkServeDish")?.addEventListener("change", (event) => { state.bulkServeDishId = event.target.value; });
  document.querySelector("#toggleMapEdit").onclick = async () => {
    state.bulkServeMode = false;
    state.bulkServeDishId = "";
    if (state.editMap) await actions.saveMap();
    state.editMap = !state.editMap;
    state.selectedMapItem = null;
    renderProfile();
  };
  if (editMap) mapEditor.setupMapEdit();
  mapView.renderMap();
}

function mapHelp(mode) {
  if (mode === "zone") return "Nhấn ô trống để tạo vùng 1 ô; kéo để chọn kích thước. Chuyển về “Chọn / kéo” để di chuyển.";
  if (mode === "door") return "Nhấn ô trống để đặt cửa 1 ô; kéo để chọn hướng và độ dài. Chuyển về “Chọn / kéo” để di chuyển.";
  if (mode === "table") return "Nhấn vào ô trống để đặt bàn dọc, kích thước 1×2 ô.";
  return "Kéo để di chuyển. Chọn đối tượng rồi dùng Xóa; vùng và cửa có thể đổi tên.";
}

function setupDishImageScan(fileInput, scanButton, onDishes, pendingButton = null) {
  scanButton.addEventListener("click", async () => {
    const file = fileInput.files[0];
    if (!file) return notify("Chọn hoặc chụp một ảnh");
    scanButton.disabled = true;
    if (pendingButton) pendingButton.disabled = true;
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(reader.error || new Error("Không đọc được ảnh"));
        reader.readAsDataURL(file);
      });
      const separator = dataUrl.indexOf(",");
      if (separator < 0) throw new Error("Không đọc được ảnh");
      const result = await api("/api/ai-dishes", { method: "POST", body: JSON.stringify({ image: dataUrl.slice(separator + 1), mime: file.type }) });
      if (!Array.isArray(result.dishes)) throw new Error("AI không trả về danh sách món hợp lệ");
      onDishes(result.dishes);
      notify("AI đã gợi ý danh sách món");
    } catch (error) {
      notify(error.message);
    } finally {
      scanButton.disabled = false;
      if (pendingButton) pendingButton.disabled = false;
    }
  });
}

loadProfiles();
