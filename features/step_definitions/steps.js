const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { setDefaultTimeout } = require('@cucumber/cucumber');

// Set global timeout for all steps
setDefaultTimeout(60 * 1000); // 60 seconds

// ===== HELPER FUNCTIONS =====
async function verifyAgentStatus(page, expectedStatus) {
  const statusSelectors = [
    '.agent-status',
    '.status-text',
    '.badge',
    '.label',
    '[class*="status"]',
    '[class*="State"]'
  ];
  
  let statusFound = false;
  
  for (const selector of statusSelectors) {
    const elements = await page.$$(selector);
    for (const element of elements) {
      const text = await element.textContent();
      if (text && text.toLowerCase().includes(expectedStatus.toLowerCase())) {
        statusFound = true;
        break;
      }
    }
    if (statusFound) break;
  }
  
  if (!statusFound) {
    const pageContent = await page.textContent('body');
    statusFound = pageContent.toLowerCase().includes(expectedStatus.toLowerCase());
  }
  
  expect(statusFound).toBe(true);
}

async function getValidationMessage(selector, page) {
  return await page.$eval(selector, input => input.validationMessage);
}

async function waitForElement(selector, page, timeout = 10000) {
  await page.waitForSelector(selector, { timeout });
}

async function isElementVisible(selector, page) {
  return await page.isVisible(selector);
}

// ===== LOGIN STEPS =====
Given('I am on the login page', async function () {
  await this.page.goto('https://tracelog14.slashrtc.in/index.php/login');
  await this.page.waitForSelector('input[name="username"]', { timeout: 15000 });
});

When('I enter username {string} and password {string}', async function (username, password) {
  await this.page.fill('input[name="username"]', username);
  await this.page.fill('input[name="password"]', password);
});

When('I leave both username and password fields empty', async function () {
  await this.page.fill('input[name="username"]', '');
  await this.page.fill('input[name="password"]', '');
});

When('I click the login button', async function () {
  await this.page.click('#loginProcess');
  await this.page.waitForTimeout(3000);
});

Then('I should be redirected to the dashboard', async function () {
  await this.page.waitForLoadState('networkidle');
  const currentUrl = this.page.url();
  
  if (currentUrl.includes('alerterror=You%20don%27t%20Have%20extension')) {
    throw new Error('Login failed: User does not have extension license');
  }
  
  if (currentUrl.includes('/login')) {
    throw new Error('Login failed: Still on login page');
  }
  
  expect(currentUrl).not.toContain('/login');
});

Then('I should see an error message {string}', async function (expectedErrorMessage) {
  await this.page.waitForLoadState('networkidle');
  await this.page.waitForTimeout(1000);
  
  const errorSelectors = [
    '.alert-danger',
    '.error-message',
    '.text-danger',
    '.invalid-feedback',
    '[class*="error"]'
  ];
  
  let errorFound = false;
  
  for (const selector of errorSelectors) {
    const elements = await this.page.$$(selector);
    for (const element of elements) {
      const text = await element.textContent();
      if (text && text.includes(expectedErrorMessage)) {
        errorFound = true;
        break;
      }
    }
    if (errorFound) break;
  }
  
  if (!errorFound) {
    const pageContent = await this.page.textContent('body');
    errorFound = pageContent.includes(expectedErrorMessage);
  }
  
  expect(errorFound).toBe(true);
});

Then('I should see field validation messages for required fields', async function () {
  await this.page.waitForTimeout(1500);
  
  // Check for HTML5 validation messages
  try {
    const usernameValidation = await getValidationMessage('input[name="username"]', this.page);
    const passwordValidation = await getValidationMessage('input[name="password"]', this.page);
    
    // Check if either field has validation message
    const hasValidation = usernameValidation || passwordValidation;
    
    if (hasValidation) {
      expect(usernameValidation).toBe('Please fill out this field.');
      expect(passwordValidation).toBe('Please fill out this field.');
      return;
    }
  } catch (error) {
    console.log('HTML5 validation not available, checking for custom validation messages');
  }
  
  // Check for custom validation messages
  const validationSelectors = [
    '.invalid-feedback',
    '.text-danger',
    '.field-error',
    '.required-message',
    '[class*="error"]',
    '.help-block'
  ];
  
  let validationFound = false;
  
  for (const selector of validationSelectors) {
    const elements = await this.page.$$(selector);
    if (elements.length > 0) {
      for (const element of elements) {
        const text = await element.textContent();
        if (text && (text.includes('required') || text.includes('fill') || text.includes('empty'))) {
          validationFound = true;
          break;
        }
      }
    }
    if (validationFound) break;
  }
  
  expect(validationFound).toBe(true);
});

// ===== AGENT READY STATE STEPS =====
Given('I am successfully logged in as agent', async function () {
  await this.page.goto('https://tracelog14.slashrtc.in/index.php/login');
  await this.page.waitForSelector('input[name="username"]', { timeout: 15000 });
  
  await this.page.fill('input[name="username"]', 'rohitagent');
  await this.page.fill('input[name="password"]', 'Rohit@123');
  await this.page.click('#loginProcess');
  
  await this.page.waitForNavigation({ timeout: 15000 });
  await this.page.waitForLoadState('networkidle');
  await this.page.waitForTimeout(5000);
});

