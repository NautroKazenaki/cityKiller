# City Killer — визуальный апгрейд: арт-бриф и промты

> Собрано по `origin/main` (коммит `55d60c9 bots upgrade`). Локальная ветка `main` у тебя отстаёт на 16 коммитов: там ещё шаблон «Hello World». Перед тем как класть ассеты, сделай `git pull`.

---

## Статус (обновляется по мере подключения)

✅ подключено и проверено в игре · ◐ частично · ⬜ ещё нет картинок

| Раздел | Статус | Что сделано / чего ждём |
|---|---|---|
| 5.1 Текстуры | ✅ | Стол, кожа панелей, зерно и потёртости бумаги карты, картонная папка за обложкой меню, газетная бумага |
| 5.2 Портреты | ✅ | Все 54 портрета (p01–p54) и силуэт «неизвестный» подключены: жетоны, папка района, досье, карточка жителя, газета, окно ответа, обвинение, финал (снимок убийцы из архива) |
| 5.3 Места преступлений | ✅ | Газета утром, фото со скрепкой на карте, шапка досье, пятый ряд «места преступлений» |
| 5.4 Меню | ✅ | Ключевой арт на фоне, иллюстрации в карточках ролей |
| 5.5 Карта | ◐ | `map-1` подключена. `map-2`, `map-3` подхватятся сами, без правок кода |
| 5.6 Ночь | ✅ | Жалюзи на весь стол, дождь по карте |
| 5.7 Перебивки фаз | ✅ | Все 5 кадров, кнопка выключения в шапке, учитывается `prefers-reduced-motion` |
| 5.8 Мотивы | ✅ | Вкладка «Мотивы», окно обвинения, карточка мотива убийцы |
| 5.9 Финал и штампы | ✅ | Штамп «РАСКРЫТО»/«ВИСЯК» в финале: резиновая рамка и слово с непропечатанной краской, цвет задаёт код. Та же фактура на заголовке финала |
| 5.10 Здания | ✅ | Изометрические домики на карте. В районе с убийством домик ужимается в табличку |
| 5.11 Фишка и реквизит | ✅ | Игрушечная машинка вместо синего квадрата (разворачивается по ходу движения). Скрепка на фото преступления на карте, красные кнопки на карточках жертв, скотч на снимке в досье. Лампа, пепельница, чашка и ручка по краям стола в лобби, на экранах ошибок и в кабинете (от 1500 px). В самой партии пустого стола нет: экран масштабируется, и лишняя ширина уходит в правую колонку |
| 5.12 Кабинет, рейтинг, иконка | ✅ | Латунный значок у заголовка кабинета. Рейтинг (меню и кабинет) — на пробковой доске, заголовки приколоты кнопками. Иконка: favicon 32/64, apple-touch 180, иконка окна Electron |
| 5.13 Эмблемы групп | ✅ | Эмалевые значки: жетон группы в фазе Города (табличка в папке района, действие детектива, шаг убийцы), кнопки выбора группы, карточка жителя при наведении, окно допроса. На жетонах карты не ставились: там важнее читаемая буква и цвет кольца |

---

## 0. Что сейчас и почему выглядит «дёшево»

Каркас уже сильный: концепт «Дело на столе», палитра, шрифты, сетка, анимации, правила макета. Проблема не в вёрстке, а в **материале**. Сейчас в игре нет ни одного растрового изображения: всё нарисовано CSS-градиентами и векторами. Поэтому:

| Где | Что видно сейчас | Почему это читается как «приложение», а не как игра |
|---|---|---|
| Жетоны жителей | Кружок с буквой («П», «С», «Г») и подписью группы | 20 людей на карте неотличимы друг от друга. Нет лиц, а значит, нет подозреваемых. Это главный провал атмосферы |
| Карта | Плоская векторная карта: голубая река, зелёные парки | Похоже на Google Maps, а не на карту города 1940-х на бумаге |
| Тёмные панели | Ровная заливка `oklch(0.225…)` | Нет фактуры: ни кожи, ни дерева, ни картона. Большие пустые тёмные площади (правая колонка ниже действий, левая под сводкой) |
| Убийство | Строка в сводке и маленькая карточка на карте | Главное событие партии проходит незаметно |
| Меню | Тёмный градиент, текстовые карточки ролей | Нет ключевого арта и обещания атмосферы до первого клика |
| Смена фаз | Синий слой на карту | Ночь не ощущается ночью |
| Звук | Отсутствует | Самый дешёвый способ погрузить, и его нет совсем |

**Цель апгрейда:** всё на экране должно быть *физическим предметом со стола следователя 1940-х*: фотографии людей, снимки мест преступлений, напечатанная карта, газета, штампы, папки, скрепки. Интерфейс остаётся тёмным столом, карта остаётся светлой бумагой. 12 правил макета сохраняем: сепийный растр не добавляет новых акцентов, цвет в кадре по-прежнему несут только кольца групп, золото и кровь.

---

## 1. Единый арт-дирекшн (прочитать до генерации)

**Два стиля, и только два:**

1. **«Фото из дела»** — портреты, места преступлений, ключевой арт, интерстишлы фаз, предметы на столе.
   *Якорь стиля:* `1940s film noir photograph, sepia-toned black and white, hard single key light, deep chiaroscuro shadows, fine film grain, faint emulsion scratches, realistic`
2. **«Печатное и рисованное»** — карта, здания, карточки мотивов.
   *Якорь стиля:* `1940s pulp crime illustration, ink and gouache, limited palette of sepia, charcoal black and muted crimson, halftone texture, aged paper`

**Правила генерации:**

