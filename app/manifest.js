export default function manifest() {
  return {
    name: "eKariah — Pengurusan Komuniti Masjid",
    short_name: "eKariah",
    description:
      "Portal rasmi komuniti, kebajikan anak kariah, jadual kuliah, dan hebahan masjid.",
    start_url: "/papan",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#0F4C5C",
    orientation: "portrait",
    icons: [
      {
        src: "/ikon-masjid.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
    ],
  };
}