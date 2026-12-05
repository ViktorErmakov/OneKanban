const { test, expect } = require('@playwright/test');
const { readFileSync, existsSync } = require('fs');
const { resolve } = require('path');
const { openBoard } = require('../helpers/board-helper');

const EPIC1 = 'taskb49a3cd7-3026-11f0-952c-107b4419808b';
const EPIC1_CHILD_LOCAL = 'taskb49a3cd9-3026-11f0-952c-107b4419808b';
const EPIC1_CHILD_REMOTE = 'taskb49a3cdf-3026-11f0-952c-107b4419808b';
const STATUS_REGISTERED = 'a1ca3366-c296-11ee-93e4-107b4419808b';
const DEMO_PATH = resolve(__dirname, '../../../documentation/static/demo-board/index.html');

async function stackBorderVisible(locator) {
    return locator.evaluate((el) => {
        const style = window.getComputedStyle(el);
        const inline = el.style.border || '';
        const width = parseFloat(style.borderTopWidth || '0');
        const color = style.borderTopColor || '';
        return (width >= 1 || /solid/i.test(inline)) && color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent';
    });
}

test.describe('Эпики в фикстуре демо (four-projects)', () => {
    test('четыре стопки эпиков, корона на главных задачах', async ({ page }) => {
        await openBoard(page, 'four-projects');

        await expect(page.locator('.epic-stack')).toHaveCount(4);
        await expect(page.locator('.card--epic .card__epic-crown')).toHaveCount(4);
        await expect(page.locator(`#${EPIC1}`)).toHaveClass(/is-epic/);
        await expect(page.locator(`#${EPIC1} .card__epic-crown`)).toHaveCount(1);

        const firstStack = page.locator(`#${STATUS_REGISTERED} .epic-stack`);
        await expect(firstStack).toHaveCount(1);
        expect(await stackBorderVisible(firstStack)).toBeFalsy();

        const stackedIds = await firstStack.locator('.card').evaluateAll((cards) => cards.map((c) => c.id));
        expect(stackedIds[0]).toBe(EPIC1);
        expect(stackedIds).toContain(EPIC1_CHILD_LOCAL);
        expect(stackedIds).not.toContain(EPIC1_CHILD_REMOTE);
    });

    test('hover на главную задачу демо подсвечивает задачу в другой колонке без линии', async ({ page }) => {
        await openBoard(page, 'four-projects');

        await expect(page.locator(`#${EPIC1_CHILD_REMOTE}`)).not.toHaveClass(/card--epic-remote-link/);

        await page.locator(`#${EPIC1}`).hover();
        await expect(page.locator('#kanban-board')).toHaveClass(/kanban-board--epic-focus/);
        await expect(page.locator(`#${STATUS_REGISTERED} .epic-stack`)).toHaveClass(/epic-stack--active/);
        expect(await stackBorderVisible(page.locator(`#${STATUS_REGISTERED} .epic-stack`))).toBeTruthy();
        await expect(page.locator('.epic-link-path')).toHaveCount(0);
        await expect(page.locator(`#${EPIC1_CHILD_REMOTE}`)).toHaveClass(/card--epic-remote-link/);

        await page.locator('.command_panel').hover();
        await expect(page.locator('.epic-link-path')).toHaveCount(0);
        await expect(page.locator(`#${EPIC1_CHILD_REMOTE}`)).not.toHaveClass(/card--epic-remote-link/);
    });
});

test.describe('Собранная демо-страница documentation/static/demo-board', () => {
    test('после сборки на демо видны стопки эпиков и корона', async ({ page }) => {
        test.skip(!existsSync(DEMO_PATH), 'Сначала npm run build (генерирует demo-board)');

        const html = readFileSync(DEMO_PATH, 'utf-8');
        await page.setContent(html, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);

        await expect(page.locator('.epic-stack')).toHaveCount(4);
        await expect(page.locator('.card--epic .card__epic-crown')).toHaveCount(4);
        await expect(page.locator(`#${EPIC1}`)).toHaveClass(/is-epic/);

        await page.locator(`#${EPIC1}`).hover();
        await expect(page.locator('.epic-link-path')).toHaveCount(0);
        await expect(page.locator(`#${EPIC1_CHILD_REMOTE}`)).toHaveClass(/card--epic-remote-link/);
    });

    test('на демо есть задачи только с датой создания, только со сроком и с обеими датами', async ({ page }) => {
        test.skip(!existsSync(DEMO_PATH), 'Сначала npm run build (генерирует demo-board)');

        const html = readFileSync(DEMO_PATH, 'utf-8');
        await page.setContent(html, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);

        const onlyCreated = page.locator('#taskb49a3cdb-3026-11f0-952c-107b4419808b');
        await expect(onlyCreated.locator('.card__date--created')).toHaveText('создана 03.11.2026');
        await expect(onlyCreated.locator('.card__date--deadline')).toHaveCount(0);

        const both = page.locator(`#${EPIC1}`);
        await expect(both.locator('.card__date--created')).toHaveText('создана 01.11.2026');
        await expect(both.locator('.card__date--deadline')).toHaveText('до 01.12.2026');
        await expect(both.locator('.card__date--deadline')).toHaveClass(/card__date--overdue/);

        const onlyDeadline = page.locator('#taskb49a3cdd-3026-11f0-952c-107b4419808b');
        await expect(onlyDeadline.locator('.card__date--created')).toHaveCount(0);
        await expect(onlyDeadline.locator('.card__date--deadline')).toHaveText('до 15.12.2026');
    });
});
