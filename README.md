# OneKanban

Канбан доска для платформы 1С написанная на HTML/CSS/JS.

Документация https://viktorermakov.github.io/OneKanban/

Новости 1С: ![сайт](documentation/static/img/logos/news.png) [сайт](https://enterprisehub.dev) и ![Telegram-канал](documentation/static/img/logos/telegram.png) [Telegram-канал](https://t.me/Ones_News).

Рядом развиваются ![OneSniffer](documentation/static/img/logos/onesniffer.png) [OneSniffer](https://github.com/ViktorErmakov/OneSniffer) — HTTP внутри 1С: запрос, ответ, повтор и curl ([Инфостарт](https://infostart.ru/1c/tools/2747087/)) — и ![Conversion 3 Plus](documentation/static/img/logos/conversion.png) [Conversion 3 Plus](https://github.com/ViktorErmakov/Conversion-3-Plus) — консоль кода в Конвертации данных 3.1 ([Инфостарт](https://infostart.ru/public/1289837/)).

## Сборка

Из **корня** репозитория одной командой (фронт → демо → `Template.bin` → сайт документации):

```powershell
cd D:\Repo\Kanban_for_1C
npm run build
```

Скрипт [`scripts/build-all.js`](scripts/build-all.js) сам делает `npm install` в подпроектах (если нужно), собирает **`OneKanban-html`**, копирует `dist/index.html` в макет **`ШаблонКанбанДоскаHTML/Template.bin`**, затем собирает **`documentation`** в `documentation/build`.

Полезные варианты:

```powershell
npm run build -- --skip-install   # не вызывать npm install
npm run build:board               # только доска + Template.bin + demo
npm run build:docs                # только documentation (нужна уже свежая demo)
npm run build:publish             # сборка + выкладка в ветку gh-pages + push
npm run build:publish -- --no-push  # commit на gh-pages без push
```

`--publish` требует **чистого** git-дерева (без незакоммиченных правок), переключается на `gh-pages`, заменяет корень ветки содержимым `documentation/build`, коммитит, пушит и возвращает исходную ветку. Запускать из **корня** репозитория, не из `documentation/`.

После обновления `Template.bin` в EDT обновите ресурсы макета / перезапустите, как обычно.

Проверка фронта отдельно: `cd OneKanban-html` → `npm test`.  
Эталоны YAXUnit: `npm run yaxunit:apply-snapshots` в `OneKanban-html`, затем F5 на **`Управление_задачами.YAXUNIT`** — см. [`documentation/docs/Разработка/Сборка-OneKanban-html.md`](documentation/docs/Разработка/Сборка-OneKanban-html.md).

### Ручная публикация на gh-pages (если скрипт не сработал)

1. Собрать сайт (из корня `npm run build` или вручную: `OneKanban-html` → `npm run build`, затем `documentation` → `npm run build`).
2. Скопировать **содержимое** `documentation/build` во **временную папку вне репозитория** (например `D:\Temp\onekanban-docs-build`).
3. Переключиться на ветку: `git switch gh-pages`.
4. Заменить файлы в **корне** ветки содержимым временной папки (`.git` не трогать).
5. Закоммитить и запушить:
   ```powershell
   git add -A
   git commit -m "Update documentation site"
   git push origin gh-pages
   ```
6. Вернуться на рабочую ветку: `git switch main` (или ваша ветка).

Живой сайт: https://viktorermakov.github.io/OneKanban/  
Краткая памятка по документации: [`documentation/README.md`](documentation/README.md).

![image](https://infostart.ru/bitrix/templates/sandbox_empty/assets/tpl/abo/img/logo.svg)
https://infostart.ru/1c/tools/2398094

## Статистика использования

По умолчанию при каждом открытии канбан-доски **сервер 1С** отправляет один HTTP-запрос в [Яндекс.Метрику](https://yandex.ru/support/metrica/) (`mc.yandex.ru`). Это не браузерный счётчик — запрос инициируется из расширения. Ошибки сети **не мешают** работе доски.

| | |
|---|---|
| **Куда** | `mc.yandex.ru` (протокол Measurement Protocol) |
| **Что** | Факт открытия доски; псевдоним «пользователь в этой базе» (19 цифр `ClientID` из GUID ИБ и пользователя 1С); служебные параметры счётчика |
| **Зачем** | Оценить использование расширения и показывать агрегированную статистику на сайте проекта |
| **Чего нет** | Имён, логинов, задач, проектов, статусов, настроек и любых бизнес-данных |

**Как отключить:** на доске нажмите **Настройки** → вкладка **Глобальные** → включите **«Отключить отправку статистики»**. Настройка действует для **всех пользователей** информационной базы и сохраняется сразу при переключении. Альтернатива для администраторов — блокировка исходящих соединений к `mc.yandex.ru` на уровне сети.

Подробнее — в [документации](https://viktorermakov.github.io/OneKanban/docs/ПользовательскаяДокументация/userSettings#отключить-отправку-статистики).

## Star History

<a href="https://www.star-history.com/?repos=ViktorErmakov%2FOneKanban&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=ViktorErmakov/OneKanban&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=ViktorErmakov/OneKanban&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=ViktorErmakov/OneKanban&type=date&legend=top-left" />
 </picture>
</a>
