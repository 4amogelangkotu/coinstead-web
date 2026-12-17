import type { MetadataRoute } from "next";

// Lets phones install Coinstead to the home screen and open it without browser chrome.
// Colors match the light theme's background in globals.css and the viewport themeColor in layout.tsx.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Coinstead",
    short_name: "Coinstead",
    description: "Your household's money, in one place",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f9f9f7",
    theme_color: "#f9f9f7",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
