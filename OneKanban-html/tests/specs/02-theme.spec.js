const { test, expect } = require('@playwright/test');
const { openBoard, getV8Calls, clearV8Calls } = require('../helpers/board-helper');

test.describe('Переключение темы', () => {
    test('по умолчанию светлая тема', async ({ page }) => {
        await openBoard(page, 'four-projects');
        await expect(page.locator('#wrapper')).not.toHaveClass(/dark-theme/);
    });

    test('клик переключает на тёмную тему', async ({ page }) => {
        await openBoard(page, 'four-projects');
        await page.click('#theme_toggle');
        await expect(page.locator('#wrapper')).toHaveClass(/dark-theme/);
        await expect(page.locator('#theme_toggle')).toHaveClass(/active/);
    });

    test('повторный клик возвращает светлую тему', async ({ page }) => {
        await openBoard(page, 'four-projects');
        await page.click('#theme_toggle');
        await expect(page.locator('#wrapper')).toHaveClass(/dark-theme/);
        await page.click('#theme_toggle');
        await expect(page.locator('#wrapper')).not.toHaveClass(/dark-theme/);
        await expect(page.locator('#theme_toggle')).not.toHaveClass(/active/);
    });

    test('переключение темы отправляет settingsChanged в 1С', async ({ page }) => {
        await openBoard(page, 'four-projects');
        await clearV8Calls(page);
        await page.click('#theme_toggle');
        const calls = await getV8Calls(page);
        expect(calls.length).toBe(1);
        expect(calls[0].eventName).toBe('settingsChanged');
    });

    test('тёмная тема через sendResponse', async ({ page }) => {
        await openBoard(page, 'four-projects', { theme: 'dark' });
        await expect(page.locator('#wrapper')).toHaveClass(/dark-theme/);
    });

    test('цвет проекта на пилюле — контур в светлой и тёмной теме', async ({ page }) => {
        const readPill = () => page.locator('.project_pill').first().evaluate((el) => {
            const cs = getComputedStyle(el);
            const compact = (value) => value.replace(/\s+/g, '');
            return {
                project: compact(cs.getPropertyValue('--project-color').trim()),
                background: compact(cs.backgroundColor),
                border: compact(cs.borderTopColor),
                borderWidth: cs.borderTopWidth,
            };
        });

        await openBoard(page, 'four-projects');
        const light = await readPill();
        expect(light.project.length).toBeGreaterThan(0);
        expect(light.border).toBe(light.project);
        expect(light.background).not.toBe(light.project);
        expect(light.borderWidth).toBe('2px');

        await page.click('#theme_toggle');
        await expect(page.locator('#wrapper')).toHaveClass(/dark-theme/);
        const dark = await readPill();
        expect(dark.border).toBe(dark.project);
        expect(dark.background).not.toBe(dark.project);
        expect(dark.borderWidth).toBe('2px');
    });

    test('визуальная регрессия: светлая тема', async ({ page }) => {
        await openBoard(page, 'four-projects');
        await expect(page).toHaveScreenshot('board-light-theme.png', { maxDiffPixelRatio: 0.01 });
    });

    test('визуальная регрессия: тёмная тема', async ({ page }) => {
        await openBoard(page, 'four-projects', { theme: 'dark' });
        await expect(page).toHaveScreenshot('board-dark-theme.png', { maxDiffPixelRatio: 0.01 });
    });
});
