import { defineConfig, minimal2023Preset } from "@vite-pwa/assets-generator/config";

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    // sfondo pieno dell'icona (niente trasparenza) per iOS e maskable
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: "#1d4e5f", fit: "contain" } },
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: "#1d4e5f", fit: "contain" } },
    transparent: { ...minimal2023Preset.transparent, resizeOptions: { background: "#1d4e5f", fit: "contain" } },
  },
  images: ["public/icon.svg"],
});
