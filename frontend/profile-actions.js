export function createProfileActions({
  api,
  getProfile,
  setProfile,
  notify,
  loadProfiles,
  renderProfile,
  renderMap,
  tableComplete,
  escapeHtml,
  setupDishImageScan,
  mergeDishNames,
  profileUpdatePayload,
  getBulkServeDishId,
  getBulkServeQueue,
  setBulkServeQueue,
  document,
  confirm,
  prompt,
  crypto
}) {
  function dishesByNames(names) {
    const profile = getProfile();
    return names.map((dishName) => {
      const existing = profile.dishes.find((dish) => dish.name === dishName);
      return existing || { id:crypto.randomUUID(), name:dishName };
    });
  }

  function saveMap() {
    const profile = getProfile();
    return (async () => {
      try {
        setProfile(await api(`/api/profiles/${profile.id}`, {
          method:"PUT",
          body:JSON.stringify(profileUpdatePayload(profile))
        }));
        notify("Đã lưu map");
      } catch (error) {
        notify(error.message);
      }
    })();
  }

  async function deleteProfile() {
    const profile = getProfile();
    if (!confirm(`Xóa profile "${profile.name}"?`)) return;
    await api(`/api/profiles/${profile.id}`, { method:"DELETE" });
    await loadProfiles();
  }

  async function saveProfileChanges(name, dishes, message) {
    const profile = getProfile();
    try {
      setProfile(await api(`/api/profiles/${profile.id}`, {
        method:"PUT",
        body:JSON.stringify(profileUpdatePayload(profile, { name, dishes }))
      }));
      renderProfile();
      notify(message);
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  }

  async function editDishes() {
    const profile = getProfile();
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `
      <form class="modal dish-editor" role="dialog" aria-modal="true" aria-labelledby="dishEditorTitle">
        <h2 id="dishEditorTitle">Sửa món</h2>
        <label class="field">Tên món, mỗi dòng một món
          <textarea id="dishNames" placeholder="Gỏi ngó sen&#10;Súp hải sản">${escapeHtml(profile.dishes.map((dish) => dish.name).join("\n"))}</textarea>
        </label>
        <div class="field">Hoặc import ảnh thực đơn
          <input id="dishImage" type="file" accept="image/*" capture="environment">
        </div>
        <button class="secondary" id="scanDish" type="button">AI đọc món</button>
        <div class="actions dish-editor-actions">
          <button class="secondary" id="cancelDishEdit" type="button">Hủy</button>
          <button class="primary" id="saveDishEdit" type="submit">Lưu món</button>
        </div>
      </form>`;
    const dishNamesField = modal.querySelector("#dishNames");
    modal.querySelector("#cancelDishEdit").addEventListener("click", () => modal.remove());
    modal.addEventListener("click", (event) => {
      if (event.target === modal) modal.remove();
    });
    const saveButton = modal.querySelector("#saveDishEdit");
    setupDishImageScan(
      modal.querySelector("#dishImage"),
      modal.querySelector("#scanDish"),
      (suggestions) => {
        dishNamesField.value = mergeDishNames(dishNamesField.value.split("\n"), suggestions).join("\n");
      },
      saveButton
    );
    modal.querySelector("form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const cleanedNames = mergeDishNames(dishNamesField.value.split("\n"));
      if (!cleanedNames.length) {
        notify("Cần ít nhất một món");
        return;
      }
      saveButton.disabled = true;
      const saved = await saveProfileChanges(getProfile().name, dishesByNames(cleanedNames), "Đã cập nhật danh sách món");
      if (saved) modal.remove();
      else saveButton.disabled = false;
    });
    document.body.append(modal);
    dishNamesField.focus();
  }

  async function editProfile() {
    const profile = getProfile();
    const name = prompt("Tên nơi tổ chức:", profile.name);
    if (name === null) return;
    if (!name.trim()) return notify("Tên nơi tổ chức không được để trống");
    await saveProfileChanges(name.trim(), profile.dishes, "Đã cập nhật profile");
  }

  function openTableModal(table) {
    const profile = getProfile();
    const complete = tableComplete(table);
    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `
      <div class="modal">
        <h2>Bàn ${table.number}</h2>
        ${complete ? `
          <button class="status-btn green" style="width:100%">Đã phục vụ xong</button>
          <button class="status-btn gray" id="resetTable" style="margin-top:10px;width:100%">Reset về Ngừng phục vụ</button>
        ` : `
          <div class="status-row">
            <button class="status-btn gray" data-status="gray">Ngừng phục vụ</button>
            <button class="status-btn yellow" data-status="yellow">Sắp phục vụ</button>
            <button class="status-btn red" data-status="red">Đang phục vụ</button>
          </div>
        `}
        ${complete ? "" : `
          <h3>Món</h3>
          ${profile.dishes.map((dish) => `
            <label class="dish-row">
              <input type="checkbox" data-dish="${dish.id}" ${table.served.includes(dish.id) ? "checked" : ""}>
              ${escapeHtml(dish.name)}
            </label>
          `).join("")}
        `}
        <div class="actions" style="margin-top:14px"><button class="secondary" id="closeModal">Đóng</button></div>
      </div>`;
    modal.onclick = (event) => { if (event.target === modal) modal.remove(); };
    document.body.appendChild(modal);
    modal.querySelector("#closeModal").onclick = () => modal.remove();
    modal.querySelectorAll("[data-status]").forEach((button) => {
      button.onclick = async () => {
        setProfile(await api(`/api/tables/${table.id}`, { method:"PUT", body:JSON.stringify({ status:button.dataset.status }) }));
        modal.remove();
        renderProfile();
      };
    });
    modal.querySelector("#resetTable")?.addEventListener("click", async () => {
      setProfile(await api(`/api/tables/${table.id}`, { method:"PUT", body:JSON.stringify({ action:"reset" }) }));
      modal.remove();
      renderProfile();
    });
    modal.querySelectorAll("[data-dish]").forEach((checkbox) => {
      checkbox.onchange = async () => {
        setProfile(await api(`/api/table-dishes/${table.id}/${checkbox.dataset.dish}`, {
          method:"PUT", body:JSON.stringify({ served:checkbox.checked })
        }));
        const current = getProfile().tables.find((item) => item.id === table.id);
        if (tableComplete(current)) {
          modal.remove();
          renderProfile();
        } else {
          renderProfile();
        }
      };
    });
  }

  function serveDishAtTable(table) {
    const profile = getProfile();
    const dish = profile.dishes.find((item) => item.id === getBulkServeDishId());
    if (!dish) return notify("Chọn món trước");
    const profileId = profile.id;
    const tableId = table.id;
    const dishId = dish.id;
    setBulkServeQueue(getBulkServeQueue().then(async () => {
      if (getProfile().id !== profileId) return;
      const currentTable = getProfile().tables.find((item) => item.id === tableId);
      if (!currentTable) return;
      if (currentTable.served.includes(dishId)) {
        notify(`Món "${dish.name}" đã được ghi nhận ở bàn ${currentTable.number}`);
        return;
      }
      const updatedProfile = await api(`/api/table-dishes/${tableId}/${dishId}`, {
        method:"PUT", body:JSON.stringify({ served:true })
      });
      if (getProfile().id !== profileId || !document.querySelector(".warning-box")) return;
      setProfile(updatedProfile);
      document.querySelector(".warning-box").outerHTML = `<div class="warning-box ${getProfile().warnings.length ? "" : "empty"}">
        ${getProfile().warnings.length ? getProfile().warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning.message)}</div>`).join("") : "Không có cảnh báo"}
      </div>`;
      // renderMap is provided to keep bulk serving's targeted redraw behavior.
      renderMap();
      notify(`Đã ghi nhận "${dish.name}" ở bàn ${currentTable.number}`);
    }).catch((error) => notify(error.message)));
  }

  return { serveDishAtTable, openTableModal, saveMap, deleteProfile, saveProfileChanges, dishesByNames, editDishes, editProfile };
}
