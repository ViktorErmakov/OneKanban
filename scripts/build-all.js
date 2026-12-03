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
    const err = new Error(msg);
    err.fatalBuild = true;
    throw err;
}

function run(command, cwd, extraArgs = []) {
    // На Windows npm/git — .cmd-обёртки: без shell часто EINVAL; с shell:true достаточно имени «npm»/«git».
    const isWin = process.platform === 'win32';
    const result = spawnSync(command, extraArgs, {
        cwd,
        stdio: 'inherit',
        env: process.env,
        shell: isWin,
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
    // shell: false — иначе Windows режет «git commit -m Update documentation site» на лишние pathspec.
    const result = spawnSync('git', gitArgs, {
        cwd,
        encoding: 'utf8',
        shell: false,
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
        if (entry.name === '.git' || entry.name === '.gitignore') continue;
        const full = path.join(dir, entry.name);
        fs.rmSync(full, { recursive: true, force: true });
    }
}

function commitsAheadOfOriginGhPages() {
    // origin/gh-pages может быть недоступен без сети/ключей — тогда считаем, что push нужен.
    const result = spawnSync(
        'git',
        ['rev-list', '--count', 'origin/gh-pages..gh-pages'],
        {
            cwd: ROOT,
            encoding: 'utf8',
            shell: process.platform === 'win32',
            windowsHide: true,
        }
    );
    if (result.status !== 0) return 1;
    return parseInt((result.stdout || '0').trim(), 10) || 0;
}

/** @returns {{ committed: boolean, pushed: boolean }} */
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

    let committed = false;
    let pushed = false;

    try {
        runGit(['switch', 'gh-pages']);
        emptyDirExceptGit(ROOT);
        copyDirContents(staging, ROOT);

        runGit(['add', '-A']);
        const staged = runGit(['status', '--porcelain']);
        if (!staged) {
            console.log('Новых файлов для коммита нет (локальный gh-pages уже совпадает с build).');
        } else {
            runGit(['commit', '-m', 'Update documentation site']);
            committed = true;
        }

        const ahead = commitsAheadOfOriginGhPages();
        if (NO_PUSH) {
            console.log(
                committed
                    ? 'Коммит создан. Push пропущен (--no-push).'
                    : `Push пропущен (--no-push). Локально gh-pages впереди origin на ${ahead} коммит(ов).`
            );
        } else if (committed || ahead > 0) {
            // Даже без нового коммита пушим незапушенные локальные коммиты.
            log(`git push origin gh-pages (ahead=${ahead}${committed ? ', +новый коммит' : ''})`);
            run('git', ROOT, ['push', 'origin', 'gh-pages']);
            pushed = true;
        } else {
            console.log('Нечего пушить: локальный gh-pages совпадает с origin/gh-pages.');
        }
    } finally {
        runGit(['switch', startBranch]);
        fs.rmSync(staging, { recursive: true, force: true });
        console.log(`Вернулись на ветку ${startBranch}`);
    }

    return { committed, pushed };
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

    let publishResult = null;
    if (PUBLISH) {
        if (BOARD_ONLY) {
            fail('--publish нельзя с --board-only (нужен documentation/build)');
        }
        publishResult = publishGhPages();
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
        if (publishResult && publishResult.pushed) {
            console.log('Документация запушена в gh-pages: https://viktorermakov.github.io/OneKanban/');
        } else {
            console.log(
                'Внимание: push на origin/gh-pages не выполнен. Локальный коммит мог остаться только у вас.\n' +
                    'Проверьте SSH-доступ и выполните вручную:\n' +
                    '  git push origin gh-pages'
            );
        }
    }
}

try {
    main();
} catch (err) {
    if (err && err.fatalBuild) process.exit(1);
    throw err;
}
