#!/usr/bin/env node

/**
 * Generate PDF from Sateva MDM User Manual HTML
 * Requires: npm install puppeteer
 */

const fs = require('fs');
const path = require('path');

async function generatePDF() {
  try {
    // Check if puppeteer is installed
    let puppeteer;
    try {
      puppeteer = require('puppeteer');
    } catch (error) {
      console.log('Installing Puppeteer...');
      require('child_process').execSync('npm install puppeteer', { stdio: 'inherit' });
      puppeteer = require('puppeteer');
    }

    console.log('🚀 Starting PDF generation...');

    // Launch browser
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();

    // Read the HTML file
    const htmlPath = path.join(__dirname, 'Sateva_MDM_User_Manual.html');
    const htmlContent = fs.readFileSync(htmlPath, 'utf8');

    // Set content and wait for fonts to load
    await page.setContent(htmlContent, { 
      waitUntil: 'networkidle0',
      timeout: 30000 
    });

    // Generate PDF with high quality settings
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '1in',
        right: '0.8in',
        bottom: '1in',
        left: '0.8in'
      },
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-size: 10px; color: #666; width: 100%; text-align: center; margin-top: 0.5in;">
          <span style="font-weight: 600;">Sateva MDM User Manual</span>
        </div>
      `,
      footerTemplate: `
        <div style="font-size: 10px; color: #666; width: 100%; text-align: center; margin-bottom: 0.5in;">
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
          <span style="margin-left: 2em;">© 2026 Sateva Technologies</span>
        </div>
      `,
      preferCSSPageSize: false
    });

    // Save PDF
    const outputPath = path.join(__dirname, 'Sateva_MDM_User_Manual.pdf');
    fs.writeFileSync(outputPath, pdfBuffer);

    await browser.close();

    console.log('✅ PDF generated successfully!');
    console.log(`📄 File saved as: ${outputPath}`);
    console.log(`📦 File size: ${(pdfBuffer.length / 1024 / 1024).toFixed(2)} MB`);

    // Also create a quick reference card
    await generateQuickReference();

  } catch (error) {
    console.error('❌ Error generating PDF:', error.message);
    process.exit(1);
  }
}

async function generateQuickReference() {
  const quickRefHTML = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Sateva MDM Quick Reference</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; border-bottom: 3px solid #0B2038; padding-bottom: 20px; margin-bottom: 30px; }
        .logo { background: #0B2038; color: white; width: 60px; height: 60px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; margin-bottom: 15px; }
        .section { margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; color: #0B2038; margin-bottom: 5px; }
        .subtitle { color: #666; margin-bottom: 20px; }
        h3 { color: #0B2038; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
        .step { background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #0B2038; }
        .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 15px 0; }
        .important { font-weight: bold; color: #d73527; }
        ul li { margin-bottom: 5px; }
    </style>
</head>
<body>
    <div class="header">
        <div class="logo">SATEVA</div>
        <div class="title">MDM Quick Reference Card</div>
        <div class="subtitle">Essential steps for device enrollment and management</div>
    </div>

    <div class="section">
        <h3>🏢 Admin: Create Device Enrollment</h3>
        <div class="step">
            <strong>1.</strong> Login to admin portal: <code>http://localhost:3000</code> (admin/admin123)<br>
            <strong>2.</strong> Navigate to MDM → Click "Enroll Device"<br>
            <strong>3.</strong> Enter device name → Click "Generate Enrollment QR"<br>
            <strong>4.</strong> Share QR code with field technician
        </div>
    </div>

    <div class="section">
        <h3>📱 Technician: Enroll Android Device</h3>
        <div class="step">
            <strong>1.</strong> <span class="important">Factory reset device</span> (Settings → System → Reset)<br>
            <strong>2.</strong> Start setup → Connect to WiFi<br>
            <strong>3.</strong> <span class="important">On "Hi there" screen: TAP 6 TIMES</span><br>
            <strong>4.</strong> Scan QR code with camera<br>
            <strong>5.</strong> Wait 5-10 minutes for automatic setup
        </div>
        
        <div class="warning">
            <strong>⚠️ Critical:</strong> Must tap exactly 6 times on welcome screen to activate QR mode!
        </div>
    </div>

    <div class="section">
        <h3>🔧 Device Status Access (MDM Devices Only)</h3>
        <div class="step">
            <strong>How to access:</strong> Long-press Sateva logo on Home screen (2-3 seconds)<br>
            <strong>Shows:</strong> WiFi status, VPN connection, hotspot broadcast, daily stats<br>
            <strong>Controls:</strong> Restart WiFi, Restart VPN, View logs
        </div>
    </div>

    <div class="section">
        <h3>🚨 Emergency Troubleshooting</h3>
        <div class="step">
            <strong>Device unresponsive:</strong> Admin dashboard → Device → Send "Reboot" command<br>
            <strong>Complete reset:</strong> Admin dashboard → Device → Send "Wipe" command<br>
            <strong>Re-enrollment:</strong> Generate new QR code → Factory reset → Re-enroll<br>
            <strong>Network issues:</strong> Device Status screen → "Restart WiFi" or "Restart VPN"
        </div>
    </div>

    <div class="section">
        <h3>📞 Support Information</h3>
        <div class="step">
            <strong>Admin Portal:</strong> http://localhost:3000<br>
            <strong>Requirements:</strong> Android 7.0+, Google Play Services<br>
            <strong>QR Expiration:</strong> 24 hours (generate fresh codes)<br>
            <strong>Status Updates:</strong> Every 30 seconds when online
        </div>
    </div>

    <div style="text-align: center; margin-top: 40px; color: #666; font-size: 12px;">
        <p>© 2026 Sateva Technologies | MDM Quick Reference v1.0</p>
    </div>
</body>
</html>`;

  try {
    const puppeteer = require('puppeteer');
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    
    await page.setContent(quickRefHTML, { waitUntil: 'networkidle0' });
    
    const quickRefBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' }
    });

    const quickRefPath = path.join(__dirname, 'Sateva_MDM_Quick_Reference.pdf');
    fs.writeFileSync(quickRefPath, quickRefBuffer);
    
    await browser.close();
    
    console.log('📋 Quick reference card generated!');
    console.log(`📄 Quick ref saved as: ${quickRefPath}`);
    
  } catch (error) {
    console.log('⚠️  Quick reference generation failed:', error.message);
  }
}

// Run the generator
if (require.main === module) {
  generatePDF();
}

module.exports = { generatePDF };