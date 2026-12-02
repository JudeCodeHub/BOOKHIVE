import type { MetadataRoute } from "next";

/**
 * Web app manifest (checklist step 388): what the browser needs to offer "Add to home screen"
 * and then open BookHive like an app.
 *
 * It's one file for all three languages, because a manifest can't vary per locale. `start_url`
 * is "/" rather than "/en", so opening the installed icon goes through the usual language
 * redirect and lands the member on the language they chose. The name stays "BookHive" either
 * way, and the one translated string, the description, is in English here — the same compromise
 * the metadata title makes.
 *
 * Icons come from scripts/generate-icons.mjs. The maskable one matters on Android: launchers
 * crop icons to their own shape, so a copy with the logo inside the safe circle stops the
 * hexagon from having its corners shaved off.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BookHive — library catalog and member portal",
    short_name: "BookHive",
    description:
      "Search the catalog, check availability, and manage your loans, holds and fines online.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fafaf9", // --background (light): the splash screen while it opens
    theme_color: "#f59e0b", // --primary (Honey): tints the Android title bar
    categories: ["books", "education"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
