# SVG Studio

브라우저에서 동작하는 SVG 변환·배치·편집 도구 (React + Vite).

## 기능

### 언어
- 7개 언어: 한국어 · English · 日本語 · 简体中文 · Español · Deutsch · Français
- 헤더 오른쪽에서 전환 (선택은 localStorage 에 저장, 첫 방문은 브라우저 언어로 자동 판별)
- 한국어 원문을 키로 쓰는 사전 방식 — 폴백 순서는 **해당 언어 → 영어 → 한국어**
  - `src/i18n-core.js` (사전 로딩·`translate`), `src/i18n.jsx` (React Provider), `src/locales/*.js` (언어별 사전)
  - `'선|stroke'` 처럼 `키|문맥` 형태로 동음이의어를 구분한다 (한국어에선 `|` 앞만 사용)
  - 용어는 Illustrator/Photoshop 각 언어판의 표준 표기를 따른다

### 변환
- 이미지(PNG/JPG/GIF/BMP/WEBP) → SVG 벡터화 (imagetracerjs)
  - 프리셋(기본/사진/로고/흑백) + 색상 수·단순화·잡음 제거 슬라이더로 정교함 조절, 적용 버튼으로 프리뷰 갱신
- 포맷 변환: 모든 이미지(SVG 포함) → PNG/JPG/WEBP/PDF (손실 포맷은 품질 조절)
- 크기 조절: 배율(%) / 가로·세로 기준(비율 유지) / 정확한 크기(박스 맞춤 또는 강제 늘림)
  - PDF는 외부 라이브러리 없이 이미지를 한 페이지로 감싸는 방식(JPEG 압축)
- 픽셀 필터: 도트/레트로 스타일 변환 — 옵션을 바꾸면 미리보기 자동 갱신
  - 픽셀 크기(1~64px), 팔레트(원본 유지/자동 추출/흑백/게임보이/CGA/레트로 8색), 색상 수, 디더링(Floyd–Steinberg)
- 배경 제거: 단색 배경을 투명하게 (자동 감지 또는 색 지정, 허용 오차, 연결된 영역만, 가장자리 부드럽게)
- 테두리선: 불투명 영역을 따라 외곽선 (두께·색상·위치 바깥/가운데/안쪽)
- 배경 제거·테두리선은 **모든 모드(벡터화·포맷 변환·픽셀 필터)에 적용**됩니다
  - 벡터화: 트레이싱 전에 적용 → 배경 없는 SVG (보이지 않는 투명 패스는 자동 제거)
  - 포맷 변환/픽셀: 배경 제거 → 픽셀화 → 테두리선 순으로 조합 (스티커 도트 이미지)
- 결과 SVG 코드 보기/복사

- 미리보기: 원본·결과를 각각 확대/축소 (휠 줌, 드래그 이동, 맞춤/1:1)
  - 맞춤은 작은 결과도 상자에 꽉 차게 키우고, 4배 이상에서는 픽셀을 또렷하게 보여준다

### 배치
- 네 가지 모드: 이미지→SVG 벡터화 / SVG→이미지 / 포맷 변환 / 픽셀 필터
- 배경 제거·테두리선·크기 조절은 모든 모드에서 함께 적용된다
- 여러 파일/폴더 일괄 변환 후 ZIP 다운로드, 샘플 미리보기, 진행 상황 표시

### 편집기 (일러스트레이터 스타일)
- 도구: 선택(V), 노드 편집(A), 앵커 추가(+)/삭제(−), 펜(P), 연필(N), 사각형(R), 원(E), 선(L), 텍스트(T)
- 펜: 클릭=직선, 드래그=곡선, 첫 점 클릭=닫기 / 연필: 자유곡선 자동 스무딩
- 노드 편집: 앵커·베지어 핸들 드래그, 더블클릭으로 앵커 추가·코너/곡선 토글, Del로 삭제
  - 빈 곳 드래그로 앵커 범위 선택 (Shift = 추가/해제 토글)
- 앵커 추가(⊕)/삭제(⊖) 도구: 패스 위를 콕콕 찍어 앵커 추가, 앵커 클릭으로 삭제
- 패스 단순화: 코너는 유지하며 곡선을 재적합해 앵커 수 감소 (허용 오차 조절, 앵커 부분 선택 지원)
- Fill/Stroke, 선형·방사형 그라디언트, 불투명도
- 패스파인더(합치기/빼기/교차/제외 — paper.js)
- 레이어 패널(순서/숨김/잠금/이름), 그룹(Ctrl+G)/해제(Ctrl+Shift+G)
- SVG 불러오기(패스 편집 가능하게 파싱) / SVG·PNG 내보내기 / 코드 편집
- 저장(Ctrl+S) / 다른 이름으로 저장(Ctrl+Shift+S) — 문서 이름을 기억하고, 지원 브라우저에서는
  네이티브 저장 대화상자로 폴더·파일명을 고른다 (미지원 시 이름을 물어본 뒤 다운로드)
- 캔버스 맞춤: 캔버스→내용(내용 크기로 자르기) / 내용→캔버스(비율 유지하며 채우기), 여백 지정
- 실행 취소(Ctrl+Z), 복사/붙여넣기/복제, 휠 줌, 스페이스 팬

## 실행

```bash
npm install
npm run dev     # 개발 서버
npm run build   # 프로덕션 빌드
```

참고: Dropbox 등 동기화 폴더에서의 캐시 잠금을 피하려고 Vite 캐시는 OS 임시 폴더에 둔다 (vite.config.js `cacheDir`).

## 언어 추가하기

1. `src/locales/en.js` 를 복사해 `src/locales/<코드>.js` 를 만들고 값을 번역한다.
   키(한국어 원문)는 그대로 두고 값만 바꾼다. 값의 `{n}`·`{name}` 같은 자리표시자는 반드시 그대로 남긴다.
2. `src/i18n-core.js` 에서 사전을 import 해 `DICTS` 와 `LANGS`(자국어 표기)에 추가하고,
   `detectLang()` 에 브라우저 언어 판별을 한 줄 추가한다.

번역이 빠진 키는 영어로, 영어에도 없으면 한국어로 표시되므로 부분 번역 상태로 두어도 화면이 깨지지 않는다.

## 사용한 오픈소스

이 프로젝트는 아래 오픈소스 라이브러리 덕분에 만들어졌습니다.

| 라이브러리 | 용도 | 라이선스 | 출처 |
|---|---|---|---|
| [React](https://react.dev) | UI 프레임워크 | MIT | Meta Platforms, Inc. |
| [ImageTracer.js](https://github.com/jankovicsandras/imagetracerjs) | 비트맵 → SVG 벡터화 | Unlicense (퍼블릭 도메인) | András Jankovics |
| [Paper.js](http://paperjs.org) | 패스 불리언 연산(패스파인더) | MIT | Jürg Lehni & Jonathan Puckey |
| [svgpath](https://github.com/fontello/svgpath) | SVG 패스 파싱/변환 | MIT | Vitaly Puzrin (fontello) |
| [JSZip](https://stuk.github.io/jszip/) | ZIP 생성 (배치 다운로드) | MIT | Stuart Knightley |
| [FileSaver.js](https://github.com/eligrey/FileSaver.js) | 파일 저장 | MIT | Eli Grey |
| [Vite](https://vite.dev) | 빌드 도구 | MIT | Evan You & Vite 기여자 |

각 라이브러리의 전체 라이선스 문서는 `node_modules/<패키지>/LICENSE` 에서 확인할 수 있습니다.
