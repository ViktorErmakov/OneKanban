# Сайт документации OneKanban

Сайт на [Docusaurus](https://docusaurus.io/). Исходники — этот каталог; демо-доска подтягивается из сборки **`OneKanban-html`**.

## Рекомендуемый способ (из корня репозитория)

```powershell
cd D:\Repo\Kanban_for_1C
npm run build              # доска + Template.bin + demo + documentation/build
npm run build:publish      # то же + выкладка на gh-pages (нужен чистый git)
```

Подробности флагов — в [корневом README](../README.md#сборка) и [`scripts/build-all.js`](../scripts/build-all.js).

## Локальный просмотр только документации

Свежая демо-доска:

```powershell
cd ..\OneKanban-html
npm run build
cd ..\documentation
npm install
npm start
```

## Ручная сборка только этого каталога

```powershell
cd documentation
npm install
npm run build
```

Результат: **`build/`**. Демо: `/demo-board/` (из `static/demo-board`, обновляется при сборке `OneKanban-html`).

## Ручная публикация на gh-pages (запасной вариант)

Если `npm run build:publish` из корня не сработал:

1. Убедиться, что есть свежий `documentation/build` (см. сборку выше; демо — после `npm run build` в `OneKanban-html`).
2. Скопировать **содержимое** `build` во **временную папку вне репозитория**.
3. `git switch gh-pages`.
4. Заменить файлы в **корне** ветки содержимым временной папки (не трогать `.git`).
5. `git add -A`, `git commit -m "Update documentation site"`, `git push origin gh-pages`.
6. `git switch main` (или ваша рабочая ветка).

Сайт: https://viktorermakov.github.io/OneKanban/