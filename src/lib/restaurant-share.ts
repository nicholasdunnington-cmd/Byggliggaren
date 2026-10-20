import shareAsset from "@/assets/restaurangboken-og.jpg.asset.json";

export const RESTAURANT_SHARE_IMAGE = `https://restaurangboken.se${shareAsset.url}`;

export const restaurantShareMeta = [
  { property: "og:image", content: RESTAURANT_SHARE_IMAGE },
  { name: "twitter:image", content: RESTAURANT_SHARE_IMAGE },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
  { property: "og:image:alt", content: "Restaurangboken – schema, tidrapportering och personalliggare" },
];