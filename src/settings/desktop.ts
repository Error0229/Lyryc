/**
 * The pretend desktop behind every sample of the overlay (the live preview and
 * the style thumbnails): a style that reads on one can vanish on another.
 */
import { create } from "zustand";

export const DESKTOPS = {
  dark: "radial-gradient(circle at 20% 20%, #3a3f4a, transparent 55%), radial-gradient(circle at 85% 80%, #2c3340, transparent 50%), #1f2228",
  light: "linear-gradient(120deg, #eef1f5, #cfd8e3)",
  colourful: "radial-gradient(circle at 15% 30%, #ffd166, transparent 45%), radial-gradient(circle at 60% 90%, #ef476f, transparent 50%), radial-gradient(circle at 90% 20%, #06d6a0, transparent 45%), #118ab2",
};
export type Desktop = keyof typeof DESKTOPS;

export const useDesktop = create<{ desktop: Desktop; setDesktop: (desktop: Desktop) => void }>((set) => ({
  desktop: "dark",
  setDesktop: (desktop) => set({ desktop }),
}));
