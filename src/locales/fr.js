// Français — terminologie d'après Illustrator / Photoshop (version française)
export default {
  // ---- Général ----
  '변환': 'Convertir',
  '배치': 'Par lot',
  '편집기': 'Éditeur',
  '오픈소스': 'Open source',
  '오픈소스 라이브러리': 'Bibliothèques open source',
  '이 앱은 아래 오픈소스 라이브러리로 만들어졌습니다. 감사합니다!':
    'Cette application repose sur les bibliothèques open source ci-dessous. Merci !',
  '라이브러리': 'Bibliothèque',
  '용도': 'Usage',
  '라이선스': 'Licence',
  '닫기': 'Fermer',
  '언어': 'Langue',
  'UI 프레임워크': 'Framework d’interface',
  '비트맵 → SVG 벡터화': 'Vectorisation bitmap → SVG',
  '패스 불리언 연산': 'Opérations booléennes sur les tracés',
  'SVG 패스 파싱/변환': 'Analyse et transformation des tracés SVG',
  'ZIP 생성': 'Création de ZIP',
  '파일 저장': 'Enregistrement de fichiers',
  '빌드 도구': 'Outil de build',

  // ---- Convertir ----
  '지원하지 않는 파일 형식입니다. (SVG, PNG, JPG, GIF, BMP, WEBP)':
    'Format de fichier non pris en charge. (SVG, PNG, JPG, GIF, BMP, WEBP)',
  '변환 실패: {msg}': 'Échec de la conversion : {msg}',
  'SVG 또는 이미지(PNG/JPG 등) 파일을 드래그하거나 클릭해서 선택하세요':
    'Glissez un fichier SVG ou image (PNG/JPG, …) ici, ou cliquez pour le choisir',
  'SVG로 벡터화': 'Vectoriser en SVG',
  '포맷 변환 (PNG/JPG/PDF)': 'Convertir le format (PNG/JPG/PDF)',
  '픽셀 필터': 'Filtre pixel',
  '이미지 → SVG 벡터화 — 슬라이더로 정교함을 조절한 뒤 적용을 누르세요':
    'Image → vectorisation SVG : réglez les curseurs puis cliquez sur Appliquer',
  '픽셀 필터 — 옵션을 바꾸면 오른쪽 미리보기가 자동으로 갱신됩니다':
    'Filtre pixel : l’aperçu de droite se met à jour automatiquement quand vous changez les options',
  'SVG → PNG/JPG/WEBP/PDF 포맷 변환': 'Conversion SVG → PNG/JPG/WEBP/PDF',
  '이미지 → PNG/JPG/WEBP/PDF 포맷 변환': 'Conversion image → PNG/JPG/WEBP/PDF',
  '미리보기 생성 중...': 'Génération de l’aperçu…',
  '변환 중...': 'Conversion…',
  '다시 적용': 'Appliquer à nouveau',
  '적용 (변환)': 'Appliquer (convertir)',
  '다운로드': 'Télécharger',
  '코드 숨기기': 'Masquer le code',
  'SVG 코드 보기': 'Afficher le code SVG',
  '코드 복사': 'Copier le code',
  '원본': 'Original',
  '원본 ({size})': 'Original ({size})',
  '결과: {name} ({size})': 'Résultat : {name} ({size})',
  '원본 미리보기': 'Aperçu de l’original',
  '변환 결과 미리보기': 'Aperçu du résultat',
  '📄 PDF 생성 완료 — 다운로드로 저장하세요': '📄 PDF prêt — cliquez sur Télécharger pour l’enregistrer',

  // ---- Par lot ----
  '이미지 → SVG': 'Image → SVG',
  '비트맵 이미지(PNG/JPG 등)를 벡터 SVG로 변환':
    'Convertit des images bitmap (PNG/JPG, …) en SVG vectoriel',
  'SVG → 이미지': 'SVG → Image',
  'SVG를 PNG/JPG/WEBP/PDF로 변환': 'Convertit un SVG en PNG/JPG/WEBP/PDF',
  '포맷 변환': 'Convertir le format',
  '이미지(SVG/PNG/JPG/GIF/BMP/WEBP)를 PNG/JPG/WEBP/PDF로 일괄 변환':
    'Convertit par lot des images (SVG/PNG/JPG/GIF/BMP/WEBP) en PNG/JPG/WEBP/PDF',
  '이미지를 도트/레트로 스타일로 픽셀화해 일괄 변환 (샘플 미리보기로 확인하세요)':
    'Pixellise des images par lot dans un style rétro (vérifiez avec l’aperçu de l’échantillon)',
  '파일 여러 개 선택': 'Sélectionner des fichiers',
  '폴더 선택': 'Sélectionner un dossier',
  '목록 비우기': 'Vider la liste',
  '파일을 클릭해 미리보기 샘플로 지정한 뒤, 설정을 조절하고 미리보기로 확인하세요':
    'Cliquez sur un fichier pour en faire l’échantillon d’aperçu, puis ajustez les réglages et vérifiez l’aperçu',
  '클릭하면 미리보기 샘플로 지정': 'Cliquez pour l’utiliser comme échantillon d’aperçu',
  '대기': 'En attente',
  '처리 중...': 'Traitement…',
  '완료': 'Terminé',
  '실패: {err}': 'Échec : {err}',
  '총 {n}개 · 완료 {done} · 실패 {err}': 'Total {n} · Terminés {done} · Échecs {err}',
  ' · 진행률 {p}%': ' · Progression {p} %',
  '설정 미리보기': 'Aperçu des réglages',
  '설정 미리보기 ({name})': 'Aperçu des réglages ({name})',
  '전체 변환 후 ZIP 다운로드 ({n}개)': 'Tout convertir et télécharger le ZIP ({n})',
  '원본: {name} ({size})': 'Original : {name} ({size})',
  '📄 PDF — 전체 변환 후 ZIP에서 확인하세요': '📄 PDF — à consulter dans le ZIP après la conversion',

  // ---- Options : vectorisation ----
  '프리셋': 'Préréglage',
  '색상 수': 'Couleurs',
  '단순화': 'Simplifier',
  '잡음 제거': 'Réduction du bruit',
  '색상 수↑·단순화↓ = 정교하지만 파일이 커짐 / 색상 수↓·단순화↑ = 단순하고 가벼움':
    'Plus de couleurs / moins de simplification = plus fin mais plus lourd · Moins de couleurs / plus de simplification = plus simple et plus léger',
  '기본': 'Par défaut',
  '사진 (상세)': 'Photo (détaillé)',
  '로고 (단순)': 'Logo (simple)',
  '흑백': 'Noir et blanc',

  // ---- Options : arrière-plan ----
  '배경 제거': 'Supprimer l’arrière-plan',
  '단색 배경을 투명하게 (PNG·WEBP에서 유지)':
    'Rend transparent un arrière-plan uni (conservé en PNG et WEBP)',
  '대상 색': 'Couleur cible',
  '자동 감지 (가장자리 색)': 'Détection auto (couleur des bords)',
  '직접 지정': 'Couleur personnalisée',
  '허용 오차': 'Tolérance',
  '연결된 곳만': 'Pixels contigus',
  '가장자리에서 이어진 배경만 지움 (안쪽 같은 색은 보존)':
    'N’efface que l’arrière-plan relié aux bords (conserve les mêmes couleurs à l’intérieur)',
  '가장자리': 'Contour progressif',
  '{n}px 부드럽게': '{n} px',
  '선명하게': 'Aucun',
  '허용 오차↑ = 비슷한 색까지 제거 / JPG·PDF는 투명을 지원하지 않아 흰색으로 채워집니다':
    'Une tolérance élevée supprime aussi les couleurs proches · JPG et PDF ne gèrent pas la transparence et sont remplis en blanc',

  // ---- Options : contour ----
  '테두리선': 'Contour',
  '불투명 영역을 따라 외곽선을 그립니다': 'Trace un contour le long de la zone opaque',
  '두께': 'Épaisseur',
  '색상': 'Couleur',
  '위치': 'Position',
  '바깥': 'Extérieur',
  '가운데': 'Centre',
  '안쪽': 'Intérieur',
  '배경 제거와 함께 쓰면 스티커 외곽선이 됩니다. 투명한 곳이 없는 이미지는 "안쪽"으로 액자 테두리를 만들 수 있습니다.':
    'Combiné à « Supprimer l’arrière-plan », cela donne un contour de sticker. Pour une image sans transparence, « Intérieur » crée un cadre.',

  // ---- Options : pixel ----
  '픽셀 크기': 'Taille du pixel',
  '팔레트': 'Palette',
  '디더링': 'Tramage',
  '색을 섞어 그라데이션을 살립니다 (Floyd–Steinberg)':
    'Mélange les couleurs pour préserver les dégradés (Floyd–Steinberg)',
  '픽셀 크기↑ = 굵은 도트 / 팔레트·색상 수↓ = 레트로 게임 느낌':
    'Pixels plus gros = points plus grossiers · Moins de couleurs = look de jeu rétro',
  '원본 색상 유지': 'Conserver les couleurs d’origine',
  '자동 추출 (색상 수 지정)': 'Adaptative (d’après l’image)',
  '게임보이 (4색)': 'Game Boy (4 couleurs)',
  'CGA (4색)': 'CGA (4 couleurs)',
  '레트로 8색': 'Rétro 8 couleurs',

  // ---- Options : sortie ----
  '출력 형식': 'Format de sortie',
  '크기': 'Taille',
  '배율 (%)': 'Échelle (%)',
  '가로 기준 — 비율 유지': 'Selon la largeur — conserver les proportions',
  '세로 기준 — 비율 유지': 'Selon la hauteur — conserver les proportions',
  '정확한 크기 지정': 'Taille exacte',
  '배율': 'Échelle',
  '가로': 'Largeur',
  '세로': 'Hauteur',
  'px (세로는 비율에 맞게 자동)': 'px (la hauteur suit les proportions)',
  'px (가로는 비율에 맞게 자동)': 'px (la largeur suit les proportions)',
  '비율 유지': 'Conserver les proportions',
  '지정 크기 안에 맞춤 (빈 공간 없이)': 'Ajuster dans la taille indiquée',
  '비율 무시하고 늘림': 'Étirer (ignorer les proportions)',
  '품질': 'Qualité',
  'PDF는 이미지를 한 페이지에 담습니다 (JPEG 압축).':
    'Le PDF place l’image sur une seule page (compression JPEG).',

  // ---- Aperçu ----
  '축소': 'Zoom arrière',
  '확대': 'Zoom avant',
  '맞춤': 'Ajuster',
  '상자에 맞추기': 'Ajuster au cadre',
  '원본 크기 (100%)': 'Taille réelle (100 %)',
  '휠=확대/축소, 드래그=이동': 'Molette = zoom, glisser = déplacer',

  // ---- Éditeur : outils ----
  '선택': 'Sélection',
  '노드(앵커) 편집': 'Modifier les nœuds (points d’ancrage)',
  '앵커 추가 — 패스 위 클릭': 'Ajouter un point d’ancrage — cliquez sur le tracé',
  '앵커 삭제 — 앵커 클릭': 'Supprimer un point d’ancrage — cliquez sur un point',
  '펜': 'Plume',
  '연필(자유곡선)': 'Crayon (main levée)',
  '사각형': 'Rectangle',
  '원': 'Ellipse',
  '선': 'Ligne',
  '선|stroke': 'Contour',
  '텍스트': 'Texte',
  '패스': 'Tracé',
  '이미지': 'Image',
  '{label} ({key})': '{label} ({key})',
  '도형: {label} ({key}) — 다른 도형은 마우스 올려 선택':
    'Forme : {label} ({key}) — survolez pour en choisir une autre',

  // ---- Éditeur : fichier/barre d’outils ----
  '파일 ▾': 'Fichier ▾',
  '새 문서': 'Nouveau',
  '불러오기 (SVG/이미지)': 'Ouvrir (SVG/image)',
  'SVG 저장 (Ctrl+S)': 'Enregistrer le SVG (Ctrl+S)',
  '다른 이름으로 저장 (Ctrl+Shift+S)': 'Enregistrer sous… (Ctrl+Maj+S)',
  'PNG 내보내기': 'Exporter en PNG',
  '다른 이름으로 PNG 내보내기': 'Exporter en PNG sous…',
  '문서 이름 — 저장할 파일 이름입니다': 'Nom du document — utilisé comme nom de fichier à l’enregistrement',
  '코드': 'Code',
  '실행 취소 (Ctrl+Z)': 'Annuler (Ctrl+Z)',
  '다시 실행 (Ctrl+Y)': 'Rétablir (Ctrl+Y)',
  '캔버스': 'Plan de travail',
  '캔버스→내용': 'Plan de travail → contenu',
  '내용→캔버스': 'Contenu → plan de travail',
  '캔버스 크기를 내용 경계 + 여백에 맞게 잘라냅니다':
    'Rogne le plan de travail aux limites du contenu, plus la marge',
  '내용을 비율 유지하며 캔버스 안에 여백을 두고 꽉 차게 키우거나 줄입니다':
    'Met le contenu à l’échelle pour remplir le plan de travail (marge déduite), en conservant ses proportions',
  '여백': 'Marge',
  '맞춤 시 남길 여백 (px)': 'Marge à conserver lors de l’ajustement (px)',
  '패널 접기': 'Réduire le panneau',
  '패널 펼치기': 'Développer le panneau',
  'SVG 코드': 'Code SVG',
  '복사': 'Copier',
  '적용 (문서 교체)': 'Appliquer (remplacer le document)',
  '무제': 'Sans titre',
  '파일 이름': 'Nom du fichier',

  // ---- Éditeur : messages ----
  '그룹 생성 ({n}개)': 'Groupe créé ({n})',
  '그룹 해제': 'Groupe dissocié',
  '패스로 변환 완료 — 노드(A) 툴로 편집하세요':
    'Converti en tracé — modifiez-le avec l’outil Nœud (A)',
  '패스파인더 연산 실패': 'Échec de l’opération Pathfinder',
  '새 레이어 추가 — 도형을 그리거나 속성에서 수정하세요':
    'Calque ajouté — dessinez une forme ou modifiez-la dans les propriétés',
  '새 문서를 시작했습니다': 'Nouveau document créé',
  '새 문서를 만들까요? 현재 작업 내용이 지워집니다. (Ctrl+Z로 되돌릴 수 있어요)':
    'Créer un nouveau document ? Le travail en cours sera effacé. (Ctrl+Z permet d’annuler)',
  'SVG 불러오기: 도형 {n}개': 'SVG chargé : {n} formes',
  '불러오기 실패: {msg}': 'Échec de l’ouverture : {msg}',
  'PNG 내보내기 실패: {msg}': 'Échec de l’export PNG : {msg}',
  '저장 완료: {name}': 'Enregistré : {name}',
  '저장 대화상자를 열 수 없어 다운로드로 저장합니다: {msg}':
    'Impossible d’ouvrir la boîte de dialogue d’enregistrement, téléchargement à la place : {msg}',
  '맞출 내용이 없습니다': 'Aucun contenu à ajuster',
  '캔버스를 내용에 맞춤: {w}×{h} (여백 {m}px)':
    'Plan de travail ajusté au contenu : {w}×{h} (marge {m} px)',
  '내용을 캔버스에 맞춤: ×{k} (여백 {m}px)': 'Contenu ajusté au plan de travail : ×{k} (marge {m} px)',
  '단순화: 앵커 {before}개 → {after}개 (허용 오차 {tol}px)':
    'Simplifié : {before} → {after} points d’ancrage (tolérance {tol} px)',
  '단순화: 줄일 앵커가 없습니다 ({n}개) — 허용 오차를 키워보세요':
    'Simplification : aucun point d’ancrage à retirer ({n}) — essayez une tolérance plus élevée',
  '코드 복사됨': 'Code copié',
  '노드 편집은 패스만 가능합니다 — 우측 패널의 "패스로 변환"을 사용하세요':
    'La modification des nœuds ne fonctionne que sur les tracés — utilisez « Convertir en tracé » dans le panneau de droite',
  '앵커 편집은 패스만 가능합니다 — 우측 패널의 "패스로 변환"을 사용하세요':
    'La modification des points d’ancrage ne fonctionne que sur les tracés — utilisez « Convertir en tracé » dans le panneau de droite',

  // ---- Éditeur : aides ----
  'V 선택 — 드래그로 이동, 핸들로 크기/회전, 더블클릭=노드 편집, Shift=다중선택':
    'V Sélection — glissez pour déplacer, les poignées pour redimensionner/pivoter, double-clic pour modifier les nœuds, Maj pour la sélection multiple',
  'A 노드 — 앵커/핸들 드래그, 빈 곳 드래그=범위 선택(Shift=추가/해제 토글), 더블클릭: 세그먼트=앵커 추가·앵커=코너/곡선 토글, Del=삭제':
    'A Nœud — glissez les points ou les poignées, glissez dans le vide pour une sélection par cadre (Maj bascule), double-clic sur un segment ajoute un point, sur un point bascule sommet/lissé, Suppr efface',
  '⊕ 앵커 추가 — 패스 윤곽선을 클릭하면 그 지점에 앵커가 추가됩니다':
    '⊕ Ajouter un point d’ancrage — cliquez sur le contour du tracé pour en insérer un à cet endroit',
  '⊖ 앵커 삭제 — 앵커를 클릭하면 삭제됩니다': '⊖ Supprimer un point d’ancrage — cliquez dessus pour le retirer',
  'P 펜 — 클릭=직선, 드래그=곡선, 첫 점 클릭=닫기, Enter=완료, Esc=취소':
    'P Plume — clic pour une droite, glisser pour une courbe, clic sur le premier point pour fermer, Entrée pour terminer, Échap pour annuler',
  'N 연필 — 드래그로 자유곡선, 시작점 근처(초록 원 표시)에서 놓으면 닫힌 패스':
    'N Crayon — dessinez à main levée ; relâchez près du point de départ (cercle vert) pour fermer le tracé',
  'R 사각형 — 드래그로 그리기 (Shift=정사각형)': 'R Rectangle — glissez pour dessiner (Maj pour un carré)',
  'E 원 — 드래그로 그리기 (Shift=정원)': 'E Ellipse — glissez pour dessiner (Maj pour un cercle)',
  'L 선 — 드래그로 그리기 (Shift=45° 스냅)': 'L Ligne — glissez pour dessiner (Maj magnétise à 45°)',
  'T 텍스트 — 캔버스를 클릭해 추가, 우측 패널에서 내용 수정':
    'T Texte — cliquez sur le plan de travail pour l’ajouter, modifiez le contenu dans le panneau de droite',

  // ---- Éditeur : propriétés ----
  '컬러': 'Couleur',
  '속성': 'Propriétés',
  '속성 ({n}개 선택)': 'Propriétés ({n} sélectionnés)',
  '속성 — {name}': 'Propriétés — {name}',
  '선택된 도형이 없습니다': 'Aucune forme sélectionnée',
  '전체 선택': 'Tout sélectionner',
  '칠': 'Fond',
  '없음': 'Aucun',
  '단색': 'Couleur unie',
  '선형 그라디언트': 'Dégradé linéaire',
  '방사형 그라디언트': 'Dégradé radial',
  '+ 스톱 추가': '+ Ajouter une étape',
  '각도': 'Angle',
  '불투명': 'Opacité',
  '최근': 'Récents',
  '클릭=칠, Shift+클릭=선': 'Clic = fond, Maj+clic = contour',
  '{c} — 클릭=칠, Shift+클릭=선': '{c} — clic = fond, Maj+clic = contour',
  '회전': 'Rotation',
  '모서리': 'Rayon',
  '내용': 'Texte',
  '보통': 'Normal',
  '굵게': 'Gras',
  '글꼴': 'Police',
  '패스파인더': 'Pathfinder',
  '합치기': 'Réunion',
  '빼기': 'Soustraction',
  '교차': 'Intersection',
  '제외': 'Exclusion',
  '원본에서 벗어나도 되는 최대 거리 — 클수록 앵커가 많이 줄어듭니다':
    'Écart maximal autorisé par rapport à l’original — plus il est grand, plus de points sont supprimés',
  '코너는 유지하고 곡선을 다시 적합해 앵커 수를 줄입니다':
    'Conserve les sommets et réajuste les courbes pour réduire le nombre de points d’ancrage',
  '패스 단순화': 'Simplifier le tracé',
  '선택 앵커 단순화 ({n}개)': 'Simplifier les points sélectionnés ({n})',
  '패스로 변환': 'Convertir en tracé',
  '그룹 (Ctrl+G)': 'Grouper (Ctrl+G)',
  '복제 (Ctrl+D)': 'Dupliquer (Ctrl+D)',
  '삭제 (Del)': 'Supprimer (Suppr)',

  // ---- Éditeur : calques ----
  '{name} 복사': '{name} copie',
  '레이어 ({n})': 'Calques ({n})',
  '숨기기': 'Masquer',
  '보이기': 'Afficher',
  '잠금': 'Verrouiller',
  '잠금 해제': 'Déverrouiller',
  '위로': 'Monter',
  '아래로': 'Descendre',
  '도형이 없습니다': 'Aucune forme',
  '새 레이어 추가 (선택 위에 기본 사각형)': 'Ajouter un calque (un rectangle au-dessus de la sélection)',
  '＋ 새': '＋ Nouveau',
  '선택 레이어 복제 (같은 위치, 바로 위)': 'Dupliquer les calques sélectionnés (juste au-dessus)',
  '⧉ 복제': '⧉ Dupliquer',
  '선택 레이어 삭제': 'Supprimer les calques sélectionnés',
  '🗑 삭제': '🗑 Supprimer',
}
