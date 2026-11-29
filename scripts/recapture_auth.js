const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE_URL = 'http://localhost:3000';
const OUT_DIR = path.resolve(__dirname, '../../screenshots');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  // 1. Desktop
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  console.log('[Desktop] Capturing 01_login...');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
  await wait(800);
  await page.screenshot({ path: path.join(OUT_DIR, 'desktop/01_login.png'), fullPage: false });

  console.log('[Desktop] Capturing 02_register...');
  await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle2' });
  await wait(800);
  await page.screenshot({ path: path.join(OUT_DIR, 'desktop/02_register.png'), fullPage: false });

  // 2. Mobile
  await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  console.log('[Mobile] Capturing 01_login...');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
  await wait(800);
  await page.screenshot({ path: path.join(OUT_DIR, 'mobile/01_login.png'), fullPage: false });

  console.log('[Mobile] Capturing 02_register...');
  await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle2' });
  await wait(800);
  await page.screenshot({ path: path.join(OUT_DIR, 'mobile/02_register.png'), fullPage: false });

  await browser.close();
  console.log('Done recapturing login & register screens!');
}

main().catch(console.error);
