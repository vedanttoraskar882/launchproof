import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { JSDOM } from 'jsdom';
import assert from 'assert';
import { processSubmission } from '../api/submit.js';

console.log('--- STARTING TARGETED UPDATE VERIFICATION TESTS ---');

const pages = [
  { path: './index.html', route: '/', activeTitle: 'Home' },
  { path: './how-it-works/index.html', route: '/how-it-works', activeTitle: 'How It Works' },
  { path: './services/index.html', route: '/services', activeTitle: 'Services' },
  { path: './about-us/index.html', route: '/about-us', activeTitle: 'About Us' },
  { path: './contact-us/index.html', route: '/contact-us', activeTitle: 'Contact Us' }
];

const allHtmlPages = [
  ...pages,
  { path: './privacy-policy/index.html', route: '/privacy-policy', activeTitle: null }
];

// 1. Verify existence of all pages, founder portrait, and redirect alias
allHtmlPages.forEach(p => {
  assert.ok(existsSync(resolve(p.path)), `Page file must exist: ${p.path}`);
});
assert.ok(existsSync(resolve('./service/index.html')), 'Compatibility alias /service/index.html must exist');
assert.ok(existsSync(resolve('./public/images/sharique-shahid.jpg')), 'Founder portrait image must exist in public/images/sharique-shahid.jpg');
console.log('✔ All page HTML files, privacy policy, redirect alias, and founder portrait exist.');

function loadPageDOM(filePath) {
  const html = readFileSync(resolve(filePath), 'utf-8');
  const dom = new JSDOM(html, { url: 'http://localhost:3000' });
  return { html, document: dom.window.document };
}

// 2. Global Head, Favicon, Visible 5-Link Navigation, and Footer Tests
allHtmlPages.forEach(p => {
  const { html, document } = loadPageDOM(p.path);

  assert.ok(html.includes('<link rel="icon" href="data:,">'), `${p.path} must have blank data:, favicon`);
  assert.ok(html.includes('lang="en-GB"'), `${p.path} must have lang="en-GB"`);

  // No redundant hamburger toggle button
  assert.strictEqual(document.getElementById('mobile-menu-toggle'), null, `${p.path} must not have redundant mobile hamburger toggle`);

  // Brand wordmark links to Home /
  const brand = document.querySelector('.brand-wordmark');
  assert.ok(brand && brand.getAttribute('href') === '/', `${p.path} brand must link to /`);

  // Navigation must contain exactly 5 links in required order
  const navLinks = Array.from(document.querySelectorAll('#primary-navigation .nav-list a'));
  assert.strictEqual(navLinks.length, 5, `${p.path} must have exactly 5 main navigation links`);
  assert.deepStrictEqual(navLinks.map(a => a.textContent.trim()), ['Home', 'How It Works', 'Services', 'About Us', 'Contact Us']);
  assert.deepStrictEqual(navLinks.map(a => a.getAttribute('href')), ['/', '/how-it-works', '/services', '/about-us', '/contact-us']);

  if (p.activeTitle) {
    const activeLink = document.querySelector('#primary-navigation a[aria-current="page"]');
    assert.ok(activeLink && activeLink.textContent.trim() === p.activeTitle, `${p.path} active link must be ${p.activeTitle}`);
  }

  // Header CTA button
  const headerBtn = document.querySelector('.header-actions a');
  assert.ok(headerBtn && headerBtn.textContent.trim() === 'Join Early Access' && headerBtn.getAttribute('href') === '/contact-us#early-access');

  // Footer checks
  const footerLinks = Array.from(document.querySelectorAll('.footer-nav .footer-list a')).map(a => a.textContent.trim());
  assert.deepStrictEqual(footerLinks, ['Home', 'How It Works', 'Services', 'About Us', 'Contact Us']);

  const linkedInLink = document.querySelector('footer a[href*="linkedin.com/in/sharique-shahid-6bab2744a"]');
  assert.ok(linkedInLink, `${p.path} footer must include verified LinkedIn URL`);

  const privacyLink = document.querySelector('footer a[href="/privacy-policy"]');
  assert.ok(privacyLink, `${p.path} footer must include Privacy Policy link`);

  const footerText = document.querySelector('footer').textContent;
  assert.ok(footerText.includes('© 2026 LaunchProof. All rights reserved.'), `${p.path} footer must include 2026 copyright`);
  assert.ok(!footerText.includes('[BUSINESS_EMAIL]') && !footerText.includes('[LINKEDIN_URL]'), `${p.path} footer must not contain raw placeholders`);
});
console.log('✔ Visible 5-link navigation, blank favicon, and professional footer verified across all pages.');

// 3. HOME PAGE (/) VERIFICATION
{
  const { document } = loadPageDOM('./index.html');
  const bodyText = document.body.textContent;

  assert.ok(bodyText.includes('LaunchProof is currently in development and accepting expressions of interest for its upcoming pilot programme.'), 'Home dev status notice exact');

  const decisionRoom = document.querySelector('.decision-room-card');
  assert.ok(decisionRoom && decisionRoom.textContent.includes('Illustrative platform preview'), 'Decision room labelled Illustrative platform preview');

  // Innovation Section: "Our Innovation"
  const innovationSecs = document.querySelectorAll('.section-innovation');
  assert.strictEqual(innovationSecs.length, 1, 'Our Innovation appears exactly once on Home');
  const innovationSec = innovationSecs[0];
  assert.strictEqual(innovationSec.querySelector('h2').textContent.trim(), 'Our Innovation');
  assert.ok(innovationSec.textContent.includes('What makes LaunchProof different is its planned approach to bringing multiple sources of product validation evidence into one structured decision process.'));
  assert.ok(innovationSec.textContent.includes('Integrated Product Validation'));
  assert.ok(innovationSec.textContent.includes('LaunchProof is being developed to combine demand, competition, pricing and supplier risk analysis, helping founders assess a product idea from several connected perspectives.'));
  assert.ok(innovationSec.textContent.includes('Evidence Before Inventory Investment'));
  assert.ok(innovationSec.textContent.includes('The planned platform will help founders assess customer demand and commercial assumptions before committing significant capital to stock.'));
  assert.ok(innovationSec.textContent.includes('Structured Product Viability Decisions'));
  assert.ok(innovationSec.textContent.includes('LaunchProof’s planned decision framework will bring evidence together to support Go, Revise or Stop recommendations, with clear explanations of the factors behind each outcome.'));

  console.log('✔ Home page Our Innovation, development status, and illustrative preview verified.');
}

