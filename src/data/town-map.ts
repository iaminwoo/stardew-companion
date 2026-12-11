export const townMapAreas = [
  { id: "station", name: "기차역", slot: 1, connections: ["mountain"], detailReady: false, selectable: false },
  { id: "mine", name: "광산", slot: 2, connections: ["mountain"], detailReady: false, selectable: false },
  { id: "backwoods", name: "오솔길", slot: 3, connections: ["mountain", "farm"], detailReady: false, selectable: false },
  { id: "mountain", name: "산", slot: 4, connections: ["station", "mine", "backwoods", "town"], detailReady: false, selectable: true },
  { id: "farm", name: "농장", slot: 5, connections: ["backwoods", "town", "forest"], detailReady: false, selectable: true },
  { id: "town", name: "마을", slot: 6, rowSpan: 2, connections: ["mountain", "farm", "forest", "sea"], detailReady: true, selectable: true, image: "/images/maps/town.png" },
  { id: "forest", name: "숲", slot: 7, connections: ["farm", "town"], detailReady: false, selectable: true },
  { id: "sea", name: "바다", slot: 10, connections: ["town"], detailReady: false, selectable: false },
] as const;

export type TownMapArea = (typeof townMapAreas)[number];
