import { test, expect } from '@playwright/test';

test.describe('Bot Scenario Propagation', () => {
    test('propagates bot_scenario query param from setup to game page', async ({ page }) => {
        // 1. Go to Setup Page with the override
        await page.goto('/?bot_scenario=fast-autoplay');

        // 2. Select "0 Players (Auto Play)" to trigger navigation to /game
        await page.getByRole('button', { name: '0 Players (Auto Play)' }).click();

        // 3. Verify that the URL on the game page still contains the query parameter
        await expect(page).toHaveURL(/.*bot_scenario=fast-autoplay.*/);

        // 4. Wait for Game Layout
        const gameLayout = page.getByTestId('game-layout');
        await expect(gameLayout).toBeVisible({ timeout: 10000 });

        // 5. Verify the bots in the UI
        // In the fast-autoplay scenario, the bots should be Balanced, Aggressive, Defensive
        // Let's verify their names appear in the UI.
        // It's safer to just check that the page contains the text somewhere.
        await expect(page.locator('body')).toContainText('P1: Balanced');
        await expect(page.locator('body')).toContainText('P2: Aggressive Bot');
        await expect(page.locator('body')).toContainText('P3: Defensive Bot');
    });

    test('allows selecting Deep (MCTS) bot pool preset via modal on setup page', async ({ page }) => {
        await page.goto('/');

        await page.getByRole('button', { name: 'Change Preset' }).click();
        const dialog = page.getByRole('dialog', { name: 'Bot Pool Preset' });
        await expect(dialog).toBeVisible();

        await dialog.getByLabel('Deep (MCTS)').check();
        await expect(dialog).toContainText('Balanced (MCTS)');
        await dialog.getByRole('button', { name: 'Done' }).click();
        await expect(dialog).toBeHidden();

        await expect(page.locator('.preset-summary-bar')).toContainText('Deep (MCTS)');
        await page.getByRole('button', { name: '1 Player vs 2 Bots' }).click();

        await expect(page).toHaveURL(/\/game\?bot_preset=deep/);
        await expect(page.getByTestId('game-layout')).toBeVisible({ timeout: 10000 });
        await expect(page.locator('body')).toContainText('(MCTS)');
    });

    test('scrolls cleanly on short mobile viewports and dismisses preset modal via Escape', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 420 });
        await page.goto('/');

        const shell = page.locator('.setup-shell');
        const scrollMetrics = await shell.evaluate((el) => {
            el.scrollTop = el.scrollHeight;
            return {
                overflowY: getComputedStyle(el).overflowY,
                scrollHeight: el.scrollHeight,
                clientHeight: el.clientHeight,
                scrollTop: el.scrollTop,
            };
        });

        expect(scrollMetrics.overflowY).toBe('auto');
        expect(scrollMetrics.scrollHeight).toBeGreaterThan(scrollMetrics.clientHeight);
        expect(scrollMetrics.scrollTop).toBeGreaterThan(0);

        await page.getByRole('button', { name: 'Change Preset' }).click();
        const dialog = page.getByRole('dialog', { name: 'Bot Pool Preset' });
        await expect(dialog).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
    });
});
