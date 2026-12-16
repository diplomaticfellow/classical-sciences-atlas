# Classical Sciences Atlas

Role: Act as an Awwwards-winning Creative Developer, 3D WebGL/CSS Engineer, and Classical Islamic Publishing Art Director.

Goal: Build a standalone, ultra-smooth, high-craft single-page interactive web application for an Islamic Foundational Sciences Curriculum portal. The layout combines an editorial introduction on the left with a tactile, interactive 3D-rendered stack of classical hardcover books on the right (inspired by the vertical interactive book-stack UI of `2manybooks`, elevated with authentic classical Arabic publishing aesthetics).

Color Palette & Material Direction:
- Primary Background: Midnight Black (`#0D0D0D`) with subtle ambient studio lighting and soft volumetric shadows.
- Book Bindings & Surfaces: Deep Burgundy (`#710912`), Dark Espresso (`#362822`), rich forest/navy leather accents, and Warm Champagne (`#EFE5D2`) paper page-edges.
- Metallic Foil & Typography: Antique Gold (`#C28D39`) hot-foil stamping for spine ornaments, borders, and Arabic/English titles.

Split-Screen Architecture & Layout:
1. Left Column (42% width on desktop, sticky):
   - Clean, high-contrast editorial typography in Warm Champagne (`#EFE5D2`) and Antique Gold (`#C28D39`).
   - Minimalist Arabic-English emblem/monogram at the top, bold serif title, concise introduction explaining the structured path of classical Islamic knowledge, subtle progress/stage indicator, and a clean active-book preview card that updates dynamically as the user hovers over or selects a volume from the right-hand stack.
2. Right Column (58% width on desktop, scrollable interactive stage):
   - A vertical, slightly staggered, perspective-angled 3D stack of hardcover classical Islamic books (with visible top/bottom book covers, recessed cream paper page blocks, raised spine hubs/bands, and realistic drop shadows between volumes).
   - Smooth scroll-linked and mouse-reactive parallax tilt so the stack feels physically weighted and three-dimensional.

Authentic Classical Book Spine Design (Bilingual Arabic & English):
Each volume in the stack must look like an authentic traditional Arabic scholarly hardcover spine (like Dar al-Minhaj / Dar Ibn al-Jawzi / Salafi classical printings) rather than flat colored rectangles:
- Raised horizontal spine ribs/bands (`nerfs`) with intricate Antique Gold geometric filigree medallions and framing rules (`zakhrafah`).
- Rich leather/cloth grain texture, subtle specular light sheen along the rounded spine curve, and visible stacked cream page edges (`#EFE5D2`) peeking out at the top/side.
- Bilingual spine typography: classical Arabic calligraphy/naskh title paired cleanly with its English science name and classical primer subtitle.

Required Volumes in the Stack (All Core Sciences from the Foundational Program Curriculum):
Include 8 distinct, realistically proportioned volumes stacked vertically, ordered from foundational sciences upward:
1. **العَقِيدَة — ʿAqīdah (Creed & Theology)** | *Core Primers: Al-Uṣūl ath-Thalāthah, Kitāb at-Tawḥīd, Al-ʿAqīdah al-Wāsiṭiyyah*
2. **التَّجْوِيد وَالقُرْآن — Tajwīd & Qurʾān Recitation** | *Core Primers: Tuḥfat al-Aṭfāl, Al-Muqaddimah al-Jazariyyah*
3. **الفِقْه — Fiqh (Islamic Jurisprudence)** | *Core Primers: Ādāb al-Mashy ilā aṣ-Ṣalāh, ʿUmdat al-Fiqh / Zād al-Mustaqniʿ*
4. **أُصُول الفِقْه — Uṣūl al-Fiqh (Principles of Jurisprudence)** | *Core Primers: Al-Waraqāt, Al-Uṣūl min ʿIlm al-Uṣūl*
5. **الحَدِيث — Ḥadīth (Prophetic Traditions)** | *Core Primers: Al-Arbaʿūn an-Nawawiyyah, ʿUmdat al-Aḥkām, Bulūgh al-Marām*
6. **مُصْطَلَح الحَدِيث — Muṣṭalaḥ al-Ḥadīth (Ḥadīth Terminology)** | *Core Primers: Al-Bayqūniyyah, Nukhbat al-Fikar*
7. **التَّفْسِير وَأُصُولُهُ — Tafsīr & Uṣūl at-Tafsīr (Qurʾānic Exegesis)** | *Core Primers: Muqaddimah fī Uṣūl at-Tafsīr, Tafsīr as-Saʿdī*
8. **اللُّغَة العَرَبِيَّة: النَّحْو وَالصَّرْف — Arabic Language (Naḥw & Ṣarf)** | *Core Primers: Durūs al-Lughah al-ʿArabiyyah, Al-Ājurrūmiyyah, Qaṭr an-Nadā*

Interactive Behavior & "Open into Science" Transition:
- **Hover State:** When hovering over any book in the stack, the volume smoothly slides forward along the Z-axis (`translateZ` + `translateX`), tilts slightly toward the viewer, illuminates its Antique Gold foil edges, and updates the left-hand editorial panel with that science's description and classical syllabus preview.
- **Click / Open State:** Clicking a book triggers a smooth, hardware-accelerated 3D "book-opening" animation—the book pulls out of the stack, rotates open like a physical hardcover volume with Warm Champagne (`#EFE5D2`) parchment pages, and expands seamlessly into a dedicated full-screen or split-panel interactive study view for that science.
- **Inside the Opened Science View:** Display the structured curriculum roadmap for that science (Stages/Levels, Classical Matn/Textbooks, Recommended Explanations/Sharḥ, Study Progress Checklist, and a clean "Return to Library Stack" button that smoothly closes the book back into its slot).

Technical & Performance Constraints:
- Build in clean, self-contained HTML, CSS, and vanilla JavaScript (using hardware-accelerated CSS 3D transforms, `perspective`, `transform-style: preserve-3d`, and lightweight inline SVG filigree patterns—no heavy external 3D models or large images that slow down mobile or laptop load times).
- Ensure full responsiveness: on mobile viewports, place the compact intro header at the top and the full-width interactive 3D book stack cleanly below it with touch-friendly tap-to-preview and tap-to-open interactions.

added image for reference/rough idea

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/dd0fce29-9bd4-4829-96ef-0a638c8703ed).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
