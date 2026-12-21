/**
 * Переносит *.snapshot.txt в макеты Управление_задачами.YAXUNIT/src/CommonTemplates/<имя>/Template.txt
 *
 * Снимки 1С пишет в <projectPath YAXUnit>/yaxunit-html-snapshots/test_templates/ (см. канбан_Тесты.КаталогСнимковHTMLДляМакетов).
 * Скрипт читает снимки только из каталога репозитория:
 *   <корень репо>/yaxunit-html-snapshots/test_templates/
 * (ожидается projectPath = корень Kanban_for_1C в настройках YAXUnit).
 *
 * Запуск из каталога OneKanban-html:
 *   npm run yaxunit:apply-snapshots
 * Имя yaxunit:apply-snapshots — ключ в package.json → "scripts", не имя файла.
 *
 * Опции: --dry-run — только список файлов без записи
 *
 * Перед записью текст нормализуется так же, как в тесте: v8config и GUID пользователей базы
 * заменяются на устойчивые токены (см. normalize-yaxunit-html.js).
 * После записи: F5 на YAXUNIT и обновите конфигурацию БД — см. yaxunit-html-snapshots/README.md.
 * Без --dry-run в конце вызывается verify-yaxunit-html-snapshots.js.
 */
const { readdirSync, readFileSync, writeFileSync, existsSync, statSync } = require('fs');
const { join } = require('path');
const { spawnSync } = require('child_process');
const { normalizeYaxunitHtml } = require('./normalize-yaxunit-html');

const REPO_ROOT = join(__dirname, '..', '..');

const SNAPSHOT_DIR = join(REPO_ROOT, 'yaxunit-html-snapshots', 'test_templates');

const TEMPLATES_ROOT = join(
    REPO_ROOT,
    'Управление_задачами.YAXUNIT',
    'src',
    'CommonTemplates'
);

const SUFFIX = '.snapshot.txt';
const dryRun = process.argv.includes('--dry-run');

/**
 * @returns {Map<string, string>} имя макета (без суффикса) -> полный путь к .snapshot.txt
 */
function collectSnapshotFiles() {
    const byName = new Map();
    if (!existsSync(SNAPSHOT_DIR) || !statSync(SNAPSHOT_DIR).isDirectory()) {
        return byName;
    }
    for (const n of readdirSync(SNAPSHOT_DIR)) {
        if (!n.endsWith(SUFFIX)) {
            continue;
        }
        const templateName = n.slice(0, -SUFFIX.length);
        byName.set(templateName, join(SNAPSHOT_DIR, n));
    }
    return byName;
}

function main() {
    const byName = collectSnapshotFiles();

    if (byName.size === 0) {
        if (!existsSync(SNAPSHOT_DIR)) {
            console.log('Каталог снимков ещё не создан:');
            console.log(' ', SNAPSHOT_DIR);
            console.log('Сначала прогоните YAXUnit-тесты доски (ПроверитьТекстHTMLКанбанДоски) с projectPath = корень репозитория.');
        } else {
            console.log('Нет файлов *' + SUFFIX + ' в:', SNAPSHOT_DIR);
        }
        process.exit(0);
    }

    let applied = 0;
    let skipped = 0;

    for (const [templateName, fromPath] of byName) {
        const toDir = join(TEMPLATES_ROOT, templateName);
        const toPath = join(toDir, 'Template.txt');

        if (!existsSync(toDir) || !statSync(toDir).isDirectory()) {
            console.warn('Пропуск (нет папки макета):', templateName);
            skipped += 1;
            continue;
        }

        const body = normalizeYaxunitHtml(readFileSync(fromPath, 'utf8'));
        if (dryRun) {
            console.log('[dry-run]', fromPath, '->', toPath, '(' + body.length + ' chars)');
        } else {
            writeFileSync(toPath, body, 'utf8');
            console.log('OK', templateName, '<-', fromPath);
        }
        applied += 1;
    }

    console.log(
        dryRun ? `Dry-run: ${applied} файл(ов), пропущено ${skipped}` : `Готово: ${applied} макет(ов), пропущено ${skipped}`
    );
    if (!dryRun && applied > 0) {
        console.log('');
        console.log(
            'EDT: F5 на проекте Управление_задачами.YAXUNIT, затем «Конфигурация → Обновить конфигурацию базы данных» для тестовой ИБ.'
        );
        const verify = spawnSync(process.execPath, [join(__dirname, 'verify-yaxunit-html-snapshots.js')], {
            stdio: 'inherit',
            cwd: join(__dirname, '..'),
        });
        if (verify.status !== 0) {
            process.exit(verify.status || 1);
        }
    }
}

main();
