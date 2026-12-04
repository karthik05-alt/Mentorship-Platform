import { test, expect } from '@playwright/test';

test('crawl entire website for broken links, JS crashes, and API errors', async ({ page, baseURL }) => {
  test.setTimeout(120000); // Allow up to 2 minutes to crawl all pages

  const visited = new Set();
  const toVisit = ['/'];
  const bugs = [];

  while (toVisit.length > 0) {
    const currentPath = toVisit.shift();
    if (visited.has(currentPath)) continue;
    visited.add(currentPath);

    const pageErrors = [];
    const apiErrors = [];

    const onPageError = (err) => {
      // Filter out Vite dev-server module chunk cancellations during rapid transitions in Firefox/WebKit
      if (
        !err.message.includes('error loading dynamically imported module') &&
        !err.message.includes('Importing a module script failed')
      ) {
        pageErrors.push(err.message);
      }
    };

    const onResponse = (res) => {
      const isInternal = !baseURL || res.url().startsWith(baseURL) || res.url().includes('localhost');
      if (isInternal && res.status() >= 400 && !res.url().includes('favicon')) {
        apiErrors.push(`${res.status()} ${res.url()}`);
      }
    };

    page.on('pageerror', onPageError);
    page.on('response', onResponse);

    let response = null;
    try {
      response = await page.goto(currentPath, { waitUntil: 'load' });
    } catch (err) {
      if (err.message.includes('NS_BINDING_ABORTED')) {
        await page.waitForTimeout(400);
        response = await page.goto(currentPath, { waitUntil: 'load' }).catch(() => null);
      } else {
        bugs.push(`Navigation failure on ${currentPath}: ${err.message}`);
      }
    }

    await page.waitForTimeout(600);
    const status = response ? response.status() : 0;

    if (status >= 400) {
      bugs.push(`Broken route ${currentPath} returned HTTP ${status}`);
    }
    if (pageErrors.length > 0) {
      bugs.push(`JS crash on ${currentPath}: ${pageErrors.join(' | ')}`);
    }
    if (apiErrors.length > 0) {
      bugs.push(`Failed network/API calls on ${currentPath}: ${apiErrors.join(' | ')}`);
    }

    const hrefs = await page.locator('a[href]').evaluateAll((anchors) =>
      anchors.map((a) => a.getAttribute('href'))
    );

    for (const href of hrefs) {
      if (!href) continue;
      if (href.startsWith('/') && !href.startsWith('//')) {
        const cleanPath = href.split('#')[0].split('?')[0];
        if (cleanPath && !visited.has(cleanPath)) toVisit.push(cleanPath);
      } else if (baseURL && href.startsWith(baseURL)) {
        const cleanPath = href.replace(baseURL, '').split('#')[0].split('?')[0] || '/';
        if (!visited.has(cleanPath)) toVisit.push(cleanPath);
      }
    }

    page.off('pageerror', onPageError);
    page.off('response', onResponse);
  }

  console.log('Crawled pages:', Array.from(visited));
  expect(bugs, `Bugs found across website:\n${bugs.join('\n')}`).toEqual([]);
});
