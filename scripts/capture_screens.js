const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const BASE_URL = 'http://localhost:3000';
const OUT_DIR = path.resolve(__dirname, '../../screenshots');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const VIEWPORTS = {
  desktop: {
    name: 'desktop',
    width: 1440,
    height: 900,
    deviceScaleFactor: 2,
    isMobile: false,
    hasTouch: false,
  },
  mobile: {
    name: 'mobile',
    width: 393,
    height: 852,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
};

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function capture() {
  console.log('🚀 Starting screen capture...');
  console.log(`Target: ${BASE_URL}`);
  console.log(`Output: ${OUT_DIR}`);

  fs.mkdirSync(path.join(OUT_DIR, 'desktop'), { recursive: true });
  fs.mkdirSync(path.join(OUT_DIR, 'mobile'), { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  let authCookies = [];

  for (const [vpKey, vp] of Object.entries(VIEWPORTS)) {
    console.log(`\n========================================`);
    console.log(`📸 Capturing ${vp.name.toUpperCase()} screenshots (${vp.width}x${vp.height})...`);
    console.log(`========================================`);

    const page = await browser.newPage();
    await page.setViewport(vp);

    const dir = path.join(OUT_DIR, vp.name);

    // 1. Login Page
    console.log(`[${vp.name}] Capturing 01_login...`);
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await wait(800);
    await page.screenshot({ path: path.join(dir, '01_login.png'), fullPage: true });

    // 2. Register Page
    console.log(`[${vp.name}] Capturing 02_register...`);
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle2' });
    await wait(800);
    await page.screenshot({ path: path.join(dir, '02_register.png'), fullPage: true });

    // 3. Perform Login or reuse cookies
    if (authCookies.length > 0) {
      console.log(`[${vp.name}] Reusing authenticated session cookies...`);
      await page.setCookie(...authCookies);
    } else {
      console.log(`[${vp.name}] Logging in with Demo account...`);
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
      await wait(800);

      const demoBtn = await page.$('button::-p-text(ทดลองใช้งาน)');
      if (demoBtn) {
        await demoBtn.click();
      } else {
        await page.type('input[type="email"]', 'demo@workout.com');
        await page.type('input[type="password"]', 'password123');
        const submitBtn = await page.$('button[type="submit"]');
        if (submitBtn) await submitBtn.click();
      }

      try {
        await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 });
      } catch (e) {}
      await wait(1500);

      authCookies = await page.cookies();
    }

    // 4. Dashboard (Push : Pull)
    console.log(`[${vp.name}] Capturing 03_dashboard_push_pull...`);
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle2' });
    await wait(1200);
    await page.screenshot({ path: path.join(dir, '03_dashboard_push_pull.png'), fullPage: true });

    // 5. Dashboard (Quad : Hamstring Tab)
    console.log(`[${vp.name}] Capturing 04_dashboard_quad_ham...`);
    const qhBtn = await page.$('button::-p-text(Quad : Hamstring)');
    if (qhBtn) {
      await qhBtn.click();
      await wait(600);
    }
    await page.screenshot({ path: path.join(dir, '04_dashboard_quad_ham.png'), fullPage: true });

    // 6. Dashboard (Hip Flexor : Glute Tab)
    console.log(`[${vp.name}] Capturing 05_dashboard_hip_glute...`);
    const hfgBtn = await page.$('button::-p-text(Hip Flexor : Glute)');
    if (hfgBtn) {
      await hfgBtn.click();
      await wait(600);
    }
    await page.screenshot({ path: path.join(dir, '05_dashboard_hip_glute.png'), fullPage: true });

    // 7. Workout Logger (/dashboard/log)
    console.log(`[${vp.name}] Capturing 06_workout_logger...`);
    await page.goto(`${BASE_URL}/dashboard/log`, { waitUntil: 'networkidle2' });
    await wait(1500);
    await page.screenshot({ path: path.join(dir, '06_workout_logger.png'), fullPage: true });

    // 8. Workout Logger - Add Exercise Modal
    console.log(`[${vp.name}] Capturing 07_workout_logger_add_exercise_modal...`);
    const addExBtn = await page.$('button::-p-text(เลือกท่าออกกำลังกาย)');
    if (addExBtn) {
      await addExBtn.click();
      await wait(800);
      await page.screenshot({ path: path.join(dir, '07_workout_logger_modal.png'), fullPage: false });
      // Close modal by clicking outside or pressing Escape
      await page.keyboard.press('Escape');
    }

    // 9. History Page (/dashboard/history)
    console.log(`[${vp.name}] Capturing 08_history...`);
    await page.goto(`${BASE_URL}/dashboard/history`, { waitUntil: 'networkidle2' });
    await wait(1500);
    await page.screenshot({ path: path.join(dir, '08_history.png'), fullPage: true });

    // 10. Exercise Library (/dashboard/exercises)
    console.log(`[${vp.name}] Capturing 09_exercise_library...`);
    await page.goto(`${BASE_URL}/dashboard/exercises`, { waitUntil: 'networkidle2' });
    await wait(1500);
    await page.screenshot({ path: path.join(dir, '09_exercise_library.png'), fullPage: true });

    // 11. Exercise Detail Page (/dashboard/exercises/c1000000-0000-0000-0000-000000000001)
    console.log(`[${vp.name}] Capturing 10_exercise_detail...`);
    await page.goto(`${BASE_URL}/dashboard/exercises/c1000000-0000-0000-0000-000000000001`, { waitUntil: 'networkidle2' });
    await wait(1500);
    await page.screenshot({ path: path.join(dir, '10_exercise_detail.png'), fullPage: true });

    // 12. Recommendations & SVG Heatmap (/dashboard/recommendations)
    console.log(`[${vp.name}] Capturing 11_recommendations_muscle_map...`);
    await page.goto(`${BASE_URL}/dashboard/recommendations`, { waitUntil: 'networkidle2' });
    await wait(1500);
    await page.screenshot({ path: path.join(dir, '11_recommendations.png'), fullPage: true });

    // 13. Profile / Goal Settings (/dashboard/profile)
    console.log(`[${vp.name}] Capturing 12_profile...`);
    await page.goto(`${BASE_URL}/dashboard/profile`, { waitUntil: 'networkidle2' });
    await wait(1200);
    await page.screenshot({ path: path.join(dir, '12_profile.png'), fullPage: true });

    await page.close();
  }

  await browser.close();

  // Create an HTML Gallery to preview all screenshots easily
  generateGalleryHtml(OUT_DIR);

  console.log(`\n🎉 ALL SCREENSHOTS CAPTURED SUCCESSFULLY!`);
  console.log(`Folder: ${OUT_DIR}`);
}

function generateGalleryHtml(dir) {
  const screens = [
    { id: '01_login', title: '1. หน้าเข้าสู่ระบบ (Login)' },
    { id: '02_register', title: '2. หน้าลงทะเบียน (Register)' },
    { id: '03_dashboard_push_pull', title: '3. แดชบอร์ด — Push : Pull' },
    { id: '04_dashboard_quad_ham', title: '4. แดชบอร์ด — Quad : Hamstring' },
    { id: '05_dashboard_hip_glute', title: '5. แดชบอร์ด — Hip Flexor : Glute (Exploratory)' },
    { id: '06_workout_logger', title: '6. หน้าบันทึกการออกกำลังกาย (Workout Logger)' },
    { id: '07_workout_logger_modal', title: '7. หน้าต่างเลือกท่าฝึก (Exercise Selector Modal)' },
    { id: '08_history', title: '8. ประวัติการฝึกและกราฟแนวโน้ม (History & Trends)' },
    { id: '09_exercise_library', title: '9. คลังท่าออกกำลังกาย (Exercise Library)' },
    { id: '10_exercise_detail', title: '10. หน้ารายละเอียดและสาธิตท่าฝึก (Exercise Detail & Video)' },
    { id: '11_recommendations', title: '11. แผนที่กล้ามเนื้อ SVG Heatmap และคำแนะนำ (Recommendations)' },
    { id: '12_profile', title: '12. ตั้งค่าเป้าหมายการฝึกและช่วงอ้างอิง (Profile & Training Goal)' },
  ];

  const html = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <title>TVDL Website Screenshots Gallery</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      background: #0A0A0A;
      color: #E5E5E5;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 24px;
    }
    .header {
      text-align: center;
      margin-bottom: 32px;
      padding-bottom: 20px;
      border-bottom: 1px solid #262626;
    }
    .header h1 {
      color: #A3E635;
      margin: 0 0 8px 0;
      font-size: 28px;
    }
    .header p {
      color: #888;
      font-size: 14px;
      margin: 0;
    }
    .screen-card {
      background: #141414;
      border: 1px solid #262626;
      border-radius: 16px;
      padding: 20px;
      margin-bottom: 40px;
    }
    .screen-title {
      font-size: 18px;
      font-weight: bold;
      color: #FFF;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .grid {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 900px) {
      .grid { grid-template-columns: 1fr; }
    }
    .preview-box {
      background: #000;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #333;
    }
    .preview-box h4 {
      margin: 0;
      padding: 8px 12px;
      background: #1F1F1F;
      font-size: 12px;
      color: #AAA;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .preview-box img {
      width: 100%;
      height: auto;
      display: block;
    }
    .mobile-box {
      max-width: 360px;
      margin: 0 auto;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>TVDL — Prototype of Training Volume Distribution Logger</h1>
    <p>ภาพบันทึกหน้าจอครบทุกฟังก์ชัน ทั้งจอคอมพิวเตอร์ (Desktop 1440x900) และมือถือ (Mobile 393x852)</p>
  </div>

  ${screens
    .map(
      (s) => `
    <div class="screen-card">
      <div class="screen-title">${s.title}</div>
      <div class="grid">
        <div class="preview-box">
          <h4>💻 Desktop (1440 x 900)</h4>
          <a href="desktop/${s.id}.png" target="_blank">
            <img src="desktop/${s.id}.png" alt="${s.title} Desktop" loading="lazy">
          </a>
        </div>
        <div class="preview-box mobile-box">
          <h4>📱 Mobile (393 x 852)</h4>
          <a href="mobile/${s.id}.png" target="_blank">
            <img src="mobile/${s.id}.png" alt="${s.title} Mobile" loading="lazy">
          </a>
        </div>
      </div>
    </div>
  `
    )
    .join('\n')}
</body>
</html>`;

  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

capture().catch((err) => {
  console.error('Fatal error during screen capture:', err);
  process.exit(1);
});
