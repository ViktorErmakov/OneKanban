const { test, expect } = require('@playwright/test');
const { openBoard } = require('../helpers/board-helper');

const CARD_OVERDUE = '#taskb49a3cd7-3026-11f0-952c-107b4419808b';
const CARD_FUTURE = '#taskb49a3cd9-3026-11f0-952c-107b4419808b';

test.describe('Даты на карточках', () => {
    test('по умолчанию даты на карточках не показываются', async ({ page }) => {
        await openBoard(page, 'four-projects');
        await expect(page.locator('.card__date')).toHaveCount(0);
    });

    test('флаг даты создания показывает только её', async ({ page }) => {
        await openBoard(page, 'four-projects', { showcreationdate: true });
        await expect(page.locator(`${CARD_OVERDUE} .card__date--created`)).toHaveText('создана 01.11.2026');
        await expect(page.locator(`${CARD_FUTURE} .card__date--created`)).toHaveText('создана 02.11.2026');
        await expect(page.locator('.card__date--deadline')).toHaveCount(0);
    });

    test('флаг срока показывает дату и выделяет просрочку', async ({ page }) => {
        await openBoard(page, 'four-projects', { showdeadline: true });
        await expect(page.locator('.card__date--created')).toHaveCount(0);
        const overdue = page.locator(`${CARD_OVERDUE} .card__date--deadline`);
        await expect(overdue).toHaveText('до 01.12.2026');
        await expect(overdue).toHaveClass(/card__date--overdue/);
        const future = page.locator(`${CARD_FUTURE} .card__date--deadline`);
        await expect(future).toHaveText('до 31.12.2026');
        await expect(future).not.toHaveClass(/card__date--overdue/);
    });
});
