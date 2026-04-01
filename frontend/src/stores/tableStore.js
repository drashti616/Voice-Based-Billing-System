import { create } from 'zustand';

export const useTableStore = create((set) => ({
  tables: [],
  selectedTable: null,
  setTables: (tables) => set({ tables }),
  setSelectedTable: (table) => set({ selectedTable: table }),
  updateTable: (updatedTable) => set((state) => ({
    tables: state.tables.map(table => 
      table.tableNumber === updatedTable.tableNumber ? updatedTable : table
    ),
    selectedTable: state.selectedTable?.tableNumber === updatedTable.tableNumber 
      ? updatedTable 
      : state.selectedTable
  })),
}));
