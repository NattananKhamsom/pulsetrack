const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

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
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
  
  const demoBtn = await page.$('button::-p-text(ทดลองใช้งาน)');
  if (demoBtn) {
    await demoBtn.click();
  } else {
    await page.type('input[type="email"]', 'demo@workout.com');
    await page.type('input[type="password"]', 'password123');
    const submitBtn = await page.$('button[type="submit"]');
    if (submitBtn) await submitBtn.click();
  }
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 }).catch(() => {});
  await wait(1500);

  // Desktop modal
  console.log('Capturing desktop modal...');
  await page.goto(`${BASE_URL}/dashboard/log`, { waitUntil: 'networkidle2' });
  await wait(1200);
  const addExBtnDesktop = await page.$('button::-p-text(เลือกท่าออกกำลังกาย)');
  if (addExBtnDesktop) {
    await addExBtnDesktop.click();
    await wait(1000);
    await page.screenshot({ path: path.join(OUT_DIR, 'desktop/07_workout_logger_modal.png'), fullPage: false });
    console.log('Desktop modal captured!');
  }

  // 2. Mobile
  console.log('Capturing mobile modal...');
  await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`${BASE_URL}/dashboard/log`, { waitUntil: 'networkidle2' });
  await wait(1200);
  const addExBtnMobile = await page.$('button::-p-text(เลือกท่าออกกำลังกาย)');
  if (addExBtnMobile) {
    await addExBtnMobile.click();
    await wait(1000);
    await page.screenshot({ path: path.join(OUT_DIR, 'mobile/07_workout_logger_modal.png'), fullPage: false });
    console.log('Mobile modal captured!');
  }

  await browser.close();
  console.log('Done capturing modal!');
}

main().catch(console.error);
