import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { TaskStatusFilter, TaskTypeFilter } from '@/types/studytrack';

interface FilterStoreState {
  searchQuery: string;
  statusFilter: TaskStatusFilter;
  typeFilter: TaskTypeFilter;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (status: TaskStatusFilter) => void;
  setTypeFilter: (type: TaskTypeFilter) => void;
  resetFilters: () => void;
}

export const useFilterStore = create<FilterStoreState>()(
  persist(
    set => ({
      searchQuery: '',
      statusFilter: 'All',
      typeFilter: 'all',
      setSearchQuery: searchQuery => set({ searchQuery }),
      setStatusFilter: statusFilter => set({ statusFilter }),
      setTypeFilter: typeFilter => set({ typeFilter }),
      resetFilters: () => set({
        searchQuery: '',
        statusFilter: 'All',
        typeFilter: 'all',
      }),
    }),
    {
      name: 'studytrack:filters:v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        searchQuery: state.searchQuery,
        statusFilter: state.statusFilter,
        typeFilter: state.typeFilter,
      }),
    },
  ),
);
