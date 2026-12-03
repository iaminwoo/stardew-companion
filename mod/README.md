# Stardew Companion SMAPI 모드

스타듀밸리 1.6.15, SMAPI 4.5.2 및 .NET 6용 모드입니다. 게임 데이터를 읽어 설정된 Next.js API에 전송하며 게임이나 세이브 데이터를 수정하지 않습니다.

## 빌드와 설치

1. `local.props.example`을 `local.props`로 복사하고 `GamePath`를 SMAPI와 `Stardew Valley.dll`이 있는 게임 디렉터리로 설정합니다. 이 파일은 Git에 포함되지 않습니다.
2. `mod` 디렉터리에서 `dotnet build`를 실행합니다. ModBuildConfig가 `Mods/StardewCompanion`에 모드를 자동 설치합니다.
3. 자동 설치 없이 빌드만 하려면 `dotnet build -p:EnableModDeploy=false`를 실행합니다.

## 게임에서 확인

SMAPI로 게임을 실행하고 저장을 불러온 뒤 SMAPI 콘솔에 `companion_info`를 입력합니다. 저장을 불러오기 전에는 안내 메시지를 출력합니다. 멀티플레이에서는 호스트와 게스트 각각 명령을 실행해 보고, 모드가 설치되지 않은 호스트에 추가 기능이나 통신을 요구하지 않습니다. 출력되는 접속자 정보는 해당 클라이언트가 게임으로부터 동기화받은 시점의 값입니다.

상태 전송은 호스트와 게스트 모두에서 동작하도록 구성되어 있습니다. 게스트 실제 접속 테스트는 아직 필요합니다. SMAPI 첫 실행 후 게임의 `Mods/StardewCompanion/config.json`에 `ApiUrl`과 `ApiToken`을 설정하고 재시작하세요. 토큰이 비어 있으면 전송하지 않습니다. 토큰을 저장소에 올리지 마세요. 상세 설정은 [연동 안내](../docs/supabase-setup.md)를 참고하세요.

날씨는 농장의 `Default` 위치 컨텍스트를 읽습니다. 날씨 데이터가 없다면 값을 만들지 않고 `확인 불가`를 출력합니다. 공통 기본 운세는 `sharedDailyLuck`, 플레이어별 일일 운세는 게임의 `Farmer.DailyLuck` 값으로 부적 효과가 포함됩니다. 음식이나 장비 등의 운세 보너스는 별도로 더하지 않습니다.

.NET SDK 6.0의 컴파일러는 ModBuildConfig 4.4.0의 분석기보다 오래되어 CS9057 경고가 발생할 수 있습니다. 이 경우 컴파일은 진행되지만 해당 분석기는 실행되지 않습니다.
