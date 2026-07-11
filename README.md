# SVG Studio

브라우저에서 동작하는 SVG 변환·배치·편집 도구 (React + Vite).

## 기능

### 변환
- 이미지(PNG/JPG/GIF/BMP/WEBP) → SVG 벡터화 (imagetracerjs)
  - 프리셋(기본/사진/로고/흑백) + 색상 수·단순화·잡음 제거 슬라이더로 정교함 조절, 적용 버튼으로 프리뷰 갱신
- 포맷 변환: 모든 이미지(SVG 포함) → PNG/JPG/WEBP/PDF (손실 포맷은 품질 조절)
- 크기 조절: 배율(%) / 가로·세로 기준(비율 유지) / 정확한 크기(박스 맞춤 또는 강제 늘림)
  - PDF는 외부 라이브러리 없이 이미지를 한 페이지로 감싸는 방식(JPEG 압축)
- 결과 SVG 코드 보기/복사

### 배치
- 세 가지 모드: 이미지→SVG 벡터화 / SVG→이미지 / 포맷 변환(모든 이미지 → PNG/JPG/WEBP/PDF)
- 여러 파일/폴더 일괄 변환 후 ZIP 다운로드, 샘플 미리보기, 진행 상황 표시

### 편집기 (일러스트레이터 스타일)
- 도구: 선택(V), 노드 편집(A), 앵커 추가(+)/삭제(−), 펜(P), 연필(N), 사각형(R), 원(E), 선(L), 텍스트(T)
- 펜: 클릭=직선, 드래그=곡선, 첫 점 클릭=닫기 / 연필: 자유곡선 자동 스무딩
- 노드 편집: 앵커·베지어 핸들 드래그, 더블클릭으로 앵커 추가·코너/곡선 토글, Del로 삭제
- 앵커 추가(⊕)/삭제(⊖) 도구: 패스 위를 콕콕 찍어 앵커 추가, 앵커 클릭으로 삭제
- 패스 단순화: 코너는 유지하며 곡선을 재적합해 앵커 수 감소 (허용 오차 조절, 앵커 부분 선택 지원)
- Fill/Stroke, 선형·방사형 그라디언트, 불투명도
- 패스파인더(합치기/빼기/교차/제외 — paper.js)
- 레이어 패널(순서/숨김/잠금/이름), 그룹(Ctrl+G)/해제(Ctrl+Shift+G)
- SVG 불러오기(패스 편집 가능하게 파싱) / SVG·PNG 내보내기 / 코드 편집
- 실행 취소(Ctrl+Z), 복사/붙여넣기/복제, 휠 줌, 스페이스 팬

## 실행

```bash
npm install
npm run dev     # 개발 서버
npm run build   # 프로덕션 빌드
```

참고: Dropbox 등 동기화 폴더에서의 캐시 잠금을 피하려고 Vite 캐시는 OS 임시 폴더에 둔다 (vite.config.js `cacheDir`).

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
