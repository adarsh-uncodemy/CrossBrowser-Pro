import 'dotenv/config';
import { chromium, firefox, webkit } from 'playwright';
import { validateTargetUrl } from './utils/validateTargetUrl.js';

console.log('CrossBrowser Pro self-check');
console.log('1. URL validator:', await validateTargetUrl('https://example.com'));
for (const [name, type] of Object.entries({ chromium, firefox, webkit })) {
  try {
    const browser = await type.launch({ headless: true });
    console.log(`2. ${name}: launch OK`);
    await browser.close();
  } catch (error) {
    console.log(`2. ${name}: not installed (${error.message.split('\n')[0]})`);
  }
}
