function addDragHandle(element) {
  const handle = document.createElement("span");
  handle.className = "map-drag-handle";
  handle.setAttribute("aria-hidden", "true");
  handle.textContent = "⠿";
  handle.title = "Kéo để di chuyển";
  element.appendChild(handle);
}

export function createMapView(deps) {
  const {
    getProfile,
    getEditMap,
    getSelectionMode,
    getSelectedMapItem,
    setSelectedMapItem,
    getBulkServeMode,
    getBulkServeDishId,
    tableComplete,
    mapItemSize,
    createTableAtPoint,
    serveDishAtTable,
    openTableModal,
    setupSelection,
    setupTableCreation,
    setupMapObjectDrag,
    notify
  } = deps;

  function updateSelectedMapItemActions() {
    const selectedMapItem = getSelectedMapItem();
    const actions = document.querySelector("#selectedMapItemActions");
    if (!actions) return;
    actions.hidden = !selectedMapItem;
    if (!selectedMapItem) return;
    const names = { table:"bàn", zone:"vùng", door:"cửa" };
    const renameButton = actions.querySelector("#renameSelectedMapItem");
    renameButton.hidden = selectedMapItem.type === "table";
    renameButton.textContent = `Đổi tên ${names[selectedMapItem.type]}`;
    const rotateButton = actions.querySelector("#rotateSelectedTable");
    rotateButton.hidden = selectedMapItem.type !== "table";
    if (selectedMapItem.type === "table") {
      const table = getMapItem("table", selectedMapItem.id);
      rotateButton.textContent = table.orientation === "horizontal" ? "Xoay dọc" : "Xoay ngang";
    }
    const deleteButton = actions.querySelector("#deleteSelectedMapItem");
    deleteButton.disabled = false;
    deleteButton.textContent = `Xóa ${names[selectedMapItem.type]} đã chọn`;
  }

  function getMapItemCollection(type) {
    const collections = { table:"tables", zone:"zones", door:"doors" };
    return collections[type] || null;
  }

  function getMapItem(type, id) {
    const collection = getMapItemCollection(type);
    return collection ? getProfile()[collection].find((item) => item.id === id) : null;
  }

  function selectMapItem(type, item) {
    setSelectedMapItem({ type, id:item.id });
    updateSelectedMapItemActions();
    renderMap();
  }

  function renderMap() {
    const profile = getProfile();
    const editMap = getEditMap();
    const selectionMode = getSelectionMode();
    const selectedMapItem = getSelectedMapItem();
    const bulkServeMode = getBulkServeMode();
    const bulkServeDishId = getBulkServeDishId();
    const map = document.querySelector("#map");
    if (!map) return;
    const cell = window.innerWidth <= 700 ? 50 : 60;
    map.style.width = `${profile.gridCols * cell}px`;
    map.style.height = `${profile.gridRows * cell}px`;
    map.dataset.mode = editMap ? (selectionMode || "select") : "view";
    map.classList.toggle("drawing", selectionMode === "zone" || selectionMode === "door");
    map.onclick = null;
    map.onpointerdown = null;
    map.onpointermove = null;
    map.onpointerup = null;
    map.innerHTML = "";
    for (const zone of profile.zones) {
      const element = document.createElement("div");
      element.className = "map-object zone";
      element.dataset.mapItemType = "zone";
      element.dataset.mapItemId = zone.id;
      element.textContent = zone.name;
      if (editMap) addDragHandle(element);
      element.style.left = `${zone.col * cell}px`;
      element.style.top = `${zone.row * cell}px`;
      element.style.width = `${(zone.col_span || zone.colSpan) * cell}px`;
      element.style.height = `${(zone.row_span || zone.rowSpan) * cell}px`;
      element.classList.toggle("selected", editMap && selectedMapItem?.type === "zone" && selectedMapItem.id === zone.id);
      if (editMap) element.onclick = (event) => {
        event.stopPropagation();
        if (getSelectionMode() === "table") createTableAtPoint(event.clientX, event.clientY, cell);
        else selectMapItem("zone", zone);
      };
      map.appendChild(element);
    }
    for (const door of profile.doors) {
      const horizontal = door.orientation === "horizontal";
      const span = Math.max(1, Number(door.span) || 1);
      const line = 8;
      const element = document.createElement("div");
      element.className = `map-object door ${door.orientation}`;
      element.dataset.mapItemType = "door";
      element.dataset.mapItemId = door.id;
      element.title = door.name;
      element.style.left = `${horizontal ? door.col * cell : Math.max(0, door.col * cell - line / 2)}px`;
      element.style.top = `${horizontal ? Math.max(0, door.row * cell - line / 2) : door.row * cell}px`;
      element.style.width = `${horizontal ? span * cell : line}px`;
      element.style.height = `${horizontal ? line : span * cell}px`;
      if (editMap) addDragHandle(element);
      const label = document.createElement("span");
      label.className = "door-label";
      label.textContent = door.name;
      element.appendChild(label);
      element.classList.toggle("selected", editMap && selectedMapItem?.type === "door" && selectedMapItem.id === door.id);
      if (editMap) element.onclick = (event) => {
        event.stopPropagation();
        if (getSelectionMode() === "table") createTableAtPoint(event.clientX, event.clientY, cell);
        else selectMapItem("door", door);
      };
      map.appendChild(element);
    }
    for (const table of profile.tables) {
      const element = document.createElement("div");
      const complete = tableComplete(table);
      element.className = `map-object table ${complete ? "green" : table.status}`;
      element.textContent = table.number;
      element.dataset.mapItemType = "table";
      element.dataset.mapItemId = table.id;
      element.setAttribute("aria-label", `Bàn ${table.number}`);
      if (editMap) addDragHandle(element);
      element.classList.toggle("selected", editMap && selectedMapItem?.type === "table" && selectedMapItem.id === table.id);
      element.style.left = `${table.col * cell}px`;
      element.style.top = `${table.row * cell}px`;
      const size = mapItemSize("table", table);
      element.style.width = `${size.cols * cell}px`;
      element.style.height = `${size.rows * cell}px`;
      element.onclick = (event) => {
        if (getBulkServeMode()) {
          event.stopPropagation();
          if (!getBulkServeDishId()) return notify("Chọn món trước");
          serveDishAtTable(table);
          return;
        }
        if (getEditMap()) {
          if (getSelectionMode() === "table") createTableAtPoint(event.clientX, event.clientY, cell);
          else selectMapItem("table", table);
          event.stopPropagation();
        } else openTableModal(table);
      };
      map.appendChild(element);
    }

    if (getSelectionMode() === "zone" || getSelectionMode() === "door") setupSelection(getSelectionMode());
    if (getSelectionMode() === "table") setupTableCreation(cell);
    if (getEditMap()) setupMapObjectDrag(cell);
  }

  return { updateSelectedMapItemActions, getMapItemCollection, getMapItem, selectMapItem, renderMap };
}
