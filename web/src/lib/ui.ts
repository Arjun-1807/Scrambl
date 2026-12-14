import { create } from "zustand";

interface UIState {
  focus: boolean; // timer running -> hide chrome
  setFocus: (f: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}
let t: ReturnType<typeof setTimeout> | undefined;
export const useUI = create<UIState>((set) => ({
  focus: false,
  setFocus: (focus) => set({ focus }),
  toast: null,
  showToast: (toast) => {
    clearTimeout(t);
    set({ toast });
    t = setTimeout(() => set({ toast: null }), 2200);
  },
}));