- **Никакого текста в картинках.** Кириллицу генераторы рисуют мусором, латиницу часто тоже. Все надписи (названия, штампы «РАСКРЫТО», заголовки газеты) я сделаю кодом. В каждом промте уже стоит `no text`.
- **Цвет приглушён до сепии.** Яркая картинка сломает правило «максимум два акцента в кадре». Если генератор выдал насыщенное, не страшно: я могу обесцветить в коде, но лучше сразу в сепии.
- **Консистентность.** Сначала сгенерируй 3–4 портрета, выбери лучший и дальше используй его как референс стиля: в Midjourney это `--sref <ссылка> --sw 150`, в остальных инструментах — прикрепить как image reference. То же для карточек мотивов: одна удачная задаёт стиль остальным.
- **Фон по назначению:**
  - **Оверлеи** (износ бумаги, жалюзи, дождь, гранж штампа) — на чисто белом `#FFFFFF` или чисто чёрном `#000000` фоне, как указано у каждого. Я накладываю их через `multiply`/`screen`, альфа-канал не нужен.
  - **Отдельные предметы** (машина, скрепка, лампа, здания) нужны с прозрачным фоном. Либо генератор с поддержкой прозрачности (например GPT-image с `background: transparent`), либо на белом, а фон я уберу сам.
  - **Бесшовные текстуры** — Midjourney `--tile`, в других инструментах фраза `seamless tileable`.
- **Размер и формат.** Присылай PNG или JPG максимального размера, который даёт генератор. Сжатие в WebP/AVIF, ресайз и @2x сделаю сам.
- Суффиксы для Midjourney указаны в конце промтов (`--ar`, `--tile`, `--style raw`). В других генераторах их просто не вставляй.

---

## 2. Что подтягиваем: зоны по приоритету

### Волна 1 — максимальный эффект (сделать первыми)

| # | Зона | Что станет | Ассеты |
|---|---|---|---|
| 1.1 | **Жители (жетоны, папка дела, журнал, обвинение, финал)** | Фото в круге жетона, кольцо цвета группы остаётся. При наведении карточка-досье с крупным фото вместо системной подсказки `title`. Убитые: фото в ч/б с перечёркиванием. Запуганные: тёмная виньетка и дрожь. Финал: убийца на фото-«мугшоте» | 54 портрета + силуэт «неизвестный» |
| 1.2 | **Материалы** | Стол из тёмного ореха вместо градиента. Панели с фактурой тёмной кожи. Бумага карты с волокнами, пятном от кофе, сгибами. Обложка меню — настоящая картонная папка | 6 текстур |
| 1.3 | **Убийство как событие** | Утром после ночи разворачивается газетная полоса: заголовок из данных партии («УБИТ ХИРУРГ В ЛИТЕЙНОМ»), фото места преступления, портрет жертвы. 3 секунды или по клику. Карточка преступления на карте становится маленьким фото со скрепкой | 4 фото мест преступлений + текстура газетной бумаги |
| 1.4 | **Меню** | Ключевой арт на весь фон за папкой. Роли с иллюстрациями. Логотип с типографской фактурой (сделаю кодом) | 3 изображения |

### Волна 2 — атмосфера

| # | Зона | Что станет | Ассеты |
|---|---|---|---|
| 2.1 | **Карта** | Гравюрная карта вымышленного города 1940-х вместо плоского вектора. Три варианта, выбираются по seed партии, так что у обоих игроков карта одна и та же. Названия районов, здания и сетка остаются кодом поверх | 3 карты |
| 2.2 | **Ночь** | Тень жалюзи ложится на стол, по карте бегут капли дождя, свет лампы сужается | 2 оверлея |
| 2.3 | **Смена фаз** | Короткий (1,2 с) кинематографичный перебив: картинка фазы + «НОЧЬ II». Отключается при `prefers-reduced-motion` и в настройках | 5 картинок |
| 2.4 | **Мотивы** | Вкладка «Мотивы» и окно обвинения — карточки с иллюстрацией в стиле pulp-обложки | 11 карточек |
| 2.5 | **Финал и штампы** | Штамп «РАСКРЫТО»/«ВИСЯК» с настоящей фактурой резиновой печати, гранж на заголовках | 2 текстуры |

### Волна 3 — полировка

| # | Зона | Ассеты |
|---|---|---|
| 3.1 | Здания на карте: маленькие иллюстрации вместо латунной таблички с иконкой | 4 |
| 3.2 | Фишка детектива: игрушечная металлическая полицейская машинка вместо синего квадрата | 1 |
| 3.3 | Реквизит стола по краям экрана (на широких мониторах сейчас пустой градиент): лампа, пепельница, чашка, ручка, скрепки, кнопки | 7 |
| 3.4 | Кабинет и рейтинг: значок детектива, пробковая доска для рейтинга | 2 |
| 3.5 | Иконка приложения (Electron, favicon) | 1 |
| 3.6 | Эмблемы девяти групп как эмалевые значки (необязательно: сейчас группы и так читаются по цвету) | 9 |

**Итого:** волна 1 — 68 изображений (из них 55 портретов), волна 2 — 23, волна 3 — 24.

---

## 3. UX-улучшения, которые я сделаю кодом (картинки не нужны)

1. **Пустоты в каркасе.** Правая колонка ниже списка действий пустует примерно на 60% высоты. Туда встанет досье выбранного жителя: крупное фото, признаки, что о нём известно из журнала. Левая колонка под сводкой оформится как лента телетайпа.
2. **Карточка жителя по наведению** вместо системного `title`: фото, профессия, группа, признаки, статус (запуган, жетон, уже спрашивали).
3. **Газета утром** — см. 1.3. Сейчас это главный недостающий «момент» игры.
4. **Ответы на допрос впечатываются машинкой** (переход 260 мс уже есть в `PLAN.md` как недоделанный), а карточка жертвы перелетает в пятый ряд (480 мс, тоже из плана).
5. **Звук.** Самый сильный рычаг погружения на единицу усилий. Нужны: эмбиент ночного города с дождём, джазовый луп для дня, пишущая машинка (ответы), удар штампа (финал, обвинение), шелест бумаги (смена района, вкладки), телефонный звонок (утро после убийства), далёкая сирена (машина едет на место преступления), щелчок жетона. Плюс регулятор громкости и mute в шапке. Источники: freesound.org (фильтр CC0), Pixabay Sound Effects; музыку можно сгенерировать в Suno или Udio (`1940s noir jazz, muted trumpet, upright bass, brushed drums, slow, smoky bar, instrumental loop`). Формат: OGG или MP3, луп без щелчка на стыке.
6. **Масштабирование.** Макет зафиксирован в 1600×900. На 1920 и 2560 вокруг остаётся пустой градиент, на 1366×768 экран не влезает. Сделаю scale-to-fit, а по краям на широких экранах будет стол с реквизитом.
7. **Экран подключения** «Связь с участком…» вместо пустоты, пока сокет подключается или переподключается.
8. **Отклик на действия**: жетон приподнимается при наведении (в пределах двух разрешённых теней), бумажный звук на клик, лёгкая «оседающая» анимация при постановке машины.

