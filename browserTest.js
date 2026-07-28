import { browser } from 'k6/browser';
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  // 4 or 5 - put on url get call - 100 users, url browser
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      exec: 'browserTest',
      vus: 2,
      maxDuration: '1m',
      iterations: 4,
      options: {
        browser: {
          type: 'chromium',
          headless: false,
        },
      },
    },
    backEndStress: {
      executor: 'constant-vus',
      exec: 'backEndStress',
      vus: 10,
      duration: '1m',
    },
  },

  thresholds: {
    checks: ['rate == 1.0'],
  },
};

export async function browserTest() {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto('https://rahulshettyacademy.com/locatorspractice/');
  await page.getByPlaceholder('Username').fill('rahul');
  await page.getByPlaceholder('Password').fill('rahulshettyacademy');
  await page.getByRole('button', { name: 'Sign In' }).click();
  console.log('Navigation success!');

  //   const successMessage = await page.locator(
  //     "//p[text()='You are successfully logged in.']"
  //   );
  const successMessage = await page
    .locator('.App .login-container p')
    .first()
    .textContent();

  // Assertions
  const checkResult = check(successMessage, {
    'Login Success message is visible': (text) =>
      text.includes('You are successfully logged in.'),
  });

  console.log('Check result:', checkResult ? '✓ PASSED' : '✗ FAILED');
  console.log('Success message text:', successMessage);

  await page.close();
}

export async function backEndStress() {
  const res = http.get('https://rahulshettyacademy.com/locatorspractice/');

  check(res, {
    'status is 200': (res) => res.status == '200',
  });
}
