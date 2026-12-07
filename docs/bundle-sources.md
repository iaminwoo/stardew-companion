# 꾸러미 데이터 출처

- 기본 꾸러미·요구 슬롯·수량·품질·보상: 설치된 Stardew Valley 1.6.15의 `Data/Bundles`와 `Data/Bundles.ko-KR`.
- 리믹스 후보·슬롯별 대안·무작위 선택 수: 같은 버전의 `Data/RandomBundles`. 리믹스 정의 ID와 최종 저장 파일의 꾸러미 숫자 ID는 다를 수 있으므로 별도로 보관한다.
- 아이템 식별자·이름·분류: `Data/Objects`, `Strings/Objects.ko-KR`. 재배 계절과 낚시 계절·기본 시간·날씨: `Data/Crops`, `Data/FruitTrees`, `Data/Fish`.
- 아이템별 위키 주소와 이미지 원본: 각 항목의 `wiki` 및 `bundle-item-metadata.json`의 `imageSource`. [기본 꾸러미](https://stardewvalleywiki.com/Bundles), [리믹스 꾸러미](https://stardewvalleywiki.com/Remixed_Bundles), [꾸러미 데이터 형식](https://stardewvalleywiki.com/Modding:Bundles), [아이템 분류](https://stardewvalleywiki.com/Modding:Items), [한국어 꾸러미](https://ko.stardewvalleywiki.com/꾸러미)를 참고했다.

게임 데이터는 획득 가능한 모든 방법과 위치별 세부 조건을 제공하지 않는다. 위키의 아이템 정보 표를 보완 자료로 사용했으며, 표에 없는 방법이나 예외는 완전하다고 가정하지 않는다. 시간·날씨 조건은 방법과 장소에 따라 달라질 수 있다. 최신 위키 정보와 게임 1.6.15 사이에 차이가 있을 수 있다.

간략한 대표 획득 정보는 `bundle-items.json`에, 게임 아이템 ID·분류 코드와 이미지 출처는 `bundle-item-metadata.json`에 보관한다. 시간 범위와 날씨의 빈 값은 대표 방법에 별도 제한이 없다는 의미이며, 소요 시간의 빈 값은 대표적인 획득 행위에 고정된 처리 시간이 없다는 의미다. 동물 생산 및 어란의 일수는 기본 생산 또는 판정 주기로, 해당 아이템의 확정 획득을 보장하지 않는다.

수동 검수 시 블롭피쉬의 겨울 야시장 15~17일, 공허의 연어의 마녀의 늪 선행 퀘스트, 새먼베리와 블랙베리 덤불의 특정 날짜, 배터리 팩의 전날 낙뢰 조건은 단일 시간·날씨 필드에 담기지 않으므로 위키를 확인한다. 털·오리깃털·토끼발·송로버섯·어란은 동물 상태나 확률에 따라 생산이 달라지며, 참나무 수지와 소나무 타르의 실제 대기 시간도 표시된 기본 주기와 차이가 날 수 있다.

위키 문서의 이용 조건은 [CC BY-NC-SA 3.0](https://stardewvalleywiki.com/Stardew_Valley_Wiki:Copyrights)이다. 게임 이미지와 게임 데이터의 저작권은 ConcernedApe에 있으며, 게임 에셋은 위키 문서의 라이선스와 별도로 이용 권한을 확인해야 한다. 예: [Jelly.png 파일 설명](https://stardewvalleywiki.com/File:Jelly.png).