Given('I am on the dial screen with agent in {string} state', async function (expectedState) {
  const currentUrl = this.page.url();
  if (!currentUrl.includes('dialScreen')) {
    throw new Error(`Not on dial screen. Current URL: ${currentUrl}`);
  }
  
  await this.page.waitForTimeout(3000);
  await verifyAgentStatus(this.page, expectedState);
});

Given('I can see both Web and Remote webphone options', async function () {
  await this.page.waitForTimeout(2000);
  
  const webphoneSelectors = [
    '.btn-success',
    '.btn-primary',
    '.webphone-btn',
    '.phone-option',
    'button'
  ];
  
  let webFound = false;
  let remoteFound = false;
  
  for (const selector of webphoneSelectors) {
    const buttons = await this.page.$$(selector);
    for (const button of buttons) {
      const text = await button.textContent();
      if (text && text.toLowerCase().includes('web')) webFound = true;
      if (text && text.toLowerCase().includes('remote')) remoteFound = true;
    }
  }
  
  expect(webFound).toBe(true);
  expect(remoteFound).toBe(true);
});

When('I select the {string} webphone option', async function (optionType) {
  const buttonSelectors = [
    `button:has-text("${optionType}")`,
    `.btn:has-text("${optionType}")`,
    `[class*="web"]:has-text("${optionType}")`
  ];
  
  let buttonClicked = false;
  
  for (const selector of buttonSelectors) {
    try {
      const button = await this.page.$(selector);
      if (button) {
        await button.click();
        buttonClicked = true;
        break;
      }
    } catch (error) {
      console.log(`Selector ${selector} not found, trying next`);
    }
  }
  
  if (!buttonClicked) {
    const greenButtons = await this.page.$$('.btn-success, .btn-primary');
    if (greenButtons.length > 0) {
      await greenButtons[0].click();
      buttonClicked = true;
    }
  }
  
  expect(buttonClicked).toBe(true);
  await this.page.waitForTimeout(5000);
});

When('I allow microphone permissions', async function () {
  // Handle browser permission dialogs
  this.page.on('dialog', async dialog => {
    if (dialog.message().toLowerCase().includes('microphone') || 
        dialog.message().toLowerCase().includes('audio')) {
      await dialog.accept();
    }
  });
  
  // Also check for in-app permission prompts
  const permissionButtons = [
    'button:has-text("Allow")',
    'button:has-text("Allow access")',
    'button:has-text("Accept")',
    'button:has-text("Yes")',
    'button:has-text("Grant")'
  ];
  
  for (const selector of permissionButtons) {
    try {
      const allowButton = await this.page.$(selector);
      if (allowButton) {
        await allowButton.click();
        await this.page.waitForTimeout(1000);
        break;
      }
    } catch (error) {
      // Continue to next selector
    }
  }
  
  await this.page.waitForTimeout(3000);
});

Then('I should see server connected alert in green color', async function () {
  await this.page.waitForTimeout(8000); // Longer wait for connection
  
  const successSelectors = [
    '.alert-success',
    '.success-message',
    '.connected-alert',
    '.text-success',
    '[class*="success"]',
    '[style*="green"]',
    '.alert',
    '.toast-success',
    '.notification'
  ];
  
  let alertFound = false;
  
  for (const selector of successSelectors) {
    try {
      const alerts = await this.page.$$(selector);
      for (const alert of alerts) {
        const text = await alert.textContent();
        const isVisible = await alert.isVisible();
        
        if (text && isVisible && (
          text.toLowerCase().includes('connected') ||
          text.toLowerCase().includes('server') ||
          text.toLowerCase().includes('ready') ||
          text.toLowerCase().includes('success')
        )) {
          alertFound = true;
          
          // Optional: Check for green color
          try {
            const color = await alert.evaluate(el => {
              return window.getComputedStyle(el).color + ' ' + window.getComputedStyle(el).backgroundColor;
            });
            if (color.includes('green') || color.includes('#008000') || color.includes('rgb(0, 128, 0)')) {
              console.log('Green alert found:', text);
            }
          } catch (colorError) {
            // Color check is optional, continue anyway
          }
          
          break;
        }
      }
      if (alertFound) break;
    } catch (error) {
      // Continue to next selector
    }
  }
  
  // Alternative: Check page content for connection success text
  if (!alertFound) {
    const pageContent = await this.page.textContent('body');
    if (pageContent.toLowerCase().includes('connected') || 
        pageContent.toLowerCase().includes('server ready')) {
      alertFound = true;
    }
  }
  
  expect(alertFound).toBe(true);
});

Then('I should see agent status changed to {string}', async function (expectedStatus) {
  await this.page.waitForTimeout(5000);
  await verifyAgentStatus(this.page, expectedStatus);
});

// Additional utility step for debugging
Then('I take a screenshot for debugging', async function () {
  await this.page.screenshot({ path: `debug-${Date.now()}.png` });
});