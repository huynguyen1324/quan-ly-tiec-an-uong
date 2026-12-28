export function profileUpdatePayload(profile, changes = {}) {
  const served = profile.tables.flatMap((table) =>
    table.served.map((dishId) => ({ tableId: table.id, dishId, served: true }))
  );
  return {
    name: profile.name,
    gridCols: profile.gridCols,
    gridRows: profile.gridRows,
    tables: profile.tables,
    dishes: profile.dishes,
    served,
    zones: profile.zones,
    doors: profile.doors,
    ...changes
  };
}
