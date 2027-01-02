# COTEK에서 사용하는 SOMA 규칙

## DOPA 읽기 전용 요약 · 개발 브랜치

계정 공간에서 동기화가 끝난 뒤 **DOPA에서 공유한 일별 사용 시간 조회**를 선택한다. 사용자 요청 시에만 현재 COTEK 설치와 세션으로 `dopa/summary`를 호출한다. DOPA의 별도 공유 허용이 필요하다. 서울 기준 최근 7일 중 관측된 날짜와 중복을 제거한 총시간만 표시한다. 기록이 없는 날을 0분으로 바꾸지 않는다.

요약은 편집 파일과 동기화 큐에 넣지 않는다. 공유를 철회하면 다음 조회부터 비어 있다. 창을 닫거나 계정을 바꾸면 화면의 사본을 버린다. 운영 API 배포는 별도 승인 대상이다.

로그인·가입·계정 관리는 [SOMA Auth UI v1.1](https://github.com/Yeon-sik/SOMA/tree/e4654c38e6b3e4690b77f1d59f46f75fc9d0cb06/design/auth)을 따른다. 원본은 접근 권한이 필요한 SOMA 저장소에 있다. [현재 버전과 검사 경로](auth-ui.json)는 이 앱이 채택한 시점을 고정한다. 앱을 빌드하거나 테스트할 때 비공개 저장소에 연결할 필요가 없다.

- [사용 흐름과 에디션 구분](../COTEK_EDITIONS.md) · [로그인 화면](../../src/features/soma/auth/) · [앱 연결](../../src/features/soma/SomaHost.tsx)
- 공통 화면 순서, 인증 상태, 오류 복구, 기기 기록 경계가 바뀌면 먼저 SOMA 규격을 검토한다. COTEK에는 해당 버전의 구현과 테스트를 함께 반영한다. 색상과 앱 설명은 [제품 테마](../../src/features/soma/auth/authTheme.ts)에서 관리한다.
- `npm test -- src/features/soma src/app/useLocalSyncMemo.test.tsx`로 로컬 회귀를 확인한다. [iOS 워크플로](../../.github/workflows/soma-ios.yml)는 두 에디션을 임시 서버에 연결해 별도로 검증한다. 검사 경로가 등록됐다는 사실만으로 시나리오 통과를 판정하지 않는다.

## 이전 참고 자료

아래 파일은 SOMA 독립 전인 2026-12-11 기준의 기록이다. 인증 관련 계획의 현재 적용 여부는 위 규격과 제품 문서를 기준으로 판단한다.

- [Product registry](PRODUCT_REGISTRY.md)
- [Data ownership and contracts](DATA_OWNERSHIP.md)
- [Design rules](DESIGN_SYSTEM.md)
- [Identity and auth](IDENTITY_AND_AUTH.md)
- [Agent development rules](AGENTS.md)
