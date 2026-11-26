import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bible Marathon",
    short_name: "Bible Marathon",
    description:
      "Bible reading tracker with customizable plans, completion forecasts, communities, and progress across translations.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F0E4",
    theme_color: "#3E5C45",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