> Попутно: в данных профессия была записана как «Когрессмен». Исправлено на «Конгрессмен» в `packages/shared/src/data/citizens.json` и `groups.ts`.

---

## 4. Куда класть файлы

Клади в корень репозитория, в папку `art-source/`, ровно с этими именами. Дальше всё сделаю я: оптимизирую, разложу по `apps/client/src/assets/art/` и подключу.

```
art-source/
  portraits/   p01.png … p54.png, unknown.png
  textures/    desk.jpg, leather.jpg, paper-tile.jpg, paper-wear.png, folder.jpg, newsprint.jpg
  map/         map-1.jpg, map-2.jpg, map-3.jpg
  crime/       crime-1.jpg … crime-4.jpg
  overlay/     blinds.png, rain.png
  stamp/       stamp-frame.png, ink-grunge.png
  menu/        hero.jpg, role-detective.jpg, role-killer.jpg
  phase/       night.jpg, crime.jpg, day.jpg, city.jpg, accusation.jpg
  motives/     robber.jpg, vigilante.jpg, radical.jpg, sadist.jpg, terrorist.jpg, spy.jpg,
               maniac.jpg, psychopath.jpg, cannibal.jpg, hitman.jpg, thug.jpg
  buildings/   police.png, hospital.png, fire.png, diner.png
  props/       car.png, lamp.png, ashtray.png, cup.png, pen.png, paperclip.png, pushpin.png, tape.png
  profile/     badge.png, cork.jpg
  icon/        app.png
  groups/      government.png … creative.png   (необязательно)
```

Можно приносить волнами: подключу всё, что уже лежит, а для отсутствующего оставлю текущий вектор как запасной вариант.

---

## 5. Промты

### 5.1 Текстуры (волна 1) ✅

**`textures/desk.jpg`** — стол, фон всего интерфейса
```
Seamless tileable texture, top-down view of an old dark walnut desk surface from the 1940s, worn varnish, fine scratches, faint coffee cup ring stains, subtle wood grain, very dark brown, low contrast, evenly lit, no objects, photographic, high detail --tile --ar 1:1 --style raw
```

**`textures/leather.jpg`** — фактура тёмных панелей (наложу очень слабо, 6–10%)
```
Seamless tileable texture of dark charcoal-brown bookbinding leather, fine pebble grain, slightly worn and scuffed, very low contrast, evenly lit, top-down, no stitching, no objects --tile --ar 1:1 --style raw
```

**`textures/paper-tile.jpg`** — бумага карты и документов
```
Seamless tileable texture of aged cream drafting paper, subtle paper fibers, faint foxing spots, very light, very low contrast, evenly lit, top-down scan, no text, no folds, no stains --tile --ar 1:1 --style raw
```

**`textures/paper-wear.png`** — износ листа карты поверх (белое станет прозрачным)
```
Top-down scan of the wear marks of an old paper sheet isolated on pure white background: one faint coffee ring stain near the top right corner, soft fold creases forming a cross through the center, yellowed and slightly darker worn edges, light scuffs and small foxing spots, everything else pure white, no text, no objects --ar 8:9 --style raw
```

**`textures/folder.jpg`** — обложка папки дела в меню и лобби
```
Top-down scan of a worn 1940s manila case folder cover, kraft cardboard, tab along the top edge, coffee stain, softened dog-eared corners, faint water damage, a rusty paper clip on the side, no text, no labels, evenly lit --ar 3:4 --style raw
```

**`textures/newsprint.jpg`** — газетная бумага для утренней полосы
```
Seamless tileable texture of aged newsprint paper, slightly grey-yellow, fine fibers, faint ink smudges and light offset print ghosting, no readable text, evenly lit, top-down --tile --ar 1:1 --style raw
```

### 5.2 Портреты жителей (волна 1) ✅

Портрет показывается в круге 52–58 px на карте и крупно (до 280 px) в досье, обвинении и финале. Поэтому лицо строго по центру, голова и плечи, однотонный фон **цвета группы жителя**. **Пол, возраст и телосложение в промте взяты из данных игры.** Это важно: игроки ведут дедукцию по признакам, и портрет не должен им противоречить (крупный человек на фото не может оказаться «худым» в карточке). Рост на поясном портрете не виден и останется текстовым бейджем.

**Фон = цвет группы.** Фон портрета совпадает с кольцом жетона, поэтому группу видно по фото сразу, без карточки жителя. Сам человек остаётся в сепии, цветной только фон: так снимок выглядит как подкрашенное вручную фото из дела, а не как современная цветная съёмка. HEX взяты из цветов жетонов в коде (`design/tokens.ts`, `CHIT`).

| Группа | Цвет фона | HEX | В промте |
|---|---|---|---|
| Власть | синий | `#3370C7` | deep cobalt blue |
| Криминал | красный | `#C13C36` | deep brick red |
| Медицина | зелёный | `#318C4C` | muted jade green |
| Сервис | голубой | `#008EB6` | light steel sky blue |
| Развлечения | розовый | `#BC4B87` | dusty rose pink |
| Образование | фиолетовый | `#8059BB` | muted violet purple |
| Экстренные службы | оранжевый | `#C9690C` | burnt orange |
| Бизнес | коричневый | `#7E522C` | dark umber brown |
| Творчество и прочие | охра | `#BD871C` | mustard ochre yellow |

