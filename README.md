<div align="center">

# MIX Studio

**Профессиональная студия рисования для iPad — прямо в браузере.**

PWA-приложение, объединяющее лучшее из Art Set, Sketchbook, Tayasui Sketches,
Adobe Photoshop Sketch, Concepts, ibisPaint, Adobe Fresco и Procreate:
живые кисти с откликом на Apple Pencil, слои с 16 режимами наложения,
симметрия, быстрые жесты, запись таймлапс-видео процесса и офлайн-работа
без установки из App Store.

[Возможности](#-возможности) · [Установка на iPad](#-установка-на-ipad) · [Запуск из исходников](#%EF%B8%8F-запуск-из-исходников) · [English](#-english)

</div>

<p align="center">
  <img src="screenshots/hero.png" alt="MIX Studio — редактор" width="880">
</p>

---

## Что такое MIX?

MIX — это Progressive Web App: откройте сайт в Safari на iPad, нажмите
«На экран “Домой»» — и приложение установится как полноценная иконка,
будет работать fullscreen и **полностью офлайн**. Никакого App Store,
никаких обновлений вручную — всегда свежая версия при выходе в сеть.

Проект создан как «лучшая версия» популярных iPad-приложений для рисования:
из каждого взята ключевая идея и переосмыслена в веб-стеке.

| Вдохновение | Что взято в MIX |
|---|---|
| **Procreate** | QuickMenu (радиальное меню по долгому тапу), жест двумя пальцами для отмены, стройная панель кистей |
| **Adobe Fresco / Art Set** | Живые кисти: акварель с растеканием, сухая кисть, уголь с зерном; **запись таймлапс-видео процесса** |
| **Concepts** | Гибкая настройка кисти под себя (размер, поток, нажим, сглаживание) |
| **Sketchbook** | Чистый минималистичный интерфейс без визуального шума |
| **ibisPaint** | Богатая библиотека пресетов кистей по категориям |
| **Tayasui Sketches** | Реалистичное поведение карандаша и текстуры бумаги |
| **Photoshop Sketch** | Слои с режимами наложения и прозрачностью |

## Возможности

### Кисти и рисование
- **27 пресетов кистей** в 7 категориях: Эскиз (карандаши, уголь, мел, восковой мелок), Чернила (перо, лайнер, каллиграфия), Маркеры, Живопись (круглая, плоская, масляная, сухая, веерная), Аэрограф, Акварель (мокрая, заливка, растекание), Ластики
- **Apple Pencil: сила нажима и наклон** — давление управляет размером и непрозрачностью штриха, наклон разворачивает плоскую кисть (chisel)
- Настройка кисти в реальном времени: размер, непрозрачность, поток, нажим, сглаживание (streamline)
- Создание **собственных пресетов** — сохраните настроенную кисть в библиотеку

<p align="center">
  <img src="screenshots/brush-panel.png" alt="Панель кистей" width="880">
</p>

### Инструменты
- Кисть · Ластик · Растушёвка (smudge) · Заливка (flood fill с допуском) · Пипетка · Фигуры (линия, прямоугольник, эллипс) · Текст · Перемещение слоя

### Слои
- Неограниченное число слоёв (в пределах памяти устройства)
- **16 режимов наложения** (умножение, экран, перекрытие, мягкий свет, яркость…)
- Непрозрачность, блокировка, **alpha-lock** (рисование только по непрозрачным пикселям), переименование, дублирование, слияние, перестановка

<p align="center">
  <img src="screenshots/layers.png" alt="Панель слоёв" width="880">
</p>

### Цвет
- HSV-цилиндр + HEX-ввод, пипетка
- **Библиотека палитр Вада Сандзо**: **149 курируемых сочетаний** в духе словаря 配色辞典 («A Dictionary of Color Combinations», 1933) — традиционные японские цвета (桜色 sakura-iro, 紺 konezumi, 海老茶 ebicha…) с готовыми гармоничными комбинациями
- Категории по настроению и сезону: Весна, Лето, Осень, Зима, Свет, Природа, Классика, Настроение
- Поиск по названию, ромадзи, цветам и категориям; кнопка «Вдохновение» — случайная палитра
- Тап по цвету — сразу рисовать им; загрузка всей палитры в панель цвета; избранное сохраняется
- **6 быстрых палитр**: Базовая, Пастель, Кожа, Природа, Ретро, Ночь
- Гармоничные цвета (комплементарные схемы) и сохранение образцов

<p align="center">
  <img src="screenshots/palettes.png" alt="Библиотека палитр Вада Сандзо" width="880">
</p>
<p align="center">
  <img src="screenshots/color-panel.png" alt="Панель цвета" width="520">
</p>

### Холст и навигация
- Пресеты: iPad-экран, квадрат, портрет, Full HD, **A4 300 dpi** или свой размер до 4096 px
- Зум щипком, панорамирование двумя пальцами
- **Симметрия**: вертикальная, горизонтальная, радиальная (4 оси)
- Сетка-помощник для построения

### Прочее
- **Запись таймлапс-видео** (как в Art Set): нажмите ⏺ — и каждый штрих попадёт в ускоренное видео процесса. Остановите запись — выберите скорость (12/24/30 fps) и сохраните готовый MP4/WebM в галерею или поделитесь
- **История** — многоуровневые отмена/повтор (двумя пальцами в стороны или Cmd/Ctrl+Z)
- **Галерея проектов** с автосохранением в IndexedDB — работа продолжится с того же места после закрытия, включая записанные кадры таймлапса
- **Экспорт** PNG / JPEG с выбором масштаба (до 4×) и качества; прозрачный фон для PNG
- **Импорт изображений** как новых слоёв
- Быстрое радиальное меню (QuickMenu) по долгому тапу
- Полноценная офлайн-работа после первой загрузки (service worker)

<p align="center">
  <img src="screenshots/timelapse-dialog.png" alt="Диалог таймлапса" width="640">
</p>

## Горячие клавиши (desktop)

| Клавиши | Действие |
|---|---|
| `B` / `E` / `U` / `G` / `I` / `S` | Кисть / Ластик / Растушёвка / Заливка / Пипетка / Фигуры |
| `L` / `C` | Панель слоёв / цвета |
| `[` / `]` | Меньше / больше кисть |
| `⌘Z` / `⌘⇧Z` | Отменить / повторить |

## Установка на iPad

1. Откройте адрес приложения в **Safari** (нужен HTTPS-хостинг — см. [деплой](#деплой))
2. Нажмите кнопку **«Поделиться»** → **«На экран “Домой»»** → **«Добавить»**
3. Запустите MIX с домашнего экрана — он откроется в полноэкранном режиме
4. MIX автоматически подхватывает **давление и наклон** Apple Pencil — дополнительных настроек не требуется

> Для рисования рекомендуются отключённые жесты Safari: Настройки → Safari → Продвинутые. Полноэкранный PWA-режим минимизирует конфликты жестов.

## Запуск из исходников

Требуется [Node.js ≥ 20](https://nodejs.org).

```bash
# клонировать репозиторий
git clone https://github.com/Data-Source-Analytics/MIX-V3.git
cd MIX-V3

# установить зависимости
npm install

# запустить в dev-режиме
npm run dev
# → http://localhost:3000/MIX-V3

# продакшен-сборка (готовый статический сайт в папке out/)
npm run build
```

### Деплой

Проект уже настроен на **GitHub Pages** (статический экспорт Next.js):

- Сайт: **https://data-source-analytics.github.io/MIX-V3/**
- Workflow `.github/workflows/ci.yml` при каждом push в `main` собирает
  статический сайт (`npm run build` → папка `out/`) и публикует его.
- Одна настройка (проверьте): Settings → Pages → Source: **GitHub Actions**.

Как обновить сайт: **Add file → Upload files** → перетащить содержимое
архива (одноимённые файлы заменятся сами) → **Commit changes**.
Через минуту новая версия на сайте.

`basePath` в `next.config.ts` обязан совпадать с именем репозитория.
Если переименуете репозиторий — поменяйте `basePath: "/MIX-V3"`.

## Технологии

| Слой | Решение |
|---|---|
| Фреймворк | **Next.js 16** (App Router) + React 19 + TypeScript |
| Стилизация | Tailwind CSS 4 + shadcn/ui (New York) |
| Движок рисования | Собственный Canvas 2D-движок: слои как offscreen-канвасы, stamped-штрихи с интерполяцией, pointer events с `pressure`/`tiltX` |
| Состояние | Zustand |
| Хранение | IndexedDB (проекты, галерея, настройки) — без сервера и БД |
| PWA | Веб-манифест + service worker (network-first для страниц, cache-first для ассетов) |

```
src/
├── app/                    # layout, page, globals.css
├── components/
│   ├── mix/                # UI студии: холст, панели, диалоги
│   │   ├── CanvasStage.tsx #    сцена: pointer events, зум, клавиши
│   │   ├── BrushPanel.tsx  #    библиотека кистей + конструктор
│   │   ├── ColorPanel.tsx  #    HSV-пикер, палитры, гармония
│   │   ├── PalettesDialog.tsx # библиотека палитр Вада Сандзо
│   │   ├── LayersPanel.tsx #    слои: blend, alpha-lock, порядок
│   │   ├── Toolbar.tsx     #    инструменты + боковые слайдеры
│   │   ├── TopBar.tsx      #    undo/redo, симметрия, сетка, меню
│   │   ├── QuickMenu.tsx   #    радиальное меню (долгий тап)
│   │   ├── BrandMark.tsx   #    эмблема приложения (кистевой «X»)
│   │   ├── Dialogs.tsx     #    галерея, экспорт, настройки, текст
│   │   └── MixApp.tsx      #    оболочка приложения
│   └── ui/                 # используемые компоненты shadcn/ui
└── lib/
    ├── drawing/
    │   ├── engine.ts       # ЯДРО: слои, штрихи, жесты, история, экспорт
    │   ├── timelapse.ts    # запись таймлапса + рендер видео (MediaRecorder)
    │   ├── palettes.ts     # цвета и палитры Вада Сандзо (149 сочетаний)
    │   ├── brushes.ts      # 27 пресетов кистей
    │   ├── stamp.ts        # отрисовка отдельных отпечатков кисти
    │   ├── floodfill.ts    # заливка с допуском
    │   ├── color.ts        # цветовые утилиты
    │   └── types.ts        # типы, blend-режимы, пресеты холста
    ├── idb.ts              # обёртка IndexedDB
    ├── ops.ts              # сохранение/загрузка/экспорт проектов
    └── store.ts            # Zustand-стор
```

## Дорожная карта

- [x] Запись ускоренного видео процесса (таймлапс) — v1.1
- [x] Библиотека палитр Вада Сандзо (149 сочетаний, поиск, избранное) — v1.2
- [ ] Анимация по кадрам (flipbook)
- [ ] Перспективные направляющие (1/2/3 точки)
- [ ] Кривые Безье и векторные слои
- [ ] Кисти-смазки с трекингом цвета под кистью (real smudge)
- [ ] Синхронизация галереи между устройствами

## Поддержать проект

PR, issue и идеи приветствуются! Пожалуйста, открывайте issue с описанием
сценария, устройства и версии браузера.

---

<div align="center">

### English

**MIX Studio** is a professional drawing PWA for iPad and desktop browsers.
It combines the best ideas from Procreate, Adobe Fresco, Concepts, Sketchbook,
ibisPaint, Tayasui Sketches, Art Set and Adobe Photoshop Sketch:

- 27 brush presets (pencils, inks, markers, painting, airbrush, watercolor, erasers) with full Apple Pencil **pressure & tilt** support
- Layers with **16 blend modes**, opacity, alpha-lock
- **Wada Sanzō palette library**: 149 curated color combinations inspired by
  the classic 配色辞典 "A Dictionary of Color Combinations" (1933) — traditional
  Japanese colors with ready-made harmonies, search, favorites and seasons
- Symmetry (V / H / quad), grid, shapes, text, smudge, flood fill, eyedropper
- **Timelapse recording** (Art Set style): every stroke becomes a frame of an
  accelerated video — export as MP4/WebM and share it
- Two-finger undo, radial QuickMenu, zoom & pan gestures
- Autosaving gallery in IndexedDB (timelapse frames included), PNG/JPEG export up to 4× scale
- **Installable PWA**: works fully offline after first load — Add to Home
  Screen from Safari, no App Store needed

**Quick start:** `npm install && npm run dev` → http://localhost:3000/MIX-V3
Requires Node.js ≥ 20. Hosted on GitHub Pages (HTTPS) — PWA install and
service worker work out of the box.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui,
Zustand and a custom Canvas 2D drawing engine (see `src/lib/drawing/engine.ts`).

MIT License © 2025 MIX Studio contributors

</div>
