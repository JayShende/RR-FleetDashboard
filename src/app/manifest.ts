import type { MetadataRoute } from "next";

import {
  SITE_BACKGROUND_COLOR,
  SITE_DESCRIPTION,
  SITE_ICON_PATH,
  SITE_NAME,
  SITE_SHORT_NAME,
  SITE_THEME_COLOR,
  SITE_TITLE,
} from "@/lib/layout/site-metadata";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} ${SITE_TITLE}`,
    short_name: SITE_SHORT_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: SITE_BACKGROUND_COLOR,
    theme_color: SITE_THEME_COLOR,
    lang: "en-IN",
    categories: ["business", "productivity"],
    icons: [
      {
        src: SITE_ICON_PATH,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: SITE_ICON_PATH,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