Как генерировать, чтобы цвета не поплыли:
- Начни с одного портрета на группу (9 штук) и оставь удачный как референс стиля и цвета для остальных жителей этой группы (`--sref` в Midjourney или image reference в других инструментах).
- Голубой (Сервис) и синий (Власть) соседние, их держи заметно разными: Власть темнее и насыщеннее, Сервис светлый и холодный.
- Если генератор окрасил лицо или одежду, добавь в конец `monochrome subject, color only in the background`.
- Небольшой разброс оттенка не страшен. Если фон всё же уехал, пришли как есть: я выровняю фон скриптом под точный HEX.
- `unknown.png` остаётся на сером фоне: у неизвестного нет группы.

Формат: квадрат 1:1, для Midjourney добавь `--ar 1:1 --style raw`. Полный список из 54 промтов — в конце документа (раздел 6).

**`portraits/unknown.png`** — силуэт «неизвестный» (скрытый убийца, загрузка, пустой слот лобби)
```
Vintage 1940s police dossier photograph, head-and-shoulders silhouette of an unidentifiable person in a fedora and trench coat with raised collar, completely backlit so the face is pure black shadow, plain mottled grey studio backdrop, sepia-toned black and white, fine film grain, no text, no border --ar 1:1 --style raw
```

### 5.3 Места преступлений (волна 1) ✅

Используются в газете, на карточке преступления на карте и в списке жертв. **Без крови и тел**: только меловой контур и улики. Так серьёзнее и не упирается в возрастные рейтинги.

**`crime/crime-1.jpg`**
```
1940s police crime scene press photograph at night, wet cobblestone alley lit by a single streetlamp, white chalk outline of a body on the pavement, small numbered evidence markers, a dropped fedora, harsh flash photography, high contrast sepia-toned black and white, film grain, no blood, no people, no text --ar 4:3 --style raw
```
**`crime/crime-2.jpg`**
```
1940s police crime scene press photograph, narrow apartment building stairwell, overturned umbrella on the landing, white chalk outline on the worn floor tiles, evidence markers, harsh flash photography, high contrast sepia-toned black and white, film grain, no blood, no people, no text --ar 4:3 --style raw
```
**`crime/crime-3.jpg`**
```
1940s police crime scene press photograph at dawn, wooden river pier with mooring posts, fog over dark water, a lone shoe and a scattered newspaper near a white chalk outline, harsh flash photography, sepia-toned black and white, film grain, no blood, no people, no text --ar 4:3 --style raw
```
**`crime/crime-4.jpg`**
```
1940s police crime scene press photograph at night, empty park bench under a bare tree, fallen leaves, an abandoned handbag and white chalk outline on the gravel path, police rope in the foreground, harsh flash photography, sepia-toned black and white, film grain, no blood, no people, no text --ar 4:3 --style raw
```

### 5.4 Меню (волна 1) ✅

**`menu/hero.jpg`** — фон меню за папкой дела. Левая треть тёмная и пустая: там стоит папка.
```
Film noir key art, a lone detective in a fedora and trench coat seen from behind standing under a streetlamp on a rain-soaked 1940s city street at night, a shadowy figure watching from a distant alleyway, wet pavement reflections, drifting fog, dramatic backlight, sepia and charcoal palette with a single muted crimson glow from a distant sign, cinematic wide composition with the left third in deep darkness, no text, no signage lettering --ar 16:9 --style raw
```
**`menu/role-detective.jpg`**
```
1940s film noir photograph, close-up of a detective's hands holding a magnifying glass over a photograph on a desk under a warm desk lamp, cigarette smoke curling, deep shadows, sepia-toned, film grain, no text --ar 3:2 --style raw
```
**`menu/role-killer.jpg`**
```
1940s film noir photograph, a black leather-gloved hand slowly turning a doorknob, a thin sliver of light through the door gap, everything else in deep darkness, sepia-toned with a faint crimson tint in the shadows, film grain, no text --ar 3:2 --style raw
```

### 5.5 Карта (волна 2) ◐

Три варианта одного типа. Поверх них кодом ложатся сетка 4×4, названия районов, здания и жетоны, поэтому плотность застройки должна быть равномерной по всему листу, без крупного объекта точно по центру.

**`map/map-1.jpg`**
```
Top-down vintage 1940s city survey map of a fictional river port city, hand-drawn ink engraving on aged cream paper, a wide river crossing the sheet diagonally from top right to bottom left with two bridges, dense city blocks drawn as finely hatched rectangles, small parks with stippled trees, a railway line, docks along the river, orthographic flat view, uniform density across the entire sheet, sepia ink, muted grey-blue wash on the water and muted olive wash on the parks, no text, no labels, no street names, no compass, no legend, no border --ar 1:1 --style raw
```
**`map/map-2.jpg`** — тот же промт, но с `a river curving along the left edge and a large harbor basin in the bottom right corner`.
**`map/map-3.jpg`** — тот же промт, но с `a canal crossing horizontally through the upper third and a long riverside embankment along the bottom edge`.

> Если карты не получатся без мусорных надписей, есть запасной путь: перерисую процедурный город кодом в гравюрном стиле (штриховка, тушь, сепия). Тогда картинки не нужны, но будет чуть менее «дорого».

### 5.6 Ночь (волна 2) ✅

**`overlay/blinds.png`** — тень жалюзи на столе ночью (чёрное станет прозрачным)
```
Light from a window cast through venetian blinds onto a flat surface, diagonal parallel stripes of soft white light on a pure black background, soft blurred edges, nothing else in the frame, high contrast black and white --ar 16:9 --style raw
```
**`overlay/rain.png`** — капли на стекле поверх карты ночью (чёрное станет прозрачным)
```
Raindrops and thin water streaks running down a window glass, macro photograph on a pure black background, drops catching soft cold light, high detail, black and white, no city, no reflections --ar 16:9 --style raw
```

