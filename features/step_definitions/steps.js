const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

Given('I am on the login page', async function () {
  await this.page.goto('https://tracelog14.slashrtc.in/index.php/login');
  await this.page.waitForSelector('#loginForm', { timeout: 10000 });
  
  // Verify we're on the login page
  const pageTitle = await this.page.title();
  expect(pageTitle).toContain('Login');
});

When('I enter username {string} and password {string}', async function (username, password) {
  await this.page.fill('input[name="username"]', username);
  await this.page.fill('input[name="password"]', password);
  
  // Verify values were entered correctly
  const usernameValue = await this.page.$eval('input[name="username"]', el => el.value);
  const passwordValue = await this.page.$eval('input[name="password"]', el => el.value);
  
  expect(usernameValue).toBe(username);
  expect(passwordValue).toBe(password);
});

When('I click the login button', async function () {
  await Promise.all([
    this.page.waitForNavigation(), // Wait for navigation to complete
    this.page.click('#loginProcess')
  ]);
});

Then('I should be redirected to the dashboard', async function () {
  // Wait for page to load completely
  await this.page.waitForLoadState('networkidle');
  
  const currentUrl = this.page.url();
  expect(currentUrl).not.toContain('/login');
  
  // Additional check - verify we're not seeing login form anymore
  const loginFormVisible = await this.page.$('#loginForm').catch(() => null);
  expect(loginFormVisible).toBeNull();
});