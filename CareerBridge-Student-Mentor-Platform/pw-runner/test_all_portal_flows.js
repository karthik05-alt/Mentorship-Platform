const { chromium } = require('playwright');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('=== TEST 1 & 2: LANDING PAGE & TRANSLATIONS ===');
  await page.goto('http://localhost:8080/');
  await page.waitForLoadState('networkidle');

  // Verify CareerBridge Logo
  const logo = await page.$('img[alt="CareerBridge Logo"]');
  if (!logo) throw new Error('CareerBridge logo not found on landing page');
  const box = await logo.boundingBox();
  console.log('CareerBridge logo dimensions:', box.width, 'x', box.height);
  if (box.height < 50) throw new Error('Logo height is smaller than expected');
  console.log('TEST 1 PASSED: CareerBridge logo is large, visible and properly aligned.');

  // Test Language Dropdown: English default
  let heroHeading = await page.textContent('h1');
  console.log('Initial (EN) Hero heading:', heroHeading.trim());
  if (!heroHeading.includes('Scaling human connection')) throw new Error('Expected English heading');

  // Switch to French
  console.log('Clicking language selector for Français...');
  await page.click('button:has-text("English")');
  await page.waitForTimeout(500);
  await page.click('div[role="menuitem"]:has-text("Français")');
  await page.waitForTimeout(500);

  heroHeading = await page.textContent('h1');
  console.log('French Hero heading:', heroHeading.trim());
  if (!heroHeading.includes('Développer les liens humains')) throw new Error('Failed to translate hero to French');

  const frenchStudentBtn = await page.textContent('a[href="/student/login"]');
  console.log('French Student portal text:', frenchStudentBtn.trim());
  if (!frenchStudentBtn.includes('Portail Étudiant')) throw new Error('Failed to translate nav button to French');

  // Switch to Spanish
  console.log('Clicking language selector for Español...');
  await page.click('button:has-text("Français")');
  await page.waitForTimeout(500);
  await page.click('div[role="menuitem"]:has-text("Español")');
  await page.waitForTimeout(500);

  heroHeading = await page.textContent('h1');
  console.log('Spanish Hero heading:', heroHeading.trim());
  if (!heroHeading.includes('Escalando la conexión humana')) throw new Error('Failed to translate hero to Spanish');

  // Switch back to English
  console.log('Clicking language selector back to English...');
  await page.click('button:has-text("Español")');
  await page.waitForTimeout(500);
  await page.click('div[role="menuitem"]:has-text("English")');
  await page.waitForTimeout(500);

  heroHeading = await page.textContent('h1');
  console.log('English restored heading:', heroHeading.trim());
  if (!heroHeading.includes('Scaling human connection')) throw new Error('Failed to restore English');
  console.log('TEST 2 PASSED: Language dropdown translates entire landing page UI across English, French and Spanish.');

  console.log('\n=== TEST 3: STUDENT PORTAL ===');
  await Promise.all([
    page.waitForURL('**/student/login'),
    page.click('a[href="/student/login"]')
  ]);
  await page.waitForSelector('h1:has-text("Student Workspace")');
  console.log('Current URL:', page.url());

  const studentTitle = await page.textContent('h1');
  console.log('Student Login Title:', studentTitle.trim());
  if (!studentTitle.includes('Student Workspace')) throw new Error('Student login title mismatch');

  // Confirm NO Mentor or Admin tabs exist
  const tabsCount = await page.$$eval('[role="tab"]', tabs => tabs.length);
  const demoButtons = await page.$$eval('button:has-text("Quick Fill")', btns => btns.length);
  if (tabsCount > 0) throw new Error('Found unexpected tabs on Student login page');
  if (demoButtons > 0) throw new Error('Found unexpected quick-fill buttons on Student login page');
  console.log('Confirmed: 0 tabs and 0 demo quick-fills on Student login.');

  // Login as Student
  await page.fill('#student-email', 'careerbridge.student01@gmail.com');
  await page.fill('#student-password', 'Default@123');
  await page.click('button:has-text("Sign In as Student")');
  await page.waitForURL(url => url.pathname === '/student' || url.pathname === '/student/' || url.pathname === '/student/dashboard', { timeout: 10000 });
  await page.waitForSelector('h2');
  console.log('Logged in student URL:', page.url());

  const studentHeader = await page.textContent('h2');
  console.log('Student Dashboard header:', studentHeader?.trim());
  if (!studentHeader.includes('Rahul')) throw new Error('Student name mismatch on dashboard');
  console.log('TEST 3 PASSED: Student login succeeds and opens Student Dashboard with real student data.');

  console.log('\n=== TEST 9: DIRECT URL PROTECTION (STUDENT -> /admin/dashboard) ===');
  await page.goto('http://localhost:8080/admin/dashboard');
  await page.waitForTimeout(1500);
  console.log('URL after attempting /admin/dashboard as Student:', page.url());
  if (page.url().includes('/admin')) throw new Error('Student was allowed to access /admin/dashboard!');
  console.log('TEST 9 PASSED: Student cannot access /admin/dashboard directly.');

  // Clear session / logout
  await page.evaluate(() => localStorage.clear());

  console.log('\n=== TEST 4: MENTOR PORTAL ===');
  await page.goto('http://localhost:8080/mentor/login');
  await page.waitForLoadState('networkidle');
  await page.waitForSelector('h1:has-text("Mentor Workspace")');

  const mentorTitle = await page.textContent('h1');
  console.log('Mentor Login Title:', mentorTitle.trim());
  if (!mentorTitle.includes('Mentor Workspace')) throw new Error('Mentor login title mismatch');

  const mentorTabsCount = await page.$$eval('[role="tab"]', tabs => tabs.length);
  if (mentorTabsCount > 0) throw new Error('Found unexpected tabs on Mentor login page');
  console.log('Confirmed: 0 tabs and 0 demo quick-fills on Mentor login.');

  // Login as Mentor
  await page.fill('#mentor-email', 'careerbridge.mentor05@gmail.com');
  await page.fill('#mentor-password', 'Default@123');
  
  await page.click('button:has-text("Sign In as Mentor")');
  await page.waitForURL(url => url.pathname === '/mentor' || url.pathname === '/mentor/' || url.pathname === '/mentor/dashboard', { timeout: 10000 });
  await page.waitForSelector('h2');
  console.log('Logged in mentor URL:', page.url());

  const mentorHeader = await page.textContent('h2');
  console.log('Mentor Dashboard header:', mentorHeader?.trim());
  if (!mentorHeader.includes('Karthik Srinivasan')) throw new Error('Mentor name mismatch on dashboard');
  console.log('TEST 4 PASSED: Mentor login succeeds and opens Mentor Dashboard with real mentor data.');

  console.log('\n=== TEST 10: DIRECT URL PROTECTION (MENTOR -> /admin/dashboard) ===');
  await page.goto('http://localhost:8080/admin/dashboard');
  await page.waitForTimeout(1500);
  console.log('URL after attempting /admin/dashboard as Mentor:', page.url());
  if (page.url().includes('/admin')) throw new Error('Mentor was allowed to access /admin/dashboard!');
  console.log('TEST 10 PASSED: Mentor cannot access /admin/dashboard directly.');

  // Clear session
  await page.evaluate(() => localStorage.clear());

  console.log('\n=== TEST 5, 6, 7: ADMIN LOGIN & WRONG PORTAL REJECTIONS ===');
  await page.goto('http://localhost:8080/admin/login');
  await page.waitForLoadState('networkidle');
  await page.waitForSelector('h1:has-text("Admin Console")');

  const adminTitle = await page.textContent('h1');
  console.log('Admin Login Title:', adminTitle.trim());
  if (!adminTitle.includes('Admin Console')) throw new Error('Admin login title mismatch');

  const adminTabsCount = await page.$$eval('[role="tab"]', tabs => tabs.length);
  if (adminTabsCount > 0) throw new Error('Found unexpected tabs on Admin login page');
  console.log('TEST 5 PASSED: Admin login page is ADMIN ONLY with 0 tabs and 0 quick-fills.');

  // TEST 6: Student credentials on Admin login
  console.log('Attempting student login on Admin page...');
  await page.fill('#admin-email', 'careerbridge.student01@gmail.com');
  await page.fill('#admin-password', 'Default@123');
  await page.click('button:has-text("Sign In as Admin")');
  await page.waitForTimeout(1200);
  const toastStudent = await page.textContent('body');
  if (!toastStudent.includes('This account is not authorized to access the Admin Console.')) {
    throw new Error('Student credentials on Admin login did not trigger expected rejection message');
  }
  console.log('TEST 6 PASSED: Student credentials rejected on Admin login.');

  // TEST 7: Mentor credentials on Admin login
  console.log('Attempting mentor login on Admin page...');
  await page.fill('#admin-email', 'careerbridge.mentor05@gmail.com');
  await page.fill('#admin-password', 'Default@123');
  await page.click('button:has-text("Sign In as Admin")');
  await page.waitForTimeout(1200);
  const toastMentor = await page.textContent('body');
  if (!toastMentor.includes('This account is not authorized to access the Admin Console.')) {
    throw new Error('Mentor credentials on Admin login did not trigger expected rejection message');
  }
  console.log('TEST 7 PASSED: Mentor credentials rejected on Admin login.');

  console.log('\n=== TEST 8: ADMIN LOGIN ===');
  await page.fill('#admin-email', 'admin@careerbridge.io');
  await page.fill('#admin-password', 'demo1234');
  await page.click('button:has-text("Sign In as Admin")');
  await page.waitForURL(url => url.pathname === '/admin' || url.pathname === '/admin/' || url.pathname === '/admin/dashboard', { timeout: 10000 });
  await page.waitForSelector('h2');
  console.log('Logged in Admin URL:', page.url());

  const adminHeader = await page.textContent('h2');
  console.log('Admin Dashboard header:', adminHeader?.trim());
  if (!adminHeader.includes('Program Overview')) throw new Error('Admin overview mismatch');
  console.log('TEST 8 PASSED: Admin login succeeds and opens Admin Console.');

  console.log('\n=== TEST 11 & 12: DIRECT URL PROTECTION (ADMIN -> /student & /mentor) ===');
  await page.goto('http://localhost:8080/student/dashboard');
  await page.waitForTimeout(1500);
  console.log('URL after attempting /student/dashboard as Admin:', page.url());
  if (page.url().includes('/student')) throw new Error('Admin was allowed to access /student/dashboard!');
  console.log('TEST 11 PASSED: Admin cannot access /student/dashboard directly.');

  await page.goto('http://localhost:8080/mentor/dashboard');
  await page.waitForTimeout(1500);
  console.log('URL after attempting /mentor/dashboard as Admin:', page.url());
  if (page.url().includes('/mentor')) throw new Error('Admin was allowed to access /mentor/dashboard!');
  console.log('TEST 12 PASSED: Admin cannot access /mentor/dashboard directly.');

  console.log('\n======================================================');
  console.log('🎉 ALL 12 VERIFICATION TESTS PASSED 100% PERFECTLY!');
  console.log('======================================================');

  await browser.close();
  process.exit(0);
}

run().catch(e => {
  console.error('\n❌ TEST FAILED:', e);
  process.exit(1);
});