### 5.7 Перебивки фаз (волна 2) ✅

Показываются 1,2 с на весь экран под крупной надписью. Центр композиции тёмный и спокойный.

**`phase/night.jpg`**
```
1940s city skyline at night under heavy rain clouds, a pale moon behind the haze, dark tenement windows with one lit window, water towers on rooftops, film noir, sepia-toned black and white, film grain, calm dark center of the frame, no text --ar 16:9 --style raw
```
**`phase/crime.jpg`**
```
A 1940s police sedan with headlights on parked at the entrance of a foggy alley at night, a beam of a flashlight in the fog, film noir, sepia-toned black and white with a faint crimson glow, film grain, no people visible, no text --ar 16:9 --style raw
```
**`phase/day.jpg`**
```
Overcast morning over a 1940s city street, steam rising from manholes, a closed newsstand, wet pavement, a streetcar in the distance, muted sepia tones, soft diffused light, film grain, no readable signs, no text --ar 16:9 --style raw
```
**`phase/city.jpg`**
```
High angle view of a 1940s city crosswalk crowded with commuters holding black umbrellas, rain, film noir, sepia-toned black and white, film grain, no readable signs, no text --ar 16:9 --style raw
```
**`phase/accusation.jpg`**
```
1940s police interrogation room, a single bare bulb hanging over a wooden table with two chairs facing each other, a one-way mirror on the wall, thick cigarette smoke, harsh top light, deep shadows, sepia-toned black and white, film grain, no people, no text --ar 16:9 --style raw
```

### 5.8 Карточки мотивов (волна 2) ✅

Общий хвост для всех одиннадцати (подставь сюжет в начало):
`…, 1940s pulp crime magazine illustration, ink and gouache, limited palette of sepia, charcoal black and muted crimson, halftone dot texture, dramatic lighting, symbolic still life, no gore, no text, no title --ar 3:4`

| Файл | Мотив | Сюжет (начало промта) |
|---|---|---|
| `motives/robber.jpg` | Грабитель | `A gloved hand lifting a jewelry box through an open window at night, a burlap sack on the sill` |
| `motives/vigilante.jpg` | Вигилант | `A masked figure in a long coat on a rooftop edge watching a police car pass far below` |
| `motives/radical.jpg` | Радикал | `A pile of crumpled anonymous leaflets and a broken megaphone under a bare swinging bulb` |
| `motives/sadist.jpg` | Садист | `A tall menacing shadow falling across flowered wallpaper over a trembling teacup on a saucer` |
| `motives/terrorist.jpg` | Террорист | `An open suitcase with an alarm clock and tangled wires inside, on a train station bench` |
| `motives/spy.jpg` | Шпион | `A park bench with a folded newspaper hiding a miniature camera and a microfilm canister, a hat left beside it` |
| `motives/maniac.jpg` | Маньяк | `A wall covered with pinned newspaper clippings and photographs connected by red string, a single desk lamp` |
| `motives/psychopath.jpg` | Психопат | `A calm man straightening his tie in a cracked mirror while his reflection smiles differently` |
| `motives/cannibal.jpg` | Каннибал | `An elegant dinner table set for one, polished silverware, a single glass of dark red wine, an ominous shadow of a diner` |
| `motives/hitman.jpg` | Киллер | `A violin case lying open on a hotel bed, a photograph with a face circled in red pencil next to it` |
| `motives/thug.jpg` | Головорез | `Brass knuckles on a bar counter beside a knocked-over whiskey glass, smoky bar light` |

### 5.9 Финал и штампы (волна 2) ✅

**`stamp/stamp-frame.png`** — рамка резинового штампа, слово «РАСКРЫТО»/«ВИСЯК» впишу кодом
```
Rubber stamp ink impression of an empty rectangular double-line frame, uneven ink coverage, grunge speckles, worn broken edges, solid black ink on pure white background, completely empty inside, no text, no letters --ar 3:1 --style raw
```
**`stamp/ink-grunge.png`** — фактура «плохо пропечатано» для заголовков и штампов
```
Seamless texture of uneven rubber stamp ink coverage, black speckles, scratches and dry-ink gaps on pure white background, high contrast, no shapes, no text --tile --ar 1:1 --style raw
```

### 5.10 Здания на карте (волна 3) ✅

Прозрачный фон (или белый, я вырежу). Общий хвост: `…, tiny isometric illustration, ink linework with muted watercolor wash on cream paper style, matching a vintage 1940s city map, isolated on pure white background, no text, no signs --ar 1:1`

| Файл | Начало промта |
|---|---|
| `buildings/police.png` | `A small 1940s brick police station with a blue lamp over the entrance and steps` |
| `buildings/hospital.png` | `A small 1940s hospital building with a white facade and an ambulance at the door` |
| `buildings/fire.png` | `A small 1940s fire station with two arched red doors and a hose tower` |
| `buildings/diner.png` | `A small 1940s chrome roadside diner car with a neon sign shape without letters` |

### 5.11 Фишка и реквизит стола (волна 3) ✅

Все предметы: вид строго сверху, прозрачный фон (или белый, я вырежу), мягкая тень снизу.