// 4. SERVICES (/services) VERIFICATION
{
  const { document } = loadPageDOM('./services/index.html');
  const pricingSec = document.getElementById('pricing');
  assert.strictEqual(pricingSec.querySelector('h2').textContent.trim(), 'Planned Launch Pricing');
  assert.ok(pricingSec.textContent.includes('LaunchProof is currently in development. The following prices are planned for launch and may be refined before the platform becomes available. Prices exclude VAT.'));

  assert.strictEqual(document.querySelectorAll('.module-card').length, 9, 'All 9 modules present');
  assert.ok(pricingSec.textContent.includes('£0') && pricingSec.textContent.includes('£39') && pricingSec.textContent.includes('£119') && pricingSec.textContent.includes('£349') && pricingSec.textContent.includes('£149') && pricingSec.textContent.includes('£450'));

  console.log('✔ Services page 9 modules and Planned Launch Pricing verified.');
}

// 5. ABOUT US (/about-us) VERIFICATION
{
  const { document } = loadPageDOM('./about-us/index.html');
  const bodyText = document.body.textContent;

  assert.ok(bodyText.includes('Meet Our Founder'), 'Heading Meet Our Founder present');
  assert.ok(bodyText.includes('Sharique Shahid'), 'Founder name present');
  assert.ok(bodyText.includes('Founder & Managing Director'), 'Founder designation present');
  assert.ok(bodyText.includes('With an MSc in International Business Management from the University of Stirling and practical experience in e-commerce'), 'New founder bio para 1 present');
  assert.ok(bodyText.includes('While developing my UK-based women’s wellness brand, HerSync, I identified a critical problem'), 'New founder bio para 2 present');
  assert.ok(bodyText.includes('This inspired me to develop LaunchProof, an e-commerce product validation platform designed to help entrepreneurs validate demand'), 'New founder bio para 3 present');
  assert.ok(!bodyText.includes('two years and three months in manufacturing-sector marketing'), 'Old conflicting founder bio removed');

  const portrait = document.querySelector('.founder-portrait-img');
  assert.ok(portrait, 'Founder portrait img element present');
  assert.strictEqual(portrait.getAttribute('src'), '/images/sharique-shahid.jpg');
  assert.strictEqual(portrait.getAttribute('alt'), 'Sharique Shahid, Founder & Managing Director of LaunchProof');
  assert.ok(portrait.getAttribute('width') && portrait.getAttribute('height'), 'Image dimensions set to prevent layout shift');

  console.log('✔ About Us Meet Our Founder, portrait, and updated biography verified.');
}

// 6. CONTACT US (/contact-us) & PRIVACY POLICY VERIFICATION
{
  const { document } = loadPageDOM('./contact-us/index.html');
  const bodyText = document.body.textContent;

  assert.ok(bodyText.includes('LaunchProof is currently in development and accepting expressions of interest for its upcoming pilot programme.'), 'Development notice above registration form');
  assert.ok(document.querySelector('.form-privacy-notice a[href="/privacy-policy"]'), 'Short privacy notice linking to Privacy Policy beside form');

  const mainJs = readFileSync(resolve('./src/main.js'), 'utf-8');
  assert.ok(mainJs.includes('Thank you for registering your interest in LaunchProof’s upcoming pilot programme.'), 'Early access success message updated');

  const submitJs = readFileSync(resolve('./api/submit.js'), 'utf-8');
  assert.ok(submitJs.includes('LaunchProof — Pilot Expression of Interest'), 'Early access email subject updated');
  assert.ok(submitJs.includes('LaunchProof — Contact Enquiry'), 'Contact enquiry email subject present');

  console.log('✔ Contact Us privacy notice, success message, and email subjects verified.');
}

// 7. SERVERLESS API VALIDATION & TEST-MODE SUBMISSION
{
  process.env.EMAIL_TEST_MODE = 'true';
  const eaRes = await processSubmission({
    type: 'early-access',
    fullName: 'Test Registrant',
    phoneNumber: '+44 7700 900077',
    emailAddress: 'test@example.co.uk',
    organisationName: 'Test Ventures Ltd'
  });
  assert.strictEqual(eaRes.status, 200);

  const ctRes = await processSubmission({
    type: 'contact',
    fullName: 'Test Enquirer',
    emailAddress: 'enquirer@example.co.uk',
    subject: 'Test Subject',
    message: 'Test enquiry message.'
  });
  assert.strictEqual(ctRes.status, 200);
  delete process.env.EMAIL_TEST_MODE;

  console.log('✔ Serverless API test-mode submissions verified.');
}

console.log('--- ALL TARGETED UPDATE VERIFICATION TESTS PASSED! ---');
