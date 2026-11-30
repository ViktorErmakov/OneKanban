/**
 * Полная сборка OneKanban из корня репозитория:
 *  1) OneKanban-html → dist + documentation/static/demo-board
 *  2) копирование dist → Template.bin макета доски
 *  3) documentation → build
 *  4) опционально --publish: выкладка documentation/build в ветку gh-pages
 *
 * Использование:
 *   npm run build
 *   npm run build -- --skip-install
 *   npm run build -- --board-only
 *   npm run build -- --docs-only
 *   npm run build:publish
 *   npm run build:publish -- --no-push   # commit на gh-pages без push
 */

const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BOARD_DIR = path.join(ROOT, 'OneKanban-html');
const DOCS_DIR = path.join(ROOT, 'documentation');
const DIST_HTML = path.join(BOARD_DIR, 'dist', 'index.html');
const TEMPLATE_BIN = path.join(
    ROOT,
    'Configuration.Kanban_for_1C',
    'src',
    'DataProcessors',
    'Канбан_Доска_HTML',
    'Templates',
    'ШаблонКанбанДоскаHTML',
    'Template.bin'
);
const DOCS_BUILD = path.join(DOCS_DIR, 'build');

const args = new Set(process.argv.slice(2));
const SKIP_INSTALL = args.has('--skip-install');
const BOARD_ONLY = args.has('--board-only');
const DOCS_ONLY = args.has('--docs-only');
const PUBLISH = args.has('--publish');
const NO_PUSH = args.has('--no-push');

function log(msg) {
    console.log(`\n=== ${msg} ===`);
}

function fail(msg) {
    console.error(`\n[build-all] ${msg}`);
    process.exit(1);
}

function resolveCmd(command) {
    if (process.platform === 'win32' && command === 'npm') return 'npm.cmd';
    if (process.platform === 'win32' && command === 'git') return 'git.exe';
    return command;
}

function run(command, cwd, extraArgs = []) {
    const cmd = resolveCmd(command);
    const result = spawnSync(cmd, extraArgs, {
        cwd,
        stdio: 'inherit',
        env: process.env,
        windowsHide: true,
    });
    if (result.error) {
        fail(`${command} ${extraArgs.join(' ')}: ${result.error.message}`);
    }
    if (result.status !== 0) {
        fail(`${command} ${extraArgs.join(' ')} завершился с кодом ${result.status}`);
    }
}

function runGit(gitArgs, cwd = ROOT) {
    const result = spawnSync(resolveCmd('git'), gitArgs, {
        cwd,
        encoding: 'utf8',
        windowsHide: true,
    });
    if (result.error) {
        fail(`git ${gitArgs.join(' ')}: ${result.error.message}`);
    }
    if (result.status !== 0) {
        fail(`git ${gitArgs.join(' ')}:\n${result.stderr || result.stdout || ''}`);
    }
    return (result.stdout || '').trim();
}

function ensureNpmInstall(dir, label) {
    const nodeModules = path.join(dir, 'node_modules');
    if (SKIP_INSTALL && fs.existsSync(nodeModules)) {
        console.log(`[build-all] --skip-install: пропускаю npm install (${label})`);
        return;
    }
    if (!fs.existsSync(path.join(dir, 'package.json'))) {
        fail(`Нет package.json в ${dir}`);
    }
    log(`npm install (${label})`);
    run('npm', dir, ['install']);
}

function buildBoard() {
    ensureNpmInstall(BOARD_DIR, 'OneKanban-html');
    log('Сборка OneKanban-html (webpack + demo-board)');
    run('npm', BOARD_DIR, ['run', 'build']);

    if (!fs.existsSync(DIST_HTML)) {
        fail(`Не найден ${DIST_HTML}`);
    }

    log('Копирование dist → Template.bin');
    fs.mkdirSync(path.dirname(TEMPLATE_BIN), { recursive: true });
    fs.copyFileSync(DIST_HTML, TEMPLATE_BIN);
    console.log(`Обновлён: ${TEMPLATE_BIN}`);
}

function buildDocs() {
    ensureNpmInstall(DOCS_DIR, 'documentation');
    log('Сборка сайта документации (Docusaurus)');
    run('npm', DOCS_DIR, ['run', 'build']);

    if (!fs.existsSync(DOCS_BUILD)) {
        fail(`Не найден каталог ${DOCS_BUILD}`);
    }
}

function copyDirContents(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
        const from = path.join(src, entry.name);
        const to = path.join(dest, entry.name);
        if (entry.isDirectory()) {
            copyDirContents(from, to);
        } else if (entry.isFile()) {
            fs.copyFileSync(from, to);
        }
    }
}

function emptyDirExceptGit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === '.git') continue;
        const full = path.join(dir, entry.name);
        fs.rmSync(full, { recursive: true, force: true });
    }
}

function publishGhPages() {
    if (!fs.existsSync(DOCS_BUILD)) {
        fail('Нет documentation/build — сначала соберите документацию');
    }

    log('Публикация на gh-pages');

    const status = runGit(['status', '--porcelain']);
    if (status) {
        fail(
            'Рабочее дерево git не чистое. Закоммитьте или спрячьте изменения перед --publish.\n' +
                status
        );
    }

    const startBranch = runGit(['rev-parse', '--abbrev-ref', 'HEAD']);
    if (startBranch === 'gh-pages') {
        fail('Уже на ветке gh-pages. Переключитесь на main (или рабочую) и запустите снова.');
    }

    const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'onekanban-docs-'));
    console.log(`Временная копия build → ${staging}`);
    copyDirContents(DOCS_BUILD, staging);

    try {
        runGit(['switch', 'gh-pages']);
        emptyDirExceptGit(ROOT);
        copyDirContents(staging, ROOT);

        runGit(['add', '-A']);
        const staged = runGit(['status', '--porcelain']);
        if (!staged) {
            console.log('На gh-pages нет изменений относительно текущей публикации.');
        } else {
            runGit(['commit', '-m', 'Update documentation site']);
            if (NO_PUSH) {
                console.log('Коммит создан. Push пропущен (--no-push).');
            } else {
                log('git push origin gh-pages');
                run('git', ROOT, ['push', 'origin', 'gh-pages']);
            }
        }
    } finally {
        runGit(['switch', startBranch]);
        fs.rmSync(staging, { recursive: true, force: true });
        console.log(`Вернулись на ветку ${startBranch}`);
    }
}

function main() {
    console.log(`[build-all] корень: ${ROOT}`);

    if (BOARD_ONLY && DOCS_ONLY) {
        fail('Нельзя одновременно --board-only и --docs-only');
    }

    if (!DOCS_ONLY) {
        buildBoard();
    }

    if (!BOARD_ONLY) {
        buildDocs();
    }

    if (PUBLISH) {
        if (BOARD_ONLY) {
            fail('--publish нельзя с --board-only (нужен documentation/build)');
        }
        publishGhPages();
    }

    log('Готово');
    if (!BOARD_ONLY) {
        console.log(`Сайт: ${DOCS_BUILD}`);
    }
    if (!DOCS_ONLY) {
        console.log(`Макет доски: ${TEMPLATE_BIN}`);
        console.log(`Демо: ${path.join(DOCS_DIR, 'static', 'demo-board', 'index.html')}`);
    }
    if (PUBLISH && !NO_PUSH) {
        console.log('Документация запушена в gh-pages: https://viktorermakov.github.io/OneKanban/');
    }
}

main();