| Файл | Промт |
|---|---|
| `props/car.png` | `Top-down photograph of a small die-cast metal toy 1940s police sedan, black and white paint, single roof light, orthographic view, isolated on pure white background, soft contact shadow, sepia-tinted --ar 1:1 --style raw` |
| `props/lamp.png` | `Top-down photograph of a brass banker's desk lamp with a green glass shade, isolated on pure white background, sepia-tinted, soft shadow --ar 1:1 --style raw` |
| `props/ashtray.png` | `Top-down photograph of a heavy glass ashtray with a smoldering cigarette and ash, isolated on pure white background, sepia-tinted --ar 1:1 --style raw` |
| `props/cup.png` | `Top-down photograph of a chipped white diner coffee cup with black coffee on a saucer, isolated on pure white background, sepia-tinted --ar 1:1 --style raw` |
| `props/pen.png` | `Top-down photograph of a black vintage fountain pen lying diagonally, isolated on pure white background, sepia-tinted --ar 1:1 --style raw` |
| `props/paperclip.png` | `Top-down macro photograph of a single slightly rusty steel paper clip, isolated on pure white background --ar 1:1 --style raw` |
| `props/pushpin.png` | `Top-down macro photograph of a single red push pin, isolated on pure white background --ar 1:1 --style raw` |
| `props/tape.png` | `Top-down photograph of a short torn strip of yellowed old scotch tape, isolated on pure white background --ar 3:1 --style raw` |

### 5.12 Кабинет, рейтинг, иконка (волна 3) ✅

**`profile/badge.png`**
```
Top-down photograph of a worn brass 1940s police detective shield badge, blank center without numbers or letters, isolated on pure white background, soft shadow, sepia-tinted --ar 1:1 --style raw
```
**`profile/cork.jpg`** — фон рейтинга («доска разыскиваемых»)
```
Seamless tileable texture of an old dark cork board with tiny pin holes, evenly lit, low contrast, top-down --tile --ar 1:1 --style raw
```
**`icon/app.png`** — иконка приложения (читаться должна в 32 px)
```
Minimal bold app icon: a vintage magnifying glass over a single drop of crimson ink on a cream paper card, dark charcoal background, simple shapes, high contrast, centered, no text --ar 1:1
```

### 5.13 Эмблемы групп (необязательно) ✅

Общий промт, подставь предмет: `Small vintage enamel lapel pin in the shape of {предмет}, {цвет} enamel with worn brass edges, top-down, isolated on pure white background, no text --ar 1:1`

| Файл | Предмет | Цвет |
|---|---|---|
| `groups/government.png` | a classical column | navy blue |
| `groups/criminal.png` | a playing card spade | deep red |
| `groups/medical.png` | a medicine bottle | green |
| `groups/service.png` | a serving bell | sky blue |
| `groups/entertainment.png` | a theater mask | rose pink |
| `groups/education.png` | an open book | purple |
| `groups/emergency.png` | a fire bell | orange |
| `groups/business.png` | a coin stack | brown |
| `groups/creative.png` | a paint brush | amber |

---

## 6. Промты портретов: все 54 жителя

Формат: номер и профессия — группа и цвет фона, пол, возраст, телосложение по данным игры → имя файла. Для Midjourney добавь в конец `--ar 1:1 --style raw` (и `--sref` удачного портрета, когда он появится).

