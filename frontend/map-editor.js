import { mapItemSize, tablesOverlap } from "./map-geometry.js";

export function createMapEditor(deps) {
  const {
    getProfile,
    getSelectionMode,
    setSelectionMode,
    getSelectedMapItem,
    setSelectedMapItem,
    notify,
    renderMap,
    updateSelectedMapItemActions,
    getMapItem,
    getMapItemCollection,
    document = globalThis.document,
    window = globalThis.window,
    prompt = globalThis.prompt,
    crypto = globalThis.crypto
  } = deps;

  function setupMapEdit() {
    const updateGridSize = () => {
      const profile = getProfile();
      document.querySelector(".grid-size").textContent = `${profile.gridCols} cột × ${profile.gridRows} hàng`;
    };
    const shiftContents = (axis, amount) => {
      const profile = getProfile();
      for (const item of [...profile.tables, ...profile.zones, ...profile.doors]) item[axis] += amount;
    };
    document.querySelectorAll("[data-mode]").forEach((button) => {
      button.onclick = () => {
        setSelectionMode(button.dataset.mode === "select" ? null : button.dataset.mode);
        setSelectedMapItem(null);
        updateSelectedMapItemActions();
        document.querySelectorAll("[data-mode]").forEach((tool) => {
          const active = (tool.dataset.mode === "select" && getSelectionMode() === null) || tool.dataset.mode === getSelectionMode();
          tool.classList.toggle("active", active);
          tool.setAttribute("aria-pressed", String(active));
        });
        document.querySelector(".map-help").textContent = getSelectionMode() === "zone"
          ? "Nhấn ô trống để tạo vùng 1 ô; kéo để chọn kích thước. Chuyển về “Chọn / kéo” để di chuyển."
          : getSelectionMode() === "door"
            ? "Nhấn ô trống để đặt cửa 1 ô; kéo để chọn hướng và độ dài. Chuyển về “Chọn / kéo” để di chuyển."
            : getSelectionMode() === "table"
              ? "Nhấn vào ô trống để đặt bàn dọc, kích thước 1×2 ô."
              : "Kéo để di chuyển. Chọn đối tượng rồi dùng Xóa; vùng và cửa có thể đổi tên.";
        renderMap();
      };
    });
    document.querySelector("#expandGridCols").onclick = () => {
      getProfile().gridCols += 4;
      renderMap();
      updateGridSize();
    };
    document.querySelector("#expandGridColsLeft").onclick = () => {
      const profile = getProfile();
      shiftContents("col", 4);
      profile.gridCols += 4;
      renderMap();
      updateGridSize();
    };
    document.querySelector("#expandGridRows").onclick = () => {
      getProfile().gridRows += 4;
      renderMap();
      updateGridSize();
    };
    document.querySelector("#expandGridRowsTop").onclick = () => {
      const profile = getProfile();
      shiftContents("row", 4);
      profile.gridRows += 4;
      renderMap();
      updateGridSize();
    };
    document.querySelector("#shrinkGridCols").onclick = () => {
      const profile = getProfile();
      const newCols = profile.gridCols - 4;
      const hasContent = profile.tables.some((table) => table.col + mapItemSize("table", table).cols > newCols) ||
        profile.zones.some((zone) => zone.col + (zone.col_span || zone.colSpan || 1) > newCols) ||
        profile.doors.some((door) => door.col + (door.orientation === "horizontal" ? Number(door.span) || 1 : 1) > newCols);
      if (hasContent) return notify("Không thể xóa cột: hãy di chuyển hoặc xóa nội dung ở mép phải trước");
      profile.gridCols = newCols;
      renderMap();
      updateGridSize();
    };
    document.querySelector("#shrinkGridColsLeft").onclick = () => {
      const profile = getProfile();
      if (profile.tables.some((table) => table.col < 4) ||
        profile.zones.some((zone) => zone.col < 4) ||
        profile.doors.some((door) => door.col < 4)) {
        return notify("Không thể xóa cột bên trái: hãy di chuyển hoặc xóa nội dung ở đó trước");
      }
      shiftContents("col", -4);
      profile.gridCols -= 4;
      renderMap();
      updateGridSize();
    };
    document.querySelector("#shrinkGridRows").onclick = () => {
      const profile = getProfile();
      const newRows = profile.gridRows - 4;
      const hasContent = profile.tables.some((table) => table.row + mapItemSize("table", table).rows > newRows) ||
        profile.zones.some((zone) => zone.row + (zone.row_span || zone.rowSpan || 1) > newRows) ||
        profile.doors.some((door) => door.row + (door.orientation === "vertical" ? Number(door.span) || 1 : 1) > newRows);
      if (hasContent) return notify("Không thể xóa hàng: hãy di chuyển hoặc xóa nội dung ở mép dưới trước");
      profile.gridRows = newRows;
      renderMap();
      updateGridSize();
    };
    document.querySelector("#shrinkGridRowsTop").onclick = () => {
      const profile = getProfile();
      if (profile.tables.some((table) => table.row < 4) ||
        profile.zones.some((zone) => zone.row < 4) ||
        profile.doors.some((door) => door.row < 4)) {
        return notify("Không thể xóa hàng phía trên: hãy di chuyển hoặc xóa nội dung ở đó trước");
      }
      shiftContents("row", -4);
      profile.gridRows -= 4;
      renderMap();
      updateGridSize();
    };
    document.querySelector("#renameSelectedMapItem").onclick = () => {
      const selectedMapItem = getSelectedMapItem();
      if (!selectedMapItem || selectedMapItem.type === "table") return;
      const item = getMapItem(selectedMapItem.type, selectedMapItem.id);
      if (!item) return;
      if (selectedMapItem.type === "zone") editZone(item);
      else editDoor(item);
    };
    document.querySelector("#deleteSelectedMapItem").onclick = () => {
      const selectedMapItem = getSelectedMapItem();
      if (!selectedMapItem) return;
      const collectionName = getMapItemCollection(selectedMapItem.type);
      if (!collectionName) return;
      const profile = getProfile();
      profile[collectionName] = profile[collectionName].filter((item) => item.id !== selectedMapItem.id);
      setSelectedMapItem(null);
      updateSelectedMapItemActions();
      renderMap();
    };
    document.querySelector("#rotateSelectedTable").onclick = () => {
      const selectedMapItem = getSelectedMapItem();
      if (selectedMapItem?.type !== "table") return;
      const profile = getProfile();
      const table = getMapItem("table", selectedMapItem.id);
      const orientation = table.orientation === "horizontal" ? "vertical" : "horizontal";
      const rotated = { ...table, orientation };
      const size = mapItemSize("table", rotated);
      if (table.col + size.cols > profile.gridCols || table.row + size.rows > profile.gridRows) {
        return notify("Không thể xoay bàn: vị trí mới vượt khỏi lưới");
      }
      if (profile.tables.some((other) => other.id !== table.id && tablesOverlap(rotated, other))) {
        return notify("Không thể xoay bàn vì vị trí mới bị chồng lên bàn khác");
      }
      table.orientation = orientation;
      updateSelectedMapItemActions();
      renderMap();
    };
  }

  function setupMapObjectDrag(cell) {
    if (getSelectionMode()) return;
    document.querySelectorAll(".map-object").forEach((element) => {
      element.onpointerdown = (event) => {
        const type = element.dataset.mapItemType;
        const item = getMapItem(type, element.dataset.mapItemId);
        if (!item) return;
        if (event.pointerType === "touch") {
          if (!event.target.closest(".map-drag-handle")) return;
          event.preventDefault();
        } else {
          event.preventDefault();
        }
        setSelectedMapItem({ type, id:item.id });
        updateSelectedMapItemActions();
        document.querySelectorAll(".map-object.selected").forEach((selected) => selected.classList.remove("selected"));
        element.classList.add("selected");
        const map = element.parentElement;
        const size = mapItemSize(type, item);
        const mapRect = map.getBoundingClientRect();
        const offsetX = event.clientX - mapRect.left - item.col * cell;
        const offsetY = event.clientY - mapRect.top - item.row * cell;
        const originalCol = item.col;
        const originalRow = item.row;
        element.setPointerCapture(event.pointerId);
        element.onpointermove = (move) => {
          const profile = getProfile();
          const rect = map.getBoundingClientRect();
          const left = Math.max(0, Math.min((profile.gridCols - size.cols) * cell, move.clientX - rect.left - offsetX));
          const top = Math.max(0, Math.min((profile.gridRows - size.rows) * cell, move.clientY - rect.top - offsetY));
          element.style.left = `${type === "door" && item.orientation === "vertical" ? Math.max(0, left - 4) : left}px`;
          element.style.top = `${type === "door" && item.orientation === "horizontal" ? Math.max(0, top - 4) : top}px`;
        };
        element.onpointerup = (up) => {
          element.onpointermove = null;
          const profile = getProfile();
          const rect = map.getBoundingClientRect();
          const col = Math.max(0, Math.min(profile.gridCols - size.cols, Math.round((up.clientX - rect.left - offsetX) / cell)));
          const row = Math.max(0, Math.min(profile.gridRows - size.rows, Math.round((up.clientY - rect.top - offsetY) / cell)));
          const moved = { ...item, col, row };
          if (type === "table" && profile.tables.some((table) => table.id !== item.id && tablesOverlap(moved, table))) {
            notify("Vị trí này đã có bàn");
            item.col = originalCol;
            item.row = originalRow;
          } else {
            item.col = col;
            item.row = row;
          }
          renderMap();
        };
      };
    });
  }

  function createTableAtPoint(clientX, clientY, cell) {
    const profile = getProfile();
    const map = document.querySelector("#map");
    const rect = map.getBoundingClientRect();
    const col = Math.floor((clientX - rect.left) / cell);
    const row = Math.floor((clientY - rect.top) / cell);
    if (row + 2 > profile.gridRows) return notify("Không thể đặt bàn ở hàng cuối");
    const newTable = { col, row, orientation:"vertical" };
    if (profile.tables.some((table) => tablesOverlap(newTable, table))) return notify("Vị trí này đã có bàn");
    const number = Math.max(0, ...profile.tables.map((table) => table.number)) + 1;
    profile.tables.push({
      id:crypto.randomUUID(), number, col, row, orientation:"vertical",
      status:"gray", red_started_at:null, served:[]
    });
    renderMap();
  }

  function setupTableCreation(cell) {
    const map = document.querySelector("#map");
    map.onclick = (event) => {
      if (event.target === map) createTableAtPoint(event.clientX, event.clientY, cell);
    };
  }

  function setupSelection(mode) {
    const map = document.querySelector("#map");
    const cell = window.innerWidth <= 700 ? 50 : 60;
    let start = null;
    let preview = null;
    const pointAt = (event) => {
      const profile = getProfile();
      const rect = map.getBoundingClientRect();
      return {
        col:Math.max(0, Math.min(profile.gridCols - 1, Math.floor((event.clientX - rect.left) / cell))),
        row:Math.max(0, Math.min(profile.gridRows - 1, Math.floor((event.clientY - rect.top) / cell)))
      };
    };
    const shapeTo = (end) => {
      if (mode === "zone") {
        return {
          col:Math.min(start.col, end.col), row:Math.min(start.row, end.row),
          colSpan:Math.abs(start.col - end.col) + 1, rowSpan:Math.abs(start.row - end.row) + 1
        };
      }
      const horizontal = Math.abs(end.col - start.col) >= Math.abs(end.row - start.row);
      return horizontal ? {
        col:Math.min(start.col, end.col), row:start.row,
        colSpan:Math.abs(start.col - end.col) + 1, rowSpan:1, orientation:"horizontal"
      } : {
        col:start.col, row:Math.min(start.row, end.row),
        colSpan:1, rowSpan:Math.abs(start.row - end.row) + 1, orientation:"vertical"
      };
    };
    const showPreview = (shape) => {
      if (!preview) {
        preview = document.createElement("div");
        map.appendChild(preview);
      }
      if (mode === "zone") {
        preview.className = "preview-zone";
        preview.style.left = `${shape.col * cell}px`;
        preview.style.top = `${shape.row * cell}px`;
        preview.style.width = `${shape.colSpan * cell}px`;
        preview.style.height = `${shape.rowSpan * cell}px`;
        return;
      }
      const horizontal = shape.orientation === "horizontal";
      const line = 8;
      preview.className = `preview-door ${shape.orientation}`;
      const span = horizontal ? shape.colSpan : shape.rowSpan;
      preview.dataset.label = `${span} ô`;
      preview.style.left = `${horizontal ? shape.col * cell : Math.max(0, shape.col * cell - line / 2)}px`;
      preview.style.top = `${horizontal ? Math.max(0, shape.row * cell - line / 2) : shape.row * cell}px`;
      preview.style.width = `${horizontal ? shape.colSpan * cell : line}px`;
      preview.style.height = `${horizontal ? line : shape.rowSpan * cell}px`;
    };
    map.onpointerdown = (event) => {
      if (event.target !== map || (event.pointerType === "touch" && map.dataset.mode !== mode)) return;
      start = pointAt(event);
      if (event.pointerType === "touch") event.preventDefault();
      map.setPointerCapture(event.pointerId);
    };
    map.onpointermove = (event) => {
      if (start) showPreview(shapeTo(pointAt(event)));
    };
    map.onpointerup = (event) => {
      if (!start) return;
      const shape = shapeTo(pointAt(event));
      const profile = getProfile();
      if (mode === "zone") {
        const name = prompt("Tên vùng:");
        if (name && name.trim()) {
          profile.zones.push({
            id:crypto.randomUUID(), name:name.trim(),
            col:shape.col, row:shape.row, col_span:shape.colSpan, row_span:shape.rowSpan
          });
        }
      } else {
        const name = prompt("Tên cửa:");
        if (name && name.trim()) {
          profile.doors.push({
            id:crypto.randomUUID(), name:name.trim(), col:shape.col, row:shape.row,
            orientation:shape.orientation,
            span:shape.orientation === "horizontal" ? shape.colSpan : shape.rowSpan
          });
        }
      }
      preview = null;
      start = null;
      renderMap();
    };
  }

  function editZone(zone) {
    const name = prompt("Tên vùng:", zone.name);
    if (name === null) return;
    if (!name.trim()) return notify("Tên vùng không được để trống");
    zone.name = name.trim();
    renderMap();
  }

  function editDoor(door) {
    const name = prompt("Tên cửa:", door.name);
    if (name === null) return;
    if (!name.trim()) return notify("Tên cửa không được để trống");
    door.name = name.trim();
    renderMap();
  }

  return {
    setupMapEdit,
    setupMapObjectDrag,
    createTableAtPoint,
    setupTableCreation,
    setupSelection,
    editZone,
    editDoor
  };
}
