import type { Season } from "@/lib/game-state";

// Official wiki broadcast order: four Sundays per season, in two-year rotation.
const recipes: [string, string][] = [
  ["야채 볶음", "Stir_Fry"], ["코울슬로", "Coleslaw"], ["무 샐러드", "Radish_Salad"], ["오믈렛", "Omelet"],
  ["생선구이", "Baked_Fish"], ["팬케이크", "Pancakes"], ["마키 롤", "Maki_Roll"], ["빵", "Bread"],
  ["또띠아", "Tortilla"], ["송어 스프", "Trout_Soup"], ["맛탕", "Glazed_Yams"], ["아티초크 소스", "Artichoke_Dip"],
  ["자두 푸딩", "Plum_Pudding"], ["초콜릿 케이크", "Chocolate_Cake"], ["호박 파이", "Pumpkin_Pie"], ["크랜베리 캔디", "Cranberry_Candy"],
  ["피자", "Pizza"], ["해시브라운", "Hashbrowns"], ["완벽한 아침", "Complete_Breakfast"], ["행운의 점심", "Lucky_Lunch"],
  ["깜짝잉어", "Carp_Surprise"], ["메이플 바", "Maple_Bar"], ["핑크 케이크", "Pink_Cake"], ["구운 헤이즐넛", "Roasted_Hazelnuts"],
  ["과일 샐러드", "Fruit_Salad"], ["블랙베리 코블러", "Blackberry_Cobbler"], ["게살 케이크", "Crab_Cakes"], ["청나래고사리 리조또", "Fiddlehead_Risotto"],
  ["양귀비씨 머핀", "Poppyseed_Muffin"], ["가재 비스크", "Lobster_Bisque"], ["브루쉐타", "Bruschetta"], ["새우 칵테일", "Shrimp_Cocktail"],
];
const seasons: Season[] = ["spring", "summer", "fall", "winter"];

export function queenOfSauce(year: number, season: Season, day: number) {
  if (day % 7 === 0) {
    const [name, image] = recipes[((year - 1) % 2) * 16 + seasons.indexOf(season) * 4 + day / 7 - 1];
    return { name, image: `/images/tv/recipes/${image}.png`, wiki: `https://ko.stardewvalleywiki.com/${encodeURIComponent(name.replaceAll(" ", "_"))}` };
  }
  if (day % 7 === 3 && !(year === 1 && season === "spring" && day === 3)) {
    return { name: "재방송", image: "/images/tv/Queen_of_Sauce.png", wiki: "https://ko.stardewvalleywiki.com/소스의_여왕" };
  }
  return null;
}
