import { create } from "zustand";

interface UIState {
  loginModalOpen: boolean;
  registerModalOpen: boolean;
  contactModalOpen: boolean;
  selectedBienId: number | null;
  registerAsAgent: boolean;           // ⬅️ AJOUTÉ
  setLoginModalOpen: (open: boolean) => void;
  setRegisterModalOpen: (open: boolean) => void;
  setContactModalOpen: (open: boolean) => void;
  setSelectedBienId: (id: number | null) => void;
  setRegisterAsAgent: (value: boolean) => void;  // ⬅️ AJOUTÉ
}

export const useUIStore = create<UIState>((set) => ({
  loginModalOpen: false,
  registerModalOpen: false,
  contactModalOpen: false,
  selectedBienId: null,
  registerAsAgent: false,             // ⬅️ AJOUTÉ
  setLoginModalOpen: (open) => set({ loginModalOpen: open }),
  setRegisterModalOpen: (open) => set({ registerModalOpen: open }),
  setContactModalOpen: (open) => set({ contactModalOpen: open }),
  setSelectedBienId: (id) => set({ selectedBienId: id }),
  setRegisterAsAgent: (value) => set({ registerAsAgent: value }),  // ⬅️ AJOUTÉ
}));