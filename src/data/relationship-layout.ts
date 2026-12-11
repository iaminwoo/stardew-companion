// Coordinates and displayed relationships are kept separate from the source data.
export type FamilyLayout = {
  id: string; title: string;
  members: { id: string; x: number; y: number }[];
  links: { relations: string[]; path: string; label: string; x: number; y: number; arrow?: boolean; emotional?: boolean; neutral?: boolean }[];
  note?: string;
};
export const familyLayouts: FamilyLayout[] = [
  { id: "mullner", title: "조지와 에블린의 가족", members: [
    { id: "George", x: 60, y: 0 }, { id: "Evelyn", x: 240, y: 0 }, { id: "Clara", x: 60, y: 110 }, { id: "AlexFather", x: 240, y: 110 }, { id: "Alex", x: 150, y: 230 },
  ], links: [
    { relations: ["spouse:George:Evelyn"], path: "M60 38 H240", label: "부부", x: 150, y: 34 },
    { relations: ["parent:George:Clara", "parent:Evelyn:Clara"], path: "M150 38 V93 H60 V110", label: "딸", x: 85, y: 87, arrow: true },
    { relations: [], path: "M60 148 H240", label: "알렉스의 부모", x: 150, y: 144, neutral: true },
    { relations: ["parent:Clara:Alex", "parent:AlexFather:Alex"], path: "M150 148 V230", label: "아들", x: 150, y: 214, arrow: true },
  ] },
  { id: "carpenter", title: "로빈과 드미트리우스의 가족", members: [
    { id: "Robin", x: 75, y: 0 }, { id: "Demetrius", x: 225, y: 0 }, { id: "Sebastian", x: 75, y: 125 }, { id: "Maru", x: 225, y: 125 },
  ], links: [
    { relations: ["spouse:Robin:Demetrius"], path: "M75 43 H225", label: "부부", x: 150, y: 39 },
    { relations: ["parent:Robin:Sebastian"], path: "M75 90 V125", label: "아들", x: 75, y: 105, arrow: true },
    { relations: ["parent:Robin:Maru", "parent:Demetrius:Maru"], path: "M150 43 V105 H225 V125", label: "딸", x: 205, y: 99, arrow: true },
    { relations: ["sibling:Sebastian:Maru"], path: "M75 168 H225", label: "이부남매", x: 150, y: 164 },
  ] },
  { id: "pierre", title: "피에르와 캐롤라인의 가족", members: [
    { id: "Pierre", x: 75, y: 0 }, { id: "Caroline", x: 225, y: 0 }, { id: "Abigail", x: 150, y: 125 },
  ], links: [
    { relations: ["spouse:Pierre:Caroline"], path: "M75 43 H225", label: "부부", x: 150, y: 39 },
    { relations: ["parent:Pierre:Abigail", "parent:Caroline:Abigail"], path: "M150 43 V125", label: "딸", x: 150, y: 106, arrow: true },
  ] },
  { id: "kent", title: "켄트와 조디의 가족", members: [
    { id: "Kent", x: 75, y: 0 }, { id: "Jodi", x: 225, y: 0 }, { id: "Sam", x: 75, y: 125 }, { id: "Vincent", x: 225, y: 125 },
  ], links: [
    { relations: ["spouse:Kent:Jodi"], path: "M75 43 H225", label: "부부", x: 150, y: 39 },
    { relations: ["parent:Kent:Sam", "parent:Jodi:Sam"], path: "M150 43 V105 H75 V125", label: "아들", x: 88, y: 99, arrow: true },
    { relations: ["parent:Kent:Vincent", "parent:Jodi:Vincent"], path: "M150 105 H225 V125", label: "아들", x: 212, y: 99, arrow: true },
    { relations: ["sibling:Sam:Vincent"], path: "M75 168 H225", label: "형제", x: 150, y: 164 },
  ] },
  { id: "ranch", title: "마니의 가족", members: [
    { id: "Lewis", x: 75, y: 0 }, { id: "Marnie", x: 225, y: 0 }, { id: "Shane", x: 75, y: 115 }, { id: "Jas", x: 225, y: 115 },
  ], links: [
    { relations: ["romance:Lewis:Marnie"], path: "M75 43 H225", label: "비밀 연애", x: 150, y: 39, emotional: true },
    { relations: ["kin:Marnie:Shane"], path: "M225 90 V98 H75 V115", label: "조카", x: 120, y: 92, arrow: true },
    { relations: ["kin:Marnie:Jas"], path: "M225 90 V115", label: "조카", x: 243, y: 101, arrow: true },
    { relations: ["kin:Shane:Jas"], path: "M110 158 H190", label: "대녀", x: 150, y: 154, arrow: true },
  ] },
  { id: "sisters", title: "헤일리와 에밀리의 가족", members: [
    { id: "Haley", x: 75, y: 0 }, { id: "Emily", x: 225, y: 0 }, { id: "Clint", x: 225, y: 125 },
  ], links: [
    { relations: ["sibling:Haley:Emily"], path: "M75 43 H225", label: "자매", x: 150, y: 39 },
    { relations: ["crush:Clint:Emily"], path: "M225 125 V90", label: "짝사랑", x: 225, y: 105, arrow: true, emotional: true },
  ] },
  { id: "pam", title: "팸과 페니의 가족", members: [
    { id: "Pam", x: 150, y: 0 }, { id: "Penny", x: 150, y: 125 },
  ], links: [{ relations: ["parent:Pam:Penny"], path: "M150 90 V125", label: "딸", x: 150, y: 105, arrow: true }] },
];
