const { test, expect } = require('@playwright/test');
const { openBoard } = require('../helpers/board-helper');

async function stackBorderVisible(locator) {
    return locator.evaluate((el) => {
        const style = window.getComputedStyle(el);
        const inline = el.style.border || '';
        const width = parseFloat(style.borderTopWidth || '0');
        const color = style.borderTopColor || '';
        return (width >= 1 || /solid/i.test(inline)) && color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent';
    });
}

test.describe('Стопка эпика по атрибутам карточек', () => {
    test('эпик и задачи одной колонки — общая видимая рамка', async ({ page }) => {
        await openBoard(page, 'epic-stack');

        const registeredStack = page.locator('#status-registered .epic-stack');
        await expect(registeredStack).toHaveCount(1);
        await expect(registeredStack).toBeVisible();
        expect(await stackBorderVisible(registeredStack)).toBeTruthy();

        const stackedIds = await registeredStack.locator('.card').evaluateAll((cards) => cards.map((card) => card.id));
        expect(stackedIds).toEqual([
            'task-epic-main',
            'task-child-high-code',
            'task-child-planned',
            'task-child-no-urgency',
        ]);

        await expect(registeredStack.locator('.card--epic .card__epic-crown')).toHaveCount(1);
        await expect(registeredStack.locator('.card__epic-badge')).toHaveCount(0);
        await expect(page.locator('.card__epic-label')).toHaveCount(0);
        await expect(page.locator('#task-orphan').locator('xpath=ancestor::div[contains(@class,"epic-stack")]')).toHaveCount(0);
        await expect(page.locator('#task-epic-main')).toHaveClass(/is-epic/);
        await expect(page.locator('#task-epic-main')).toHaveAttribute('data-is-epic', 'true');
    });

    test('задача в другой колонке без hover не обводится', async ({ page }) => {
        await openBoard(page, 'epic-stack');

        const foreignCard = page.locator('#task-child-other-column');
        await expect(foreignCard.locator('.card__epic-label')).toHaveCount(0);
        await expect(foreignCard.locator('.card__epic-crown')).toHaveCount(0);
        await expect(foreignCard).toHaveAttribute('data-epic-id', /task-epic-main|taskepicmain/i);
        await expect(foreignCard).not.toHaveClass(/card--epic-remote-link/);
        await expect(foreignCard.locator('xpath=ancestor::div[contains(@class,"epic-stack")]')).toHaveCount(0);
        await expect(page.locator('#status-progress .epic-stack')).toHaveCount(0);
    });

    test('hover на главную задачу — линия и временная рамка; на дочернюю — нет', async ({ page }) => {
        await openBoard(page, 'epic-stack');

        // Наведение на дочернюю в той же стопке не рисует линии
        await page.locator('#task-child-planned').hover();
        await expect(page.locator('#epic-links-overlay .epic-link-path')).toHaveCount(0);

        await page.locator('#task-epic-main').hover();

        const board = page.locator('#kanban-board');
        await expect(board).toHaveClass(/kanban-board--epic-focus/);
        await expect(page.locator('#status-registered .epic-stack')).toHaveClass(/epic-stack--active/);

        const overlay = page.locator('#epic-links-overlay');
        await expect(overlay).toBeVisible();
        await expect(overlay.locator('.epic-link-path')).toHaveCount(1);

        const pathBox = await overlay.locator('.epic-link-path').boundingBox();
        expect(pathBox).toBeTruthy();
        expect(pathBox.width).toBeGreaterThan(20);

        const remote = page.locator('#task-child-other-column');
        await expect(remote).toHaveClass(/card--epic-remote-link/);

        await page.locator('#task-orphan').hover();
        await expect(overlay.locator('.epic-link-path')).toHaveCount(0);
        await expect(remote).not.toHaveClass(/card--epic-remote-link/);
        await expect(board).not.toHaveClass(/kanban-board--epic-focus/);
        await expect(page.locator('#status-registered .epic-stack')).not.toHaveClass(/epic-stack--active/);
    });
});
