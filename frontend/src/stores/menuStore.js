import { create } from 'zustand';

export const useMenuStore = create((set, get) => ({
  menu: [],
  categories: [],
  selectedCategory: 'All',
  setMenu: (menu) => {
    const categories = ['All', ...new Set(menu.map(item => item.category))];
    set({ menu, categories });
  },
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  getFilteredMenu: () => {
    const state = get();
    if (state.selectedCategory === 'All') return state.menu;
    return state.menu.filter(item => item.category === state.selectedCategory);
  }
}));
