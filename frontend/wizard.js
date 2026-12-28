export function createWizard({ app, api, notify, escapeHtml, setProfile, renderProfile }) {
  function dishImageScanControls() {
    return `
      <div class="field">Hoặc import ảnh thực đơn
        <input id="dishImage" type="file" accept="image/*" capture="environment">
      </div>
      <button class="secondary" id="scanDish" type="button">AI đọc món</button>`;
  }

  function mergeDishNames(...lists) {
    return [...new Set(lists.flat().map((name) => String(name).trim()).filter(Boolean))];
  }

  function readImageAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || "");
        const separator = dataUrl.indexOf(",");
        if (separator < 0) return reject(new Error("Không đọc được ảnh"));
        resolve(dataUrl.slice(separator + 1));
      };
      reader.onerror = () => reject(reader.error || new Error("Không đọc được ảnh"));
      reader.readAsDataURL(file);
    });
  }

  async function scanDishImage(file) {
    const image = await readImageAsBase64(file);
    const result = await api("/api/ai-dishes", { method:"POST", body:JSON.stringify({ image, mime:file.type }) });
    if (!Array.isArray(result.dishes)) throw new Error("AI không trả về danh sách món hợp lệ");
    return result.dishes;
  }

  function setupDishImageScan(fileInput, scanButton, onDishes, pendingButton = null) {
    scanButton.addEventListener("click", async () => {
      const file = fileInput.files[0];
      if (!file) return notify("Chọn hoặc chụp một ảnh");
      scanButton.disabled = true;
      if (pendingButton) pendingButton.disabled = true;
      try {
        onDishes(await scanDishImage(file));
        notify("AI đã gợi ý danh sách món");
      } catch (error) {
        notify(error.message);
      } finally {
        scanButton.disabled = false;
        if (pendingButton) pendingButton.disabled = false;
      }
    });
  }

  function openWizard() {
    const state = { step: 1, name: "", tableCount: 10, tables: [], dishes: [] };
    function render() {
      app.innerHTML = `
        <section class="shell wizard">
          <div class="card">
            <div class="wizard-progress">Bước ${state.step} / 3</div>
            ${state.step === 1 ? `
              <h2>Tên nơi tổ chức</h2>
              <label class="field">Tên nơi
                <input id="placeName" value="${escapeHtml(state.name)}" placeholder="Ví dụ: Trường quay B">
              </label>
            ` : state.step === 2 ? `
              <h2>Số bàn</h2>
              <label class="field">Số bàn
                <input id="tableCount" type="number" min="1" max="200" value="${state.tableCount}">
              </label>
            ` : `
              <h2>Danh sách món</h2>
              <label class="field">Tên món, mỗi dòng một món
                <textarea id="dishNames" placeholder="Gỏi ngó sen&#10;Súp hải sản">${escapeHtml(state.dishes.join("\n"))}</textarea>
              </label>
              ${dishImageScanControls()}
            `}
            <div class="actions" style="margin-top:18px">
              ${state.step > 1 ? `<button class="secondary" id="wizardBack">Quay lại</button>` : ""}
              ${state.step < 3 ? `<button class="primary" id="wizardNext">Tiếp tục</button>` :
                `<button class="primary" id="createProfileDone">Tạo profile</button>`}
            </div>
          </div>
        </section>`;

      document.querySelector("#wizardBack")?.addEventListener("click", () => {
        if (state.step === 3) state.dishes = document.querySelector("#dishNames").value.split("\n").map((v) => v.trim()).filter(Boolean);
        if (state.step === 2) state.tableCount = Number(document.querySelector("#tableCount").value);
        state.step--;
        render();
      });
      document.querySelector("#wizardNext")?.addEventListener("click", () => {
        if (state.step === 1) {
          state.name = document.querySelector("#placeName").value.trim();
          if (!state.name) return notify("Nhập tên nơi tổ chức");
        }
        if (state.step === 2) {
          state.tableCount = Number(document.querySelector("#tableCount").value);
          if (!Number.isInteger(state.tableCount) || state.tableCount < 1) return notify("Số bàn không hợp lệ");
        }
        state.step++;
        render();
      });
      const dishNamesField = document.querySelector("#dishNames");
      const dishImage = document.querySelector("#dishImage");
      const scanDishButton = document.querySelector("#scanDish");
      if (dishNamesField && dishImage && scanDishButton) {
        setupDishImageScan(dishImage, scanDishButton, (suggestions) => {
          dishNamesField.value = mergeDishNames(dishNamesField.value.split("\n"), suggestions).join("\n");
        });
      }
      document.querySelector("#createProfileDone")?.addEventListener("click", async () => {
        state.dishes = document.querySelector("#dishNames").value.split("\n").map((v) => v.trim()).filter(Boolean);
        if (!state.dishes.length) return notify("Cần ít nhất một món");
        try {
          setProfile(await api("/api/profiles", {
            method:"POST",
            body:JSON.stringify({ name:state.name, tableCount:state.tableCount, dishes:state.dishes })
          }));
          renderProfile();
        } catch (error) {
          notify(error.message);
        }
      });
    }
    render();
  }

  return { openWizard };
}
