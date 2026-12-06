import type { Metadata, Viewport } from "next";

export const SITE_NAME = "Rahul Roadways";
export const SITE_SHORT_NAME = "Rahul Roadways";
export const SITE_TITLE = "Fleet Operations Dashboard";
export const SITE_DESCRIPTION =
  "Live fleet overview, truck telemetry, latest-trip tracking, and captured fleet history for Rahul Roadways operations.";
export const SITE_KEYWORDS = [
  "Rahul Roadways",
  "fleet operations",
  "truck telemetry",
  "fleet dashboard",
  "Fleetx",
  "logistics",
  "fleet history",
] as const;

export const SITE_ICON_PATH = "/images/logo-small.png";
export const SITE_LOGO_PATH = "/images/header_logo.png";
export const SITE_THEME_COLOR = "#e11d2e";
export const SITE_BACKGROUND_COLOR = "#ffffff";

function resolveMetadataBase(): URL {
  const configured =
    process.env.APP_URL?.trim() ?? process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configured) {
    try {
      return new URL(configured);
    } catch {
      // Fall through to local development default.
    }
  }

  return new URL("http://localhost:3000");
}

export function createPageMetadata(
  pageTitle: string,
  description = SITE_DESCRIPTION,
): Metadata {
  return {
    title: pageTitle,
    description,
  };
}

export function buildRootMetadata(): Metadata {
  const metadataBase = resolveMetadataBase();

  return {
    metadataBase,
    applicationName: SITE_SHORT_NAME,
    title: {
      default: `${SITE_NAME} | ${SITE_TITLE}`,
      template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    keywords: [...SITE_KEYWORDS],
    authors: [{ name: SITE_NAME }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: "business",
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
      },
    },
    icons: {
      icon: [
        {
          url: SITE_ICON_PATH,
          type: "image/png",
        },
      ],
      shortcut: SITE_ICON_PATH,
      apple: SITE_ICON_PATH,
    },
    manifest: "/manifest.webmanifest",
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE_NAME,
      title: `${SITE_NAME} | ${SITE_TITLE}`,
      description: SITE_DESCRIPTION,
      images: [
        {
          url: SITE_LOGO_PATH,
          alt: `${SITE_NAME} logo`,
        },
      ],
    },
    twitter: {
      card: "summary",
      title: `${SITE_NAME} | ${SITE_TITLE}`,
      description: SITE_DESCRIPTION,
      images: [SITE_LOGO_PATH],
    },
    appleWebApp: {
      capable: true,
      title: SITE_SHORT_NAME,
      statusBarStyle: "default",
    },
    formatDetection: {
      telephone: false,
    },
  };
}

export const siteViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: SITE_THEME_COLOR },
    { media: "(prefers-color-scheme: dark)", color: SITE_THEME_COLOR },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export const pageMetadata = {
  login: createPageMetadata(
    "Sign in",
    "Sign in to the Rahul Roadways fleet operations dashboard.",
  ),
  overview: createPageMetadata(
    "Overview",
    "Fleet totals, utilization, live map, and operational health summaries.",
  ),
  fleet: createPageMetadata(
    "Fleet",
    "Search, filter, and inspect live telemetry for all trucks.",
  ),
  fleetHistory: createPageMetadata(
    "Fleet history",
    "Browse captured S3 day files and replay travelled routes.",
  ),
  fleetHistoryRangeQuery: createPageMetadata(
    "History range query",
    "Load merged S3 day files by vehicle and IST time range.",
  ),
  truckDetail: createPageMetadata(
    "Truck detail",
    "Latest trip, live location, route timeline, and truck telemetry.",
  ),
} as const;
