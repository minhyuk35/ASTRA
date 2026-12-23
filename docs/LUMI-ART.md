# 루미 캐릭터 아트 v2

제작: 2026-10-28. ImageGen 스킬의 내장 `image_gen` 도구를 사용했다. 별도 이미지 API 스크립트나 사용자 API 키로 이미지를 생성하지 않았다.

## 저장된 원화

| 단계 | 프로젝트 파일 |
|---|---|
| 별의 알 | `public/pets/lumi/lumi-egg-v2.png` |
| 아기 루미 | `public/pets/lumi/lumi-cub-v2.png` |
| 초승달 루미 | `public/pets/lumi/lumi-crescent-v2.png` |
| 성운 루미 | `public/pets/lumi/lumi-nebula-v2.png` |
| 은하수 루미 | `public/pets/lumi/lumi-guardian-v2.png` |

투명 PNG 원본은 보존한다. 웹에서는 Next.js Image의 반응형 이미지·지연 로딩·내장 blur placeholder를 사용한다. 같은 캐릭터의 푸른 털, 크림색 볼과 가슴털, 보랏빛 눈과 이마 별무늬를 유지하고, 성장하면서 체형·꼬리·장식을 바꿨다. 이는 고해상도 3D풍 원화이며 웹에서 실시간 3D 모델을 렌더링하는 방식은 아니다.

## 웹 적용

웹 구현은 `PetPortrait.tsx`, `PetEvolutionGallery.tsx`, `lumi.css`에 있다. 포인터에 따른 작은 기울기와 호흡 모션, 쓰다듬기 하트, 먹이·놀이·훈련·휴식·탐험·진화별 움직임을 겹쳐 표시한다. 서버 행동이 성공하고 최신 상태를 받은 뒤에만 육성 반응을 시작한다. 쓰다듬기는 포인트나 성장 수치를 바꾸지 않는 시각적 반응이다.

진화 갤러리는 모든 단계의 원화를 큰 화면으로 보여준다. 방향키로 이전·다음 단계, Escape로 닫기, 닫은 뒤 열었던 버튼으로 포커스를 돌려준다. 갤러리 열람은 실제 육성 상태를 변경하지 않는다. 작은 화면 전용 배치를 적용했고, 시스템의 `prefers-reduced-motion` 설정에서는 반복 모션과 입자 효과를 줄인다.

## 검증

2026-10-29 최종 프로덕션 빌드와 30개 접속·DB 검사를 통과했다. 브라우저에서 임시 계정으로 입양·먹이·놀이·훈련·휴식·첫 부화·탐험의 저장 및 반응, 부화 50P와 탐험 25P 보상을 확인했다. 390px 화면에서 진화 갤러리와 다섯 단계 이미지 로딩을 확인했으며 가로 넘침이 없었다. 검증 계정과 해당 활동은 삭제했다. Sharp 이미지 최적화기를 설치해 반응형 전송 크기를 줄인다.

## 최종 프롬프트 세트

### 기준 캐릭터

Create ONE premium production-ready character asset for ASTRA, an elegant dark cosmic pet-raising web game. Subject: LUMI, an original baby celestial fox, full body, centered in a square composition, genuine transparent background. This is the MASTER CHARACTER DESIGN that all evolution stages will follow. Visual direction: exceptionally polished high-end stylized 3D creature beauty render, tactile soft fluffy groomed fur with individual fine strands, layered ivory cheek ruffs and belly, glacial pale-sky-blue coat, oversized upright fox ears with soft lavender-pink inner fur, enormous expressive deep sapphire eyes with violet gradients and beautiful catchlights, tiny dark nose, an appealing friendly smile, warm small five-pointed gold-white star-shaped fur marking on the forehead. One very fluffy curled tail behind its body, cream-white tail tip, short rounded front paws, believable adorable fox anatomy and carefully designed proportions. Seated in a gentle three-quarter front pose facing viewer, not stiff or symmetrical, slight head tilt, curious affectionate personality. Tiny subtle star speckles embedded in the tail fur, not a noisy particle cloud. Large ears, paws and all of tail fully inside frame with at least 10 percent clear padding on every edge. Soft cinematic cool key light, warm pearl fill, delicate lavender rim light, soft ambient occlusion, luxurious fur shading, pleasing coherent art direction. Fur should feel alive and premium rather than molded plastic. Beautiful restrained blue and pearl palette. High-resolution game character cutout suitable for 450px display and small thumbnails. No background, no environment, no platform, no text, no labels, no UI, no border, no watermark, no multiple characters, no contact sheet. Actual clean alpha transparency around fur; no checkerboard painted into image. 1024 by 1024 square.

### egg

기준 캐릭터 이미지를 시각 참조로 사용했다.

Create ONE single production-ready full-body pet character cutout for the SAME LUMI fox evolution line as the supplied reference. The reference is a CHARACTER AND MATERIAL/ART-DIRECTION reference, not a layout to preserve. Preserve the recognizable face, sapphire-violet jewel eyes, ivory cheek and chest fur, star on forehead, blue fox species, incredibly fine fluffy fur, premium stylized physically rendered 3D quality, same soft cool studio lighting and subtle lavender rim. One subject centered in a SQUARE canvas, entire subject including all ears and tail tips fully within frame with 12 percent clear TRANSPARENT margin on every side. No text, labels, watermark, stage cards, scene, terrain, background, plinth, collage, or additional animals. Clean genuine alpha transparency, fine fur edges without white background or a checkerboard. Intended for a polished cosmic pet-raising web game. STAGE ZERO, BEFORE HATCHING: instead of a visible fox, design its single magical pearlescent egg. A luminous frosted-blue and ivory egg with subtle moonstone translucency, elegant organic star-inlaid fine gold seams and a small warm-white star emblem, a soft inner blue light and a tiny delicate crescent motif. The same luxurious material detail and studio presentation. Egg is charming, beautifully rounded, mysterious and precious, not cracked all the way open, no visible animal. A few tiny restrained sparkles very close to the shell, otherwise clear alpha. Egg centered, occupies about 65 percent of square height.

