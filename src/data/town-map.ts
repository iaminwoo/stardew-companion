export const townMapAreas = [
  { id: "station", name: "기차역", slot: 1, connections: ["mountain"], detailReady: false, selectable: false, thumbnail: "/images/maps/thumbnails/t-railroad.webp" },
  { id: "mine", name: "광산", slot: 2, connections: ["mountain"], detailReady: false, selectable: false, thumbnail: "/images/maps/thumbnails/t-mine.webp" },
  { id: "backwoods", name: "오솔길", slot: 3, connections: ["mountain", "farm"], detailReady: false, selectable: false, thumbnail: "/images/maps/thumbnails/t-backwoods.webp" },
  { id: "mountain", name: "산", slot: 4, connections: ["station", "mine", "backwoods", "town"], detailReady: true, selectable: true, image: "/images/maps/mountain.webp", thumbnail: "/images/maps/thumbnails/t-mountain.webp", initialZoom: 3, initialCenter: { x: 0.25, y: 0.5 } },
  { id: "farm", name: "농장", slot: 5, connections: ["backwoods", "town", "forest"], detailReady: true, selectable: true, image: "/images/maps/farm.webp", thumbnail: "/images/maps/thumbnails/t-farm.webp", initialZoom: 2, initialCenter: { x: 0.78, y: 0.2 } },
  { id: "town", name: "마을", slot: 6, rowSpan: 2, connections: ["mountain", "farm", "forest", "sea"], detailReady: true, selectable: true, image: "/images/maps/town.webp", thumbnail: "/images/maps/thumbnails/t-town.webp", initialZoom: 2.5, initialCenter: { x: 0.34, y: 0.58 } },
  { id: "forest", name: "숲", slot: 7, connections: ["farm", "town"], detailReady: true, selectable: true, image: "/images/maps/forest.webp", thumbnail: "/images/maps/thumbnails/t-forest.webp", initialZoom: 2.5, initialCenter: { x: 0.72, y: 0.22 } },
  { id: "sea", name: "바다", slot: 10, connections: ["town"], detailReady: true, selectable: true, image: "/images/maps/beach.webp", thumbnail: "/images/maps/thumbnails/t-beach.webp", initialZoom: 3, initialCenter: { x: 0.4, y: 0.45 } },
] as const;

export type TownMapArea = (typeof townMapAreas)[number];
