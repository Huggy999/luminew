// Проверка в браузере: конструктор, цена, заявка, вёрстка на компьютере и телефоне.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);
function playwright() {
  try { return require('playwright'); } catch {}
  try { return require(join(execSync('npm root -g').toString().trim(), 'playwright')); } catch {}
  console.error('Playwright is not installed: npm i -g playwright && npx playwright install chromium');
  process.exit(1);
}
const { chromium } = playwright();

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (q, r) => {
  try {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
    const file = join(root, p === sep ? 'index.html' : p);
    const body = await readFile(file);
    r.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { r.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`;
const out = mkdtempSync(join(tmpdir(), 'luminew-'));
const fails = [];
const browser = await chromium.launch();

// без анимаций: плавная прокрутка уводит элементы из-под клика
async function run(label, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  const check = (ok, msg) => { if (!ok) fails.push(`${label}: ${msg}`); };
  page.on('pageerror', e => fails.push(`${label}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') fails.push(`${label}: console: ${m.text()}`); });
  page.on('response', r => { if (r.status() >= 400) fails.push(`${label}: ${r.status()} ${r.url()}`); });
  // заявки из теста наружу не уходят, даже если endpoint уже настроен
  await page.route('**/*', r => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
  try {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const nbsp = t => t.replace(/\u00a0/g, ' ');
    const text = async s => nbsp(await page.locator(s).innerText());
    check(await page.locator('#tiles .tile').count() === await page.evaluate(() => CONFIG.collection.length), 'collection is not fully drawn');

    // надпись с разметкой должна остаться текстом
    await page.fill('#b-name', '<b>Ева</b>');
    await page.waitForTimeout(250);   // заявка перерисовывается с задержкой 120 мс
    check(await page.locator('#stage-box b, #order-lines b').count() === 0, 'customer text is inserted as HTML');
    await page.fill('#b-name', 'Ева');
    check((await page.locator('#stage-box svg').getAttribute('aria-label')).includes('Ева'), 'name does not reach the lid');
    check(await page.inputValue('#hero-name') === 'Ева', 'hero field is out of sync');

    const sizes = await page.evaluate(() => Object.entries(CONFIG.sizes).map(([k, v]) => [k, v.price]).sort((a, b) => a[1] - b[1]));
    await page.locator(`#size-${sizes[0][0]}`).check({ force: true });
    const low = await text('#price');
    await page.locator(`#size-${sizes.at(-1)[0]}`).check({ force: true });
    check(await text('#price') !== low, 'price does not change with size');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(overflow <= 0, `page is ${overflow}px wider than the screen`);

    await page.click('#submit');
    check(await page.locator('#f-name').getAttribute('aria-invalid') === 'true', 'empty order is accepted');
    await page.fill('#f-name', 'Тест');
    await page.fill('#f-contact', 'test@example.com');
    if (await page.locator('#f-agree').isVisible()) await page.check('#f-agree');
    if (!await page.evaluate(() => CONFIG.endpoint)) {
      await page.click('#submit');
      await page.waitForSelector('#done pre');
      check((await text('#done pre')).includes('Ева'), 'order text has no name from the lid');
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(out, `${label}-top.png`) });
    await page.screenshot({ path: join(out, `${label}-full.png`), fullPage: true });
  } catch (e) { fails.push(`${label}: ${e.message.split('\n')[0]}`); }
  await page.close();
}
await Promise.all([run('desktop', 1440, 900), run('phone', 390, 844)]);
await browser.close();
server.close();

console.log(`Screenshots: ${out}`);
if (fails.length) { console.error('Browser test: FAILED\n' + fails.map(f => '- ' + f).join('\n')); process.exit(1); }
console.log('Browser test: OK');