### crescent

기준 캐릭터 이미지를 시각 참조로 사용했다.

Create ONE single production-ready full-body pet character cutout for the SAME LUMI fox evolution line as the supplied reference. The reference is a CHARACTER AND MATERIAL/ART-DIRECTION reference, not a layout to preserve. Preserve the recognizable face, sapphire-violet jewel eyes, ivory cheek and chest fur, star on forehead, blue fox species, incredibly fine fluffy fur, premium stylized physically rendered 3D quality, same soft cool studio lighting and subtle lavender rim. One subject centered in a SQUARE canvas, entire subject including all ears and tail tips fully within frame with 12 percent clear TRANSPARENT margin on every side. No text, labels, watermark, stage cards, scene, terrain, background, plinth, collage, or additional animals. Clean genuine alpha transparency, fine fur edges without white background or a checkerboard. Intended for a polished cosmic pet-raising web game. STAGE TWO, ADOLESCENT CRESCENT LUMI: visibly a little older and taller than the baby, with a graceful longer neck and leaner but still adorable young-fox body. TWO distinct fluffy tails curling beautifully to its sides, muted lavender and pale cornflower blue gradients with creamy tips. A delicate crescent moon pendant on a fine midnight-blue collar, a subtle small flowing shoulder tuft like a natural fur cape. Still soft fluffy fur, the same familiar face and star forehead mark. Thoughtful curious bright eyes, gentle three-quarter seated pose facing the viewer. Both tails must be clearly readable and completely in-frame. Calm confident early-explorer personality; not royal yet.

### nebula

기준 캐릭터 이미지를 시각 참조로 사용했다.

Create ONE single production-ready full-body pet character cutout for the SAME LUMI fox evolution line as the supplied reference. The reference is a CHARACTER AND MATERIAL/ART-DIRECTION reference, not a layout to preserve. Preserve the recognizable face, sapphire-violet jewel eyes, ivory cheek and chest fur, star on forehead, blue fox species, incredibly fine fluffy fur, premium stylized physically rendered 3D quality, same soft cool studio lighting and subtle lavender rim. One subject centered in a SQUARE canvas, entire subject including all ears and tail tips fully within frame with 12 percent clear TRANSPARENT margin on every side. No text, labels, watermark, stage cards, scene, terrain, background, plinth, collage, or additional animals. Clean genuine alpha transparency, fine fur edges without white background or a checkerboard. Intended for a polished cosmic pet-raising web game. STAGE THREE, MATURE NEBULA LUMI: same recognizable fox, grown into an elegant adult with a poised body, luminous pearl and dusty-lilac coat with soft blush highlights, THREE large spectacular distinct flowing fluffy tails fanning gently behind it. Fine tiny constellation-like gold glints embedded sparsely in the tail fur. A tasteful small celestial chest brooch on a slim midnight-blue collar, light lavender ornamental fur ruff, no heavy clothing. Sapphire-violet eyes, subtly more knowing but affectionate expression, warm ivory muzzle and forehead star retained. Elegant three-quarter seated pose. Whole silhouette including all three tails and tall ears comfortably inside the frame. Mature yet adorable fantasy companion with luxurious groom detail.

### guardian

기준 캐릭터 이미지를 시각 참조로 사용했다.

Create ONE single production-ready full-body pet character cutout for the SAME LUMI fox evolution line as the supplied reference. The reference is a CHARACTER AND MATERIAL/ART-DIRECTION reference, not a layout to preserve. Preserve the recognizable face, sapphire-violet jewel eyes, ivory cheek and chest fur, star on forehead, blue fox species, incredibly fine fluffy fur, premium stylized physically rendered 3D quality, same soft cool studio lighting and subtle lavender rim. One subject centered in a SQUARE canvas, entire subject including all ears and tail tips fully within frame with 12 percent clear TRANSPARENT margin on every side. No text, labels, watermark, stage cards, scene, terrain, background, plinth, collage, or additional animals. Clean genuine alpha transparency, fine fur edges without white background or a checkerboard. Intended for a polished cosmic pet-raising web game. STAGE FOUR, FINAL EVOLUTION MILKY-WAY GUARDIAN LUMI: the same recognizable celestial fox now majestic, ethereal and still warmly adorable. FIVE large individually readable extremely fluffy flowing tails fanned around and behind the body like a graceful celestial flower; pearl-white fur with cool blue-lilac inner gradients and tiny restrained golden constellation flecks. Mature poised seated fox body, fine pale-blue and warm-ivory coat, tasteful warm-gold ear-tip accents and slender celestial chest ornament. A very delicate thin hovering gold halo above the ears, subtle tiny star-shaped ornaments, NOT a heavy king crown. Familiar sapphire-violet eyes and small gold forehead star preserved. All five tail tips and the entire halo fully inside frame with transparent breathing room. Premium hero collectible game character quality, detailed fine fur, beautiful soft radiant key and rim lighting, no giant light beams obscuring the anatomy.

