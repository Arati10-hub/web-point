const { After, Before, AfterAll, BeforeAll } = require('@cucumber/cucumber');

BeforeAll(async function () {
  console.log(' Starting test execution...');
});

AfterAll(async function () {
  console.log(' Test execution completed');
});

Before(async function () {
  await this.initBrowser();
});

After(async function () {
  await this.closeBrowser();
});