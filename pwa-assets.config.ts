import { defineConfig, minimal2023Preset } from "@vite-pwa/assets-generator/config";

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // sfondo pieno dell'icona (niente trasparenza) per iOS e maskable
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: "#ff7a3d", fit: "contain" } },
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: "#ff7a3d", fit: "contain" } },
    transparent: { ...minimal2023Preset.transparent, resizeOptions: { background: "#ff7a3d", fit: "contain" } },
  },
  images: ["public/icon.svg"],
});
