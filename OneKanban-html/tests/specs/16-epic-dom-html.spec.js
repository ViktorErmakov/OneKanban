const { test, expect } = require('@playwright/test');
const { readFileSync } = require('fs');
const { resolve } = require('path');

const DIST_PATH = resolve(__dirname, '../../dist/index.html');

/**
 * Имитация разметки 1С: связи только через class / data-* / атрибуты, без JSON epic-tasks-data.
 */
async function openBoardFromDomAttributes(page) {
    let html = readFileSync(DIST_PATH, 'utf-8');
    const epicUuid = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
    const childUuid = '11111111-2222-3333-4444-555555555555';
    const remoteUuid = '99999999-8888-7777-6666-555555555555';
    const epicClass = 'epictask' + epicUuid.replace(/-/g, '');
    const projectId = 'projectaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

    const card = (id, classes, attrs, title, text) =>
        `<div class="${classes}" id="${id}" draggable="true" ${attrs}>` +
        `<div class="card__header"><div class="tag_task"></div><a class="card__link" href="#">${title}</a></div>` +
        `<div class="card__text"><span>${text}</span></div></div>`;

    const headers =
        `<div class="block_header"><strong class="kanban-block__name">Зарегистрирована</strong><strong class="kanban-block__number">0</strong></div>` +
        `<div class="block_header"><strong class="kanban-block__name">В работе</strong><strong class="kanban-block__number">0</strong></div>`;

    const blocks =
        `<div class="kanban_body">` +
        `<div class="kanban-block" id="status-registered" fullNameObjectStatus="Справочник.канбан_СтатусыЗадач">` +
        card(
            'task' + epicUuid,
            `card ${projectId} is-epic ${epicClass}`,
            `isEpic="true" data-is-epic="true" epicId="task${epicUuid}" data-epic-id="task${epicUuid}" epicCode="10" data-epic-code="10" taskCode="10" fullNameObjectTask="Справочник.канбан_Задачи"`,
            'Задача №10',
            'Главный эпик'
        ) +
        card(
            'task' + childUuid,
            `card ${projectId} ${epicClass}`,
            `isEpic="false" data-is-epic="false" epicId="task${epicUuid}" data-epic-id="task${epicUuid}" epicCode="10" data-epic-code="10" taskCode="11" fullNameObjectTask="Справочник.канбан_Задачи"`,
            'Задача №11',
            'Дочерняя в той же колонке'
        ) +
        `</div>` +
        `<div class="kanban-block" id="status-progress" fullNameObjectStatus="Справочник.канбан_СтатусыЗадач">` +
        card(
            'task' + remoteUuid,
            `card ${projectId} ${epicClass}`,
            `isEpic="false" data-is-epic="false" epicId="task${epicUuid}" data-epic-id="task${epicUuid}" epicCode="10" data-epic-code="10" taskCode="15" fullNameObjectTask="Справочник.канбан_Задачи"`,
            'Задача №15',
            'Дочерняя в другой колонке'
        ) +
        `</div></div>`;

    const settings = JSON.stringify({
        theme: 'light',
        grouping: '',
        executorfilter: [],
        projectfilter: [projectId],
        urgencyfilter: [],
        cardtypefilter: [],
        currentuserid: 'user-admin',
        currentusername: 'Администратор',
        urgencylevels: [],
        urgencysettings: {},
    });
    const projects = JSON.stringify([{ id: projectId, name: 'Проект', color: 'rgb(28, 85, 174)' }]);

    html = html.replace(/(<script[^>]*id="projects-data"[^>]*>)\s*\[\]\s*(<\/script>)/, `$1${projects}$2`);
    html = html.replace(/(<script[^>]*id="board-settings"[^>]*>)\s*\{\}\s*(<\/script>)/, `$1${settings}$2`);
    html = html.replace(/(<div\s+id="kanban_header"[^>]*>)\s*(<\/div>)/, `$1${headers}$2`);
    html = html.replace(/(<div\s+id="kanban-board"[^>]*>)\s*(<\/div>)/, `$1${blocks}$2`);

    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    return { epicUuid, childUuid, remoteUuid };
}

test.describe('Эпики только по HTML-атрибутам (как из 1С)', () => {
    test('из data-epic-id / is-epic / epictask собирается стопка без рамки', async ({ page }) => {
        const ids = await openBoardFromDomAttributes(page);

        const stack = page.locator('#status-registered .epic-stack');
        await expect(stack).toHaveCount(1);
        await expect(stack).toBeVisible();

        const borderHidden = await stack.evaluate((el) => {
            const style = window.getComputedStyle(el);
            const color = style.borderTopColor || '';
            return color === 'rgba(0, 0, 0, 0)' || color === 'transparent';
        });
        expect(borderHidden).toBeTruthy();

        await expect(stack.locator('.card')).toHaveCount(2);
        await expect(page.locator(`#task${ids.epicUuid}`)).toHaveClass(/card--epic/);
        // JS нормализует epicId без дефисов для стабильного сравнения
        const normalizedEpicId = 'task' + ids.epicUuid.replace(/-/g, '');
        await expect(page.locator(`#task${ids.epicUuid}`)).toHaveAttribute('data-epic-id', normalizedEpicId);

        const remote = page.locator(`#task${ids.remoteUuid}`);
        await expect(remote.locator('xpath=ancestor::div[contains(@class,"epic-stack")]')).toHaveCount(0);
        await expect(remote).toHaveAttribute('data-epic-id', normalizedEpicId);
    });

    test('hover по атрибутам — линия и обводка удалённой задачи рисуются', async ({ page }) => {
        const ids = await openBoardFromDomAttributes(page);

        await page.locator(`#task${ids.epicUuid}`).hover();

        const line = page.locator('#epic-links-overlay .epic-link-path');
        await expect(line).toHaveCount(1);
        const box = await line.boundingBox();
        expect(box).toBeTruthy();
        expect(box.width).toBeGreaterThan(10);

        await expect(page.locator(`#task${ids.remoteUuid}`)).toHaveClass(/card--epic-remote-link/);
        await expect(page.locator(`#task${ids.epicUuid} .card__epic-crown`)).toHaveCount(1);

        // Уход с главной задачи снимает линии
        await page.locator('.command_panel').hover();
        await expect(page.locator('#epic-links-overlay .epic-link-path')).toHaveCount(0);
        await expect(page.locator(`#task${ids.remoteUuid}`)).not.toHaveClass(/card--epic-remote-link/);
    });
});
