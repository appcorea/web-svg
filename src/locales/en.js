// 영어 — 다른 언어의 기준(번역 누락 시 이 값으로 폴백된다)
// 키는 한국어 원문. 'ko|context' 형태는 동음이의어 구분용.
export default {
  // ---- 앱 공통 ----
  '변환': 'Convert',
  '배치': 'Batch',
  '편집기': 'Editor',
  '오픈소스': 'Open source',
  '오픈소스 라이브러리': 'Open source libraries',
  '이 앱은 아래 오픈소스 라이브러리로 만들어졌습니다. 감사합니다!':
    'This app is built on the open source libraries below. Thank you!',
  '라이브러리': 'Library',
  '용도': 'Purpose',
  '라이선스': 'License',
  '닫기': 'Close',
  '언어': 'Language',
  'UI 프레임워크': 'UI framework',
  '비트맵 → SVG 벡터화': 'Bitmap → SVG vectorization',
  '패스 불리언 연산': 'Path boolean operations',
  'SVG 패스 파싱/변환': 'SVG path parsing/transform',
  'ZIP 생성': 'ZIP creation',
  '파일 저장': 'File saving',
  '빌드 도구': 'Build tool',

  // ---- 변환 탭 ----
  '지원하지 않는 파일 형식입니다. (SVG, PNG, JPG, GIF, BMP, WEBP)':
    'Unsupported file type. (SVG, PNG, JPG, GIF, BMP, WEBP)',
  '변환 실패: {msg}': 'Conversion failed: {msg}',
  'SVG 또는 이미지(PNG/JPG 등) 파일을 드래그하거나 클릭해서 선택하세요':
    'Drag an SVG or image (PNG/JPG, …) file here, or click to choose one',
  'SVG로 벡터화': 'Vectorize to SVG',
  '포맷 변환 (PNG/JPG/PDF)': 'Convert format (PNG/JPG/PDF)',
  '픽셀 필터': 'Pixel filter',
  '이미지 → SVG 벡터화 — 슬라이더로 정교함을 조절한 뒤 적용을 누르세요':
    'Image → SVG vectorization — tune the sliders, then press Apply',
  '픽셀 필터 — 옵션을 바꾸면 오른쪽 미리보기가 자동으로 갱신됩니다':
    'Pixel filter — the preview on the right updates as you change options',
  'SVG → PNG/JPG/WEBP/PDF 포맷 변환': 'SVG → PNG/JPG/WEBP/PDF format conversion',
  '이미지 → PNG/JPG/WEBP/PDF 포맷 변환': 'Image → PNG/JPG/WEBP/PDF format conversion',
  '미리보기 생성 중...': 'Generating preview…',
  '변환 중...': 'Converting…',
  '다시 적용': 'Apply again',
  '적용 (변환)': 'Apply (convert)',
  '다운로드': 'Download',
  '코드 숨기기': 'Hide code',
  'SVG 코드 보기': 'View SVG code',
  '코드 복사': 'Copy code',
  '원본': 'Original',
  '원본 ({size})': 'Original ({size})',
  '결과: {name} ({size})': 'Result: {name} ({size})',
  '원본 미리보기': 'Original preview',
  '변환 결과 미리보기': 'Result preview',
  '📄 PDF 생성 완료 — 다운로드로 저장하세요': '📄 PDF ready — press Download to save it',

  // ---- 배치 탭 ----
  '이미지 → SVG': 'Image → SVG',
  '비트맵 이미지(PNG/JPG 등)를 벡터 SVG로 변환':
    'Convert bitmap images (PNG/JPG, …) into vector SVG',
  'SVG → 이미지': 'SVG → Image',
  'SVG를 PNG/JPG/WEBP/PDF로 변환': 'Convert SVG into PNG/JPG/WEBP/PDF',
  '포맷 변환': 'Convert format',
  '이미지(SVG/PNG/JPG/GIF/BMP/WEBP)를 PNG/JPG/WEBP/PDF로 일괄 변환':
    'Batch-convert images (SVG/PNG/JPG/GIF/BMP/WEBP) into PNG/JPG/WEBP/PDF',
  '이미지를 도트/레트로 스타일로 픽셀화해 일괄 변환 (샘플 미리보기로 확인하세요)':
    'Batch-pixelate images into a dot/retro style (check it with the sample preview)',
  '파일 여러 개 선택': 'Select files',
  '폴더 선택': 'Select folder',
  '목록 비우기': 'Clear list',
  '파일을 클릭해 미리보기 샘플로 지정한 뒤, 설정을 조절하고 미리보기로 확인하세요':
    'Click a file to make it the preview sample, then adjust the settings and check the preview',
  '클릭하면 미리보기 샘플로 지정': 'Click to use as the preview sample',
  '대기': 'Pending',
  '처리 중...': 'Processing…',
  '완료': 'Done',
  '실패: {err}': 'Failed: {err}',
  '총 {n}개 · 완료 {done} · 실패 {err}': 'Total {n} · Done {done} · Failed {err}',
  ' · 진행률 {p}%': ' · Progress {p}%',
  '설정 미리보기': 'Preview settings',
  '설정 미리보기 ({name})': 'Preview settings ({name})',
  '전체 변환 후 ZIP 다운로드 ({n}개)': 'Convert all & download ZIP ({n})',
  '원본: {name} ({size})': 'Original: {name} ({size})',
  '📄 PDF — 전체 변환 후 ZIP에서 확인하세요': '📄 PDF — check it in the ZIP after converting all',

  // ---- 옵션: 트레이싱 ----
  '프리셋': 'Preset',
  '색상 수': 'Colors',
  '단순화': 'Simplify',
  '잡음 제거': 'Noise reduction',
  '색상 수↑·단순화↓ = 정교하지만 파일이 커짐 / 색상 수↓·단순화↑ = 단순하고 가벼움':
    'More colors / less simplify = finer but bigger · Fewer colors / more simplify = simpler and lighter',
  '기본': 'Default',
  '사진 (상세)': 'Photo (detailed)',
  '로고 (단순)': 'Logo (simple)',
  '흑백': 'Black & white',

  // ---- 옵션: 배경 제거 ----
  '배경 제거': 'Remove background',
  '단색 배경을 투명하게 (PNG·WEBP에서 유지)':
    'Make a solid background transparent (kept in PNG·WEBP)',
  '대상 색': 'Target color',
  '자동 감지 (가장자리 색)': 'Auto-detect (edge color)',
  '직접 지정': 'Custom color',
  '허용 오차': 'Tolerance',
  '연결된 곳만': 'Contiguous',
  '가장자리에서 이어진 배경만 지움 (안쪽 같은 색은 보존)':
    'Erase only the background connected to the edges (keeps matching colors inside)',
  '가장자리': 'Feather',
  '{n}px 부드럽게': '{n}px',
  '선명하게': 'Hard edge',
  '허용 오차↑ = 비슷한 색까지 제거 / JPG·PDF는 투명을 지원하지 않아 흰색으로 채워집니다':
    'Higher tolerance removes similar colors too · JPG·PDF have no transparency, so it fills with white',

  // ---- 옵션: 테두리선 ----
  '테두리선': 'Outline',
  '불투명 영역을 따라 외곽선을 그립니다': 'Draws an outline along the opaque area',
  '두께': 'Width',
  '색상': 'Color',
  '위치': 'Position',
  '바깥': 'Outside',
  '가운데': 'Center',
  '안쪽': 'Inside',
  '배경 제거와 함께 쓰면 스티커 외곽선이 됩니다. 투명한 곳이 없는 이미지는 "안쪽"으로 액자 테두리를 만들 수 있습니다.':
    'Combine it with background removal for a sticker outline. For images with no transparency, "Inside" makes a frame border.',

  // ---- 옵션: 픽셀 ----
  '픽셀 크기': 'Pixel size',
  '팔레트': 'Palette',
  '디더링': 'Dithering',
  '색을 섞어 그라데이션을 살립니다 (Floyd–Steinberg)':
    'Mixes colors to keep gradients alive (Floyd–Steinberg)',
  '픽셀 크기↑ = 굵은 도트 / 팔레트·색상 수↓ = 레트로 게임 느낌':
    'Bigger pixel size = chunkier dots · Fewer palette colors = retro game look',
  '원본 색상 유지': 'Keep original colors',
  '자동 추출 (색상 수 지정)': 'Adaptive (from image)',
  '게임보이 (4색)': 'Game Boy (4 colors)',
  'CGA (4색)': 'CGA (4 colors)',
  '레트로 8색': 'Retro 8 colors',

  // ---- 옵션: 출력 ----
  '출력 형식': 'Output format',
  '크기': 'Size',
  '배율 (%)': 'Scale (%)',
  '가로 기준 — 비율 유지': 'Fit width — keep aspect ratio',
  '세로 기준 — 비율 유지': 'Fit height — keep aspect ratio',
  '정확한 크기 지정': 'Exact size',
  '배율': 'Scale',
  '가로': 'Width',
  '세로': 'Height',
  'px (세로는 비율에 맞게 자동)': 'px (height follows the aspect ratio)',
  'px (가로는 비율에 맞게 자동)': 'px (width follows the aspect ratio)',
  '비율 유지': 'Keep aspect ratio',
  '지정 크기 안에 맞춤 (빈 공간 없이)': 'Fit inside the given size',
  '비율 무시하고 늘림': 'Stretch to fit (ignore aspect ratio)',
  '품질': 'Quality',
  'PDF는 이미지를 한 페이지에 담습니다 (JPEG 압축).':
    'PDF places the image on a single page (JPEG compression).',

  // ---- 미리보기 상자 ----
  '축소': 'Zoom out',
  '확대': 'Zoom in',
  '맞춤': 'Fit',
  '상자에 맞추기': 'Fit to the box',
  '원본 크기 (100%)': 'Actual size (100%)',
  '휠=확대/축소, 드래그=이동': 'Wheel = zoom, drag = pan',

  // ---- 편집기: 도구 ----
  '선택': 'Select',
  '노드(앵커) 편집': 'Edit nodes (anchors)',
  '앵커 추가 — 패스 위 클릭': 'Add anchor — click on the path',
  '앵커 삭제 — 앵커 클릭': 'Delete anchor — click an anchor',
  '펜': 'Pen',
  '연필(자유곡선)': 'Pencil (freehand)',
  '사각형': 'Rectangle',
  '원': 'Ellipse',
  '선': 'Line',
  '선|stroke': 'Stroke', // 속성 패널의 획 (도구 '선'=Line 과 구분)
  '텍스트': 'Text',
  '패스': 'Path',
  '이미지': 'Image',
  '{label} ({key})': '{label} ({key})',
  '도형: {label} ({key}) — 다른 도형은 마우스 올려 선택':
    'Shape: {label} ({key}) — hover to pick another',

  // ---- 편집기: 파일/툴바 ----
  '파일 ▾': 'File ▾',
  '새 문서': 'New',
  '불러오기 (SVG/이미지)': 'Open (SVG/image)',
  'SVG 저장 (Ctrl+S)': 'Save SVG (Ctrl+S)',
  '다른 이름으로 저장 (Ctrl+Shift+S)': 'Save as… (Ctrl+Shift+S)',
  'PNG 내보내기': 'Export PNG',
  '다른 이름으로 PNG 내보내기': 'Export PNG as…',
  '문서 이름 — 저장할 파일 이름입니다': 'Document name — used as the file name when saving',
  '코드': 'Code',
  '실행 취소 (Ctrl+Z)': 'Undo (Ctrl+Z)',
  '다시 실행 (Ctrl+Y)': 'Redo (Ctrl+Y)',
  '캔버스': 'Canvas',
  '캔버스→내용': 'Canvas → content',
  '내용→캔버스': 'Content → canvas',
  '캔버스 크기를 내용 경계 + 여백에 맞게 잘라냅니다':
    'Crops the canvas to the content bounds plus the margin',
  '내용을 비율 유지하며 캔버스 안에 여백을 두고 꽉 차게 키우거나 줄입니다':
    'Scales the content to fill the canvas (minus the margin), keeping its ratio',
  '여백': 'Margin',
  '맞춤 시 남길 여백 (px)': 'Margin to keep when fitting (px)',
  '패널 접기': 'Collapse panel',
  '패널 펼치기': 'Expand panel',
  'SVG 코드': 'SVG code',
  '복사': 'Copy',
  '적용 (문서 교체)': 'Apply (replace document)',
  '무제': 'Untitled',
  '파일 이름': 'File name',

  // ---- 편집기: 상태 메시지 ----
  '그룹 생성 ({n}개)': 'Group created ({n})',
  '그룹 해제': 'Ungrouped',
  '패스로 변환 완료 — 노드(A) 툴로 편집하세요':
    'Converted to a path — edit it with the Node (A) tool',
  '패스파인더 연산 실패': 'Pathfinder operation failed',
  '새 레이어 추가 — 도형을 그리거나 속성에서 수정하세요':
    'Layer added — draw a shape or edit it in Properties',
  '새 문서를 시작했습니다': 'Started a new document',
  '새 문서를 만들까요? 현재 작업 내용이 지워집니다. (Ctrl+Z로 되돌릴 수 있어요)':
    'Start a new document? The current work will be cleared. (Ctrl+Z can undo it)',
  'SVG 불러오기: 도형 {n}개': 'SVG loaded: {n} shapes',
  '불러오기 실패: {msg}': 'Open failed: {msg}',
  'PNG 내보내기 실패: {msg}': 'PNG export failed: {msg}',
  '저장 완료: {name}': 'Saved: {name}',
  '저장 대화상자를 열 수 없어 다운로드로 저장합니다: {msg}':
    'Could not open the save dialog, downloading instead: {msg}',
  '맞출 내용이 없습니다': 'There is nothing to fit',
  '캔버스를 내용에 맞춤: {w}×{h} (여백 {m}px)':
    'Canvas fitted to the content: {w}×{h} (margin {m}px)',
  '내용을 캔버스에 맞춤: ×{k} (여백 {m}px)': 'Content fitted to the canvas: ×{k} (margin {m}px)',
  '단순화: 앵커 {before}개 → {after}개 (허용 오차 {tol}px)':
    'Simplified: {before} → {after} anchors (tolerance {tol}px)',
  '단순화: 줄일 앵커가 없습니다 ({n}개) — 허용 오차를 키워보세요':
    'Simplify: no anchors to remove ({n}) — try a larger tolerance',
  '코드 복사됨': 'Code copied',
  '노드 편집은 패스만 가능합니다 — 우측 패널의 "패스로 변환"을 사용하세요':
    'Node editing works on paths only — use "Convert to path" in the right panel',
  '앵커 편집은 패스만 가능합니다 — 우측 패널의 "패스로 변환"을 사용하세요':
    'Anchor editing works on paths only — use "Convert to path" in the right panel',

  // ---- 편집기: 캔버스 힌트 ----
  'V 선택 — 드래그로 이동, 핸들로 크기/회전, 더블클릭=노드 편집, Shift=다중선택':
    'V Select — drag to move, handles to scale/rotate, double-click to edit nodes, Shift to multi-select',
  'A 노드 — 앵커/핸들 드래그, 빈 곳 드래그=범위 선택(Shift=추가/해제 토글), 더블클릭: 세그먼트=앵커 추가·앵커=코너/곡선 토글, Del=삭제':
    'A Node — drag anchors/handles, drag empty space to box-select (Shift toggles), double-click a segment to add an anchor or an anchor to toggle corner/smooth, Del to delete',
  '⊕ 앵커 추가 — 패스 윤곽선을 클릭하면 그 지점에 앵커가 추가됩니다':
    '⊕ Add anchor — click the path outline to insert an anchor there',
  '⊖ 앵커 삭제 — 앵커를 클릭하면 삭제됩니다': '⊖ Delete anchor — click an anchor to remove it',
  'P 펜 — 클릭=직선, 드래그=곡선, 첫 점 클릭=닫기, Enter=완료, Esc=취소':
    'P Pen — click for a line, drag for a curve, click the first point to close, Enter to finish, Esc to cancel',
  'N 연필 — 드래그로 자유곡선, 시작점 근처(초록 원 표시)에서 놓으면 닫힌 패스':
    'N Pencil — drag to draw freehand; release near the start point (green circle) to close the path',
  'R 사각형 — 드래그로 그리기 (Shift=정사각형)': 'R Rectangle — drag to draw (Shift for a square)',
  'E 원 — 드래그로 그리기 (Shift=정원)': 'E Ellipse — drag to draw (Shift for a circle)',
  'L 선 — 드래그로 그리기 (Shift=45° 스냅)': 'L Line — drag to draw (Shift snaps to 45°)',
  'T 텍스트 — 캔버스를 클릭해 추가, 우측 패널에서 내용 수정':
    'T Text — click the canvas to add it, edit the content in the right panel',

  // ---- 편집기: 속성 패널 ----
  '컬러': 'Color',
  '속성': 'Properties',
  '속성 ({n}개 선택)': 'Properties ({n} selected)',
  '속성 — {name}': 'Properties — {name}',
  '선택된 도형이 없습니다': 'No shape selected',
  '전체 선택': 'Select all',
  '칠': 'Fill',
  '없음': 'None',
  '단색': 'Solid',
  '선형 그라디언트': 'Linear gradient',
  '방사형 그라디언트': 'Radial gradient',
  '+ 스톱 추가': '+ Add stop',
  '각도': 'Angle',
  '불투명': 'Opacity',
  '최근': 'Recent',
  '클릭=칠, Shift+클릭=선': 'Click = fill, Shift+click = stroke',
  '{c} — 클릭=칠, Shift+클릭=선': '{c} — click = fill, Shift+click = stroke',
  '회전': 'Rotation',
  '모서리': 'Radius',
  '내용': 'Text',
  '보통': 'Regular',
  '굵게': 'Bold',
  '글꼴': 'Font',
  '패스파인더': 'Pathfinder',
  '합치기': 'Unite',
  '빼기': 'Subtract',
  '교차': 'Intersect',
  '제외': 'Exclude',
  '원본에서 벗어나도 되는 최대 거리 — 클수록 앵커가 많이 줄어듭니다':
    'Maximum allowed deviation from the original — larger values remove more anchors',
  '코너는 유지하고 곡선을 다시 적합해 앵커 수를 줄입니다':
    'Keeps corners and refits the curves to reduce the anchor count',
  '패스 단순화': 'Simplify path',
  '선택 앵커 단순화 ({n}개)': 'Simplify selected anchors ({n})',
  '패스로 변환': 'Convert to path',
  '그룹 (Ctrl+G)': 'Group (Ctrl+G)',
  '복제 (Ctrl+D)': 'Duplicate (Ctrl+D)',
  '삭제 (Del)': 'Delete (Del)',

  // ---- 편집기: 레이어 패널 ----
  '{name} 복사': '{name} copy',
  '레이어 ({n})': 'Layers ({n})',
  '숨기기': 'Hide',
  '보이기': 'Show',
  '잠금': 'Lock',
  '잠금 해제': 'Unlock',
  '위로': 'Move up',
  '아래로': 'Move down',
  '도형이 없습니다': 'No shapes',
  '새 레이어 추가 (선택 위에 기본 사각형)': 'Add a layer (a rectangle above the selection)',
  '＋ 새': '＋ New',
  '선택 레이어 복제 (같은 위치, 바로 위)': 'Duplicate the selected layers (right above them)',
  '⧉ 복제': '⧉ Duplicate',
  '선택 레이어 삭제': 'Delete the selected layers',
  '🗑 삭제': '🗑 Delete',
}
