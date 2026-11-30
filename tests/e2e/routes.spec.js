const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const routes = [...fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)]
    .map(match => new URL(match[1]).pathname);

for (const width of [390, 768, 1440, 1920]) {
test(`every sitemap route opens and reloads with assets at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route(/googletagmanager\.com|google-analytics\.com/, route => route.abort());
    const failures = [];
    page.on('response', response => {
        if (response.url().startsWith(baseURL) && response.status() >= 400) failures.push(response.url());
    });
    page.on('requestfailed', request => {
        if (request.url().startsWith(baseURL) && request.failure()?.errorText !== 'net::ERR_ABORTED') failures.push(request.url());
    });
    for (const route of routes) {
        const response = await page.goto(baseURL + route, { waitUntil: 'load' });
        expect(response.status(), route).toBe(200);
        await expect(page.locator('h1').first()).toBeVisible();
        await expect(page.locator('body'), route).toHaveCSS('font-family', /Nunito/);
        await expect(page.locator('footer .footer-registration')).toContainText('PV-00379338');
        await expect(page.locator('html'), route).toHaveClass(/lenis/);
        await expect(page.locator('script[src$="vendor/lenis/lenis.min.js"], script[src*="vendor/lenis/lenis.min.js?"]'), route).toHaveCount(1);
        expect(await page.reload({ waitUntil: 'load' }).then(response => response.status()), route).toBe(200);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route).toBe(true);
        await page.locator('footer').scrollIntoViewIfNeeded();
        const backToTop = page.getByRole('link', { name: 'Back to top', exact: true });
        await expect(backToTop, route).toHaveClass(/is-visible/);
        await expect(backToTop, route).toHaveCSS('background-color', 'rgb(244, 240, 230)');
        expect(await backToTop.evaluate(element => {
            const box = element.getBoundingClientRect();
            const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            return element.contains(hit) && box.left >= 0 && box.bottom <= innerHeight;
        }), route).toBe(true);
    }
    expect(failures).toEqual([]);
});
}

test('legacy query URLs still render the requested route', async ({ page, baseURL }) => {
    await page.goto(baseURL + '/destinations/index.html?destination=ella');
    await expect(page.locator('h1')).toContainText('Ella');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/destinations\/ella.html$/);
    await page.goto(baseURL + '/tours/index.html?tour=highlights-escape');
    await expect(page.locator('h1')).toContainText('Highlights');
});

test('help pages are linked and missing URLs return the branded 404', async ({ page, baseURL }, testInfo) => {
    await page.goto(baseURL + '/');
    await page.locator('footer').getByRole('link', { name: 'Travel FAQ' }).click();
    await expect(page.getByRole('heading', { name: 'Travel FAQ' })).toBeVisible();
    const question = page.locator('summary').filter({ hasText: 'Can I customise a private tour?' });
    await question.press('Enter');
    await expect(page.getByText('Yes. Use one of our')).toBeVisible();
    await page.locator('footer').getByRole('link', { name: 'Privacy policy' }).click();
    await expect(page.getByRole('heading', { name: 'Privacy policy' })).toBeVisible();

    if (testInfo.config.configFile?.endsWith('source-preview.config.js')) return;
    const response = await page.goto(baseURL + '/destinations/nonexistent-route.html');
    expect(response.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Return home' }).click();
    await expect(page).toHaveURL(baseURL + '/');
});

test('shared quick links and help layouts work from phone to TV widths', async ({ page, baseURL }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const quickLinks = page.getByRole('heading', { name: 'Quick Links', exact: true }).locator('..').getByRole('link');
    const labels = ['About Us', 'Travel FAQ', 'Privacy policy', 'Contact Us', 'Sitemap'];
    await page.goto(baseURL + '/');
    await expect(quickLinks).toHaveText(labels);
    const sitemap = await quickLinks.last().getAttribute('href');
    expect(new URL(sitemap, page.url()).pathname).toBe('/sitemap.xml');
    const response = await page.request.get(baseURL + '/sitemap.xml');
    expect(response.ok()).toBe(true);
    expect(await response.text()).toContain('<urlset');

    for (const width of [390, 768, 1440, 2560]) {
        await page.setViewportSize({ width, height: 950 });
        for (const route of ['/faq.html', '/privacy.html']) {
            await page.goto(baseURL + route);
            await expect(page.locator('#navbar.secondary-site-header')).toBeVisible();
            await expect(page.locator('#footer.secondary-site-footer')).toBeVisible();
            await expect(page.locator('main h1')).toBeVisible();
            await expect(quickLinks).toHaveText(labels);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        }
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const menu = page.locator('#mobile-menu-btn');
    await expect(menu).toHaveAccessibleName('Open mobile menu');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await page.getByRole('link', { name: 'Privacy requests', exact: true }).click();
    await expect(page).toHaveURL(/#privacy-requests$/);
    await expect(page.getByRole('heading', { name: 'Privacy requests' })).toBeInViewport();
    const privacyEmail = page.getByRole('link', { name: 'Email us about privacy', exact: true });
    await expect(privacyEmail).toHaveAttribute('href', 'mailto:info@inspiretraveltours.com');
    await page.goto(baseURL + '/privacy.html');
    await page.getByRole('link', { name: 'Make a privacy request', exact: true }).press('Enter');
    await expect(page.getByRole('heading', { name: 'Privacy requests' })).toBeInViewport();
});