**01 · Лоббист** — Власть, фон синий `#3370C7` · Ж, 60, худой → `portraits/p01.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her sixties, grey hair, deep wrinkles, a lobbyist: elegant tailored skirt suit with a fur stole, pearl necklace, shrewd knowing smile. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat deep cobalt blue studio backdrop (#3370C7), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored deep cobalt blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**02 · Судья** — Власть, фон синий `#3370C7` · Ж, 60, крупный → `portraits/p02.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her sixties, grey hair, deep wrinkles, a judge: black judicial robe with a white collar, reading glasses on a chain, stern unreadable face. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat deep cobalt blue studio backdrop (#3370C7), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored deep cobalt blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**03 · Ресторатор** — Сервис, фон голубой `#008EB6` · Ж, 60, средний → `portraits/p03.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her sixties, grey hair, deep wrinkles, a restaurant owner: smart dark dress with a corsage, proud hostess posture, holding a leather-bound menu. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**04 · Информатор** — Криминал, фон красный `#C13C36` · Ж, 20, худой → `portraits/p04.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a street informant: worn trench coat with upturned collar, headscarf, nervous glance over her shoulder. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat deep brick red studio backdrop (#C13C36), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored deep brick red. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**05 · Конгрессмен** — Власть, фон синий `#3370C7` · М, 60, крупный → `portraits/p05.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a congressman: three-piece suit, flag lapel pin, cigar between fingers, smug confident expression. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat deep cobalt blue studio backdrop (#3370C7), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored deep cobalt blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**06 · Коронер** — Медицина, фон зелёный `#318C4C` · М, 60, худой → `portraits/p06.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a coroner: white lab coat over a waistcoat, round wire spectacles, tired heavy-lidded eyes. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted jade green studio backdrop (#318C4C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted jade green. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**07 · Агент** — Творчество и прочие, фон охра `#BD871C` · М, 20, средний → `portraits/p07.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a federal agent: dark suit, narrow tie, fedora, holding up an open badge wallet. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**08 · Ветеран** — Творчество и прочие, фон охра `#BD871C` · М, 40, средний → `portraits/p08.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a war veteran: worn army field jacket with service ribbons, short military haircut, small scar on cheek, haunted stare. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**09 · Журналист** — Образование, фон фиолетовый `#8059BB` · Ж, 20, средний → `portraits/p09.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a newspaper reporter: blouse with rolled sleeves, press card tucked in hat band, pencil behind ear, notepad. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted violet purple studio backdrop (#8059BB), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted violet purple. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**10 · Мэр** — Власть, фон синий `#3370C7` · М, 40, худой → `portraits/p10.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a city mayor: sharp double-breasted suit, carnation in lapel, practiced politician smile. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat deep cobalt blue studio backdrop (#3370C7), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored deep cobalt blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**11 · Дон** — Криминал, фон красный `#C13C36` · М, 60, худой → `portraits/p11.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a mafia boss: pinstripe suit, silk pocket square, heavy gold ring, cold heavy-lidded eyes. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat deep brick red studio backdrop (#C13C36), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored deep brick red. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**12 · Пожарный** — Экстренные службы, фон оранжевый `#C9690C` · М, 40, худой → `portraits/p12.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a firefighter: heavy rubber turnout coat and leather fire helmet, soot smudges on face. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat burnt orange studio backdrop (#C9690C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored burnt orange. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**13 · Бартендер** — Сервис, фон голубой `#008EB6` · Ж, 40, крупный → `portraits/p13.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, a bartender: white shirt, black vest and bow tie, polishing a whiskey glass with a towel. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**14 · Моряк** — Творчество и прочие, фон охра `#BD871C` · М, 20, худой → `portraits/p14.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a navy sailor: navy dress blues with white sailor cap, anchor tattoo on forearm. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**15 · Диспетчер** — Экстренные службы, фон оранжевый `#C9690C` · М, 60, средний → `portraits/p15.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a radio dispatcher: shirt with sleeve garters, bulky headset with microphone. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat burnt orange studio backdrop (#C9690C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored burnt orange. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**16 · Бездомный** — Творчество и прочие, фон охра `#BD871C` · М, 60, худой → `portraits/p16.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a homeless drifter: ragged layered coat, battered hat, unshaven stubble, weary eyes. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**17 · Психиатр** — Медицина, фон зелёный `#318C4C` · М, 60, худой → `portraits/p17.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a psychiatrist: tweed jacket, bow tie, tobacco pipe, neat goatee, round glasses, analytical gaze. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted jade green studio backdrop (#318C4C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted jade green. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**18 · Гангстер** — Криминал, фон красный `#C13C36` · М, 40, средний → `portraits/p18.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a gangster: wide-lapel suit, fedora tilted low, toothpick in mouth, menacing stare. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat deep brick red studio backdrop (#C13C36), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored deep brick red. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**19 · Фотограф** — Развлечения, фон розовый `#BC4B87` · М, 40, крупный → `portraits/p19.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a press photographer: holding a vintage press camera with a flash bulb, rolled sleeves, hat pushed back. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dusty rose pink studio backdrop (#BC4B87), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dusty rose pink. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**20 · Стюардесса** — Сервис, фон голубой `#008EB6` · Ж, 40, худой → `portraits/p20.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, an airline stewardess: fitted uniform jacket, small garrison cap, neat victory-roll hairstyle. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**21 · Монашка** — Творчество и прочие, фон охра `#BD871C` · Ж, 60, крупный → `portraits/p21.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her sixties, grey hair, deep wrinkles, a nun: black habit and white wimple, wooden rosary, serene but watchful face. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**22 · Спекулянт** — Бизнес, фон коричневый `#7E522C` · Ж, 60, средний → `portraits/p22.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her sixties, grey hair, deep wrinkles, a black-market dealer: fur coat over a cheap dress, several flashy rings, sly sideways look. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dark umber brown studio backdrop (#7E522C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dark umber brown. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**23 · Патрульный** — Экстренные службы, фон оранжевый `#C9690C` · М, 20, худой → `portraits/p23.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a beat patrolman: police uniform with peaked cap and badge, whistle on a chain. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat burnt orange studio backdrop (#C9690C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored burnt orange. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**24 · Инспектор** — Экстренные службы, фон оранжевый `#C9690C` · Ж, 20, средний → `portraits/p24.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a plainclothes police inspector: belted trench coat and beret, determined look, small notebook. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat burnt orange studio backdrop (#C9690C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored burnt orange. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**25 · Художница** — Творчество и прочие, фон охра `#BD871C` · Ж, 40, крупный → `portraits/p25.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, a painter: paint-stained smock, beret, paintbrush tucked behind ear. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**26 · Библиотекарь** — Образование, фон фиолетовый `#8059BB` · Ж, 60, худой → `portraits/p26.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her sixties, grey hair, deep wrinkles, a librarian: buttoned cardigan, cat-eye glasses on a chain, hair in a tight bun, holding a book. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted violet purple studio backdrop (#8059BB), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted violet purple. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**27 · Филантроп** — Бизнес, фон коричневый `#7E522C` · М, 40, средний → `portraits/p27.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a philanthropist: tuxedo, white silk scarf, cufflinks, polished gentleman manners. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dark umber brown studio backdrop (#7E522C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dark umber brown. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**28 · Диктор** — Развлечения, фон розовый `#BC4B87` · М, 60, средний → `portraits/p28.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a radio announcer: suit and slicked hair, standing at a vintage ribbon microphone. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dusty rose pink studio backdrop (#BC4B87), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dusty rose pink. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**29 · Аптекарь** — Медицина, фон зелёный `#318C4C` · Ж, 20, крупный → `portraits/p29.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a pharmacist: white pharmacy coat, holding a small brown glass medicine bottle. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted jade green studio backdrop (#318C4C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted jade green. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**30 · Почтальон** — Сервис, фон голубой `#008EB6` · Ж, 40, худой → `portraits/p30.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, a mail carrier: postal uniform with cap, leather mailbag strap across the chest. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**31 · Актриса** — Развлечения, фон розовый `#BC4B87` · Ж, 20, худой → `portraits/p31.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a film actress: satin evening gown, glamorous platinum finger waves, beauty mark. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dusty rose pink studio backdrop (#BC4B87), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dusty rose pink. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**32 · Вдова** — Бизнес, фон коричневый `#7E522C` · Ж, 40, крупный → `portraits/p32.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, a widow in mourning: black dress and black hat with a lace veil over the eyes. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dark umber brown studio backdrop (#7E522C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dark umber brown. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**33 · Бриолинщик** — Сервис, фон голубой `#008EB6` · М, 20, крупный → `portraits/p33.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a greaser: tall pomaded pompadour hair, leather jacket over a white t-shirt, comb in hand. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**34 · Санитар** — Медицина, фон зелёный `#318C4C` · М, 20, средний → `portraits/p34.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a hospital orderly: plain white orderly tunic, closed expression. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted jade green studio backdrop (#318C4C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted jade green. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**35 · Профессор** — Образование, фон фиолетовый `#8059BB` · М, 60, средний → `portraits/p35.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a university professor: tweed jacket with elbow patches, bow tie, spectacles. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted violet purple studio backdrop (#8059BB), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted violet purple. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**36 · Вышибала** — Сервис, фон голубой `#008EB6` · М, 20, крупный → `portraits/p36.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a nightclub bouncer: dark suit stretched over his frame, broken nose, arms crossed. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**37 · Бейсболист** — Развлечения, фон розовый `#BC4B87` · М, 20, крупный → `portraits/p37.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a baseball player: vintage pinstripe baseball uniform and cap, bat resting on shoulder. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dusty rose pink studio backdrop (#BC4B87), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dusty rose pink. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**38 · Посол** — Власть, фон синий `#3370C7` · Ж, 40, средний → `portraits/p38.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, a ambassador: elegant tailored suit with a decoration pin, poised diplomatic expression. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat deep cobalt blue studio backdrop (#3370C7), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored deep cobalt blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**39 · Водитель** — Сервис, фон голубой `#008EB6` · М, 60, крупный → `portraits/p39.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a chauffeur: chauffeur cap and uniform jacket, leather driving gloves. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**40 · Хирург** — Медицина, фон зелёный `#318C4C` · М, 40, худой → `portraits/p40.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a surgeon: surgical gown and cap, cloth mask pulled down to the chin. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted jade green studio backdrop (#318C4C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted jade green. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**41 · Мороженщик** — Сервис, фон голубой `#008EB6` · М, 20, средний → `portraits/p41.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a ice cream vendor: white uniform and paper cap, friendly grin. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**42 · Адвокат** — Творчество и прочие, фон охра `#BD871C` · Ж, 40, худой → `portraits/p42.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, a defense lawyer: sharp pinstripe skirt suit, case files under arm, confident stare. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**43 · Редактор** — Образование, фон фиолетовый `#8059BB` · Ж, 60, крупный → `portraits/p43.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her sixties, grey hair, deep wrinkles, a newspaper editor: green eyeshade visor, rolled sleeves, red pencil, stern face. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted violet purple studio backdrop (#8059BB), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted violet purple. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**44 · Кошатница** — Бизнес, фон коричневый `#7E522C` · Ж, 60, средний → `portraits/p44.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her sixties, grey hair, deep wrinkles, a eccentric cat lady: knitted shawl, hair curlers under a headscarf, holding a cat. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dark umber brown studio backdrop (#7E522C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dark umber brown. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**45 · Прокурор** — Творчество и прочие, фон охра `#BD871C` · М, 40, крупный → `portraits/p45.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a district attorney: dark suit, stern jaw, holding a thick case file. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**46 · Ветеринар** — Медицина, фон зелёный `#318C4C` · М, 60, крупный → `portraits/p46.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his sixties, grey hair, deep wrinkles, a veterinarian: white coat, stethoscope, holding a small dog. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted jade green studio backdrop (#318C4C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted jade green. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**47 · Газетчик** — Образование, фон фиолетовый `#8059BB` · М, 20, худой → `portraits/p47.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young man in his early twenties, smooth skin, a newsboy: flat newsboy cap, suspenders, bundle of newspapers under arm. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted violet purple studio backdrop (#8059BB), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted violet purple. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**48 · Танцовщица** — Развлечения, фон розовый `#BC4B87` · Ж, 20, худой → `portraits/p48.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a nightclub dancer: sequined costume, feather headpiece, stage makeup. Slim build, narrow shoulders, thin face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dusty rose pink studio backdrop (#BC4B87), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dusty rose pink. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**49 · Медсестра** — Медицина, фон зелёный `#318C4C` · Ж, 40, средний → `portraits/p49.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, a nurse: white uniform and starched nurse cap. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat muted jade green studio backdrop (#318C4C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored muted jade green. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**50 · Секретарь** — Творчество и прочие, фон охра `#BD871C` · Ж, 20, крупный → `portraits/p50.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a secretary: blouse with a bow, horn-rimmed glasses, steno pad and pencil. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**51 · Официантка** — Сервис, фон голубой `#008EB6` · Ж, 40, средний → `portraits/p51.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a woman in her mid-forties, first wrinkles around the eyes, a diner waitress: striped uniform dress with small apron and name tag, holding a coffee pot. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat light steel sky blue studio backdrop (#008EB6), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored light steel sky blue. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**52 · Сварщица** — Творчество и прочие, фон охра `#BD871C` · Ж, 20, крупный → `portraits/p52.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a factory welder: work overalls, welding goggles pushed up on forehead, polka-dot bandana. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**53 · Гадалка** — Творчество и прочие, фон охра `#BD871C` · Ж, 20, средний → `portraits/p53.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a young woman in her early twenties, smooth skin, a fortune teller: headscarf with dangling coins, large hoop earrings, mysterious eyes. Average build. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat mustard ochre yellow studio backdrop (#BD871C), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored mustard ochre yellow. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

**54 · Музыкант** — Развлечения, фон розовый `#BC4B87` · М, 40, крупный → `portraits/p54.png`

```
Vintage 1940s police dossier photograph, head-and-shoulders portrait of a man in his mid-forties, first wrinkles around the eyes, a jazz musician: loosened tie, holding a saxophone. Heavyset build, broad shoulders, full round face. Face centered in the frame with headroom, three-quarter view, looking at camera. Solid flat dusty rose pink studio backdrop (#BC4B87), smooth and evenly lit, filling the whole background behind the head and shoulders. Hard single key light from upper left, deep film noir shadows on the face. Hand-tinted vintage photo: the person in sepia-toned black and white, only the backdrop is colored dusty rose pink. Fine film grain, faint emulsion scratches, realistic, sharp focus on eyes. No text, no border, no frame.
```

