const PDFDocument = require('pdfkit');
const fs = require('fs').promises;
const path = require('path');

const generateVoucherPDF = async (vouchers, planDetails, hotelName = 'Sateva Hotspot') => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 40, bottom: 40, left: 40, right: 40 }
      });

      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Page dimensions
      const pageWidth = 595.28;
      const pageHeight = 841.89;
      const margin = 40;
      const contentWidth = pageWidth - (margin * 2);
      const contentHeight = pageHeight - (margin * 2);

      // Card dimensions (6 cards per page in 2x3 grid, business card size)
      const cardsPerRow = 2;
      const cardsPerColumn = 3;
      const cardsPerPage = cardsPerRow * cardsPerColumn;
      const cardWidth = 240; // Business card width (~3.5 inches at 72 DPI)
      const cardHeight = 160; // Business card height (~2.25 inches at 72 DPI)
      const cardSpacingX = 20;
      const cardSpacingY = 20;

      let currentPage = 0;
      let cardIndex = 0;

      // Helper function to start a new page
      const startNewPage = () => {
        if (currentPage > 0) {
          doc.addPage();
        }
        currentPage++;

        // Page header
        doc.fontSize(20)
           .fillColor('#4F46E5')
           .text(hotelName, margin, margin, { width: contentWidth, align: 'center' });

        doc.fontSize(12)
           .fillColor('#6B7280')
           .text(`Access Vouchers - ${planDetails.name || 'VPN Plan'}`, margin, margin + 30, { 
             width: contentWidth, 
             align: 'center' 
           });

        doc.fontSize(10)
           .fillColor('#9CA3AF')
           .text(`Generated on ${new Date().toLocaleDateString()}`, margin, margin + 50, { 
             width: contentWidth, 
             align: 'center' 
           });
      };

      // Process each voucher
      for (let i = 0; i < vouchers.length; i++) {
        const voucher = vouchers[i];
        const pageCardIndex = cardIndex % cardsPerPage;

        // Start new page if needed
        if (pageCardIndex === 0) {
          startNewPage();
        }

        // Calculate card position (centered on page)
        const row = Math.floor(pageCardIndex / cardsPerRow);
        const col = pageCardIndex % cardsPerRow;
        const totalWidth = (cardsPerRow * cardWidth) + ((cardsPerRow - 1) * cardSpacingX);
        const totalHeight = (cardsPerColumn * cardHeight) + ((cardsPerColumn - 1) * cardSpacingY);
        const startX = margin + (contentWidth - totalWidth) / 2;
        const startY = margin + 80 + (contentHeight - 80 - totalHeight) / 2;
        const cardX = startX + (col * (cardWidth + cardSpacingX));
        const cardY = startY + (row * (cardHeight + cardSpacingY));

        // Draw card border with rounded corners effect
        doc.save();
        doc.roundedRect(cardX, cardY, cardWidth, cardHeight, 8)
           .lineWidth(2)
           .strokeColor('#E5E7EB')
           .stroke();

        // Card header with gradient-like effect
        doc.roundedRect(cardX + 2, cardY + 2, cardWidth - 4, 35, 6)
           .fillColor('#F3F4F6')
           .fill();

        // Try to add logo (smaller for business card)
        const logoSize = 16;
        const logoX = cardX + 8;
        const logoY = cardY + 6;
        
        try {
          // Check for logo in multiple locations
          const logoPath = path.join(__dirname, '../../logo.png');
          const altLogoPath = path.join(__dirname, '../../client/public/logo.png');
          
          let validLogoPath = null;
          if (await fs.access(logoPath).then(() => true).catch(() => false)) {
            validLogoPath = logoPath;
          } else if (await fs.access(altLogoPath).then(() => true).catch(() => false)) {
            validLogoPath = altLogoPath;
          }
          
          if (validLogoPath) {
            doc.image(validLogoPath, logoX, logoY, { width: logoSize, height: logoSize });
            
            // Hotel name next to logo (smaller text)
            doc.fontSize(10)
               .fillColor('#374151')
               .text(hotelName, logoX + logoSize + 4, logoY + 3, { 
                 width: cardWidth - logoSize - 20, 
                 align: 'left' 
               });
          } else {
            // Hotel name centered if no logo (smaller text)
            doc.fontSize(10)
               .fillColor('#374151')
               .text(hotelName, cardX + 8, cardY + 12, { 
                 width: cardWidth - 16, 
                 align: 'center' 
               });
          }
        } catch (error) {
          console.warn('Could not load logo, using text only');
          // Hotel name centered if logo fails (smaller text)
          doc.fontSize(10)
             .fillColor('#374151')
             .text(hotelName, cardX + 8, cardY + 12, { 
               width: cardWidth - 16, 
               align: 'center' 
             });
        }

        // Plan details (smaller text)
        doc.fontSize(8)
           .fillColor('#6B7280')
           .text(`${planDetails.name || 'VPN Plan'} - ${planDetails.up_mbps || 'N/A'}/${planDetails.down_mbps || 'N/A'} Mbps`, 
                 cardX + 8, cardY + 42, { 
                   width: cardWidth - 16, 
                   align: 'center' 
                 });

        // Voucher code with box (smaller)
        const codeY = cardY + 58;
        doc.roundedRect(cardX + 8, codeY, cardWidth - 16, 20, 3)
           .fillColor('#F9FAFB')
           .stroke()
           .fill();

        doc.fontSize(11)
           .fillColor('#1F2937')
           .font('Courier')
           .text(voucher.code, cardX + 8, codeY + 5, { 
             width: cardWidth - 16, 
             align: 'center' 
           });

        // QR Code (smaller for business card)
        const qrSize = 50;
        const qrX = cardX + (cardWidth - qrSize) / 2;
        const qrY = cardY + 85;

        try {
          // Try to load and embed the actual QR code
          if (voucher.qr_path && await fs.access(voucher.qr_path).then(() => true).catch(() => false)) {
            doc.image(voucher.qr_path, qrX, qrY, { width: qrSize, height: qrSize });
          } else {
            // Draw QR placeholder
            doc.roundedRect(qrX, qrY, qrSize, qrSize, 4)
               .fillColor('#F3F4F6')
               .stroke()
               .fill();

            doc.fontSize(8)
               .fillColor('#9CA3AF')
               .text('QR Code', qrX, qrY + qrSize/2 - 4, { 
                 width: qrSize, 
                 align: 'center' 
               });
          }
        } catch (error) {
          console.warn(`Could not load QR code for voucher ${voucher.code}:`, error.message);
          // Draw placeholder
          doc.roundedRect(qrX, qrY, qrSize, qrSize, 4)
             .fillColor('#F3F4F6')
             .stroke()
             .fill();

          doc.fontSize(8)
             .fillColor('#9CA3AF')
             .text('QR Code', qrX, qrY + qrSize/2 - 4, { 
               width: qrSize, 
               align: 'center' 
             });
        }

        // Compact instructions (make sure they fit in card)
        const instructionsY = cardY + 140;
        const maxInstructionsY = cardY + cardHeight - 15; // Leave margin at bottom
        
        if (instructionsY < maxInstructionsY) {
          doc.font('Helvetica')
             .fontSize(6)
             .fillColor('#6B7280')
             .text('1. Scan QR or visit portal', cardX + 8, instructionsY, { 
               width: cardWidth - 16, 
               align: 'center',
               height: 8,
               ellipsis: true
             });

          if (instructionsY + 8 < maxInstructionsY) {
            doc.text('2. Enter code & activate', cardX + 8, instructionsY + 8, { 
              width: cardWidth - 16, 
              align: 'center',
              height: 8,
              ellipsis: true
            });
          }
        }

        // Portal URL at bottom (ensure it fits)
        const urlY = Math.min(cardY + cardHeight - 12, instructionsY + 16);
        doc.fontSize(5)
           .fillColor('#9CA3AF')
           .text('http://10.200.0.1:3001', cardX + 8, urlY, { 
             width: cardWidth - 16, 
             align: 'center',
             height: 6,
             ellipsis: true
           });

        // Expiry date if available (bottom right corner, ensure it fits)
        if (voucher.expires_at) {
          const expiryDate = new Date(voucher.expires_at).toLocaleDateString();
          const expiryY = cardY + cardHeight - 8;
          doc.fontSize(5)
             .fillColor('#EF4444')
             .text(`Exp: ${expiryDate}`, cardX + cardWidth - 60, expiryY, { 
               width: 55, 
               align: 'right',
               height: 6,
               ellipsis: true
             });
        }

        doc.restore();
        cardIndex++;
      }

      // Add footer on last page
      const footerY = pageHeight - margin - 20;
      doc.fontSize(8)
         .fillColor('#9CA3AF')
         .text(`Total vouchers: ${vouchers.length} | Generated: ${new Date().toLocaleString()}`, 
               margin, footerY, { 
                 width: contentWidth, 
                 align: 'center' 
               });

      doc.end();

    } catch (error) {
      reject(error);
    }
  });
};

const generateBulkVoucherPDF = async (vouchers, plans, hotelName = 'Sateva Hotspot') => {
  // Group vouchers by plan for better organization
  const vouchersByPlan = vouchers.reduce((acc, voucher) => {
    const planId = voucher.plan_id;
    if (!acc[planId]) {
      acc[planId] = {
        vouchers: [],
        plan: plans.find(p => p.id === planId) || { name: 'Unknown Plan', up_mbps: 'N/A', down_mbps: 'N/A' }
      };
    }
    acc[planId].vouchers.push(voucher);
    return acc;
  }, {});

  // Generate separate PDFs for each plan and combine them
  const pdfBuffers = [];
  
  for (const [planId, data] of Object.entries(vouchersByPlan)) {
    const pdfBuffer = await generateVoucherPDF(data.vouchers, data.plan, hotelName);
    pdfBuffers.push(pdfBuffer);
  }

  // If only one plan, return that PDF
  if (pdfBuffers.length === 1) {
    return pdfBuffers[0];
  }

  // If multiple plans, create a combined PDF
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margins: { top: 40, bottom: 40, left: 40, right: 40 } });
      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Title page
      doc.fontSize(24)
         .fillColor('#4F46E5')
         .text(hotelName, { align: 'center' });

      doc.moveDown(2);

      doc.fontSize(18)
         .fillColor('#374151')
         .text('Access Voucher Collection', { align: 'center' });

      doc.moveDown(2);

      doc.fontSize(12)
         .fillColor('#6B7280')
         .text(`Generated on ${new Date().toLocaleString()}`, { align: 'center' });

      doc.moveDown(2);

      // Summary
      doc.fontSize(14)
         .fillColor('#1F2937')
         .text('Summary:', { align: 'left' });

      let totalVouchers = 0;
      Object.entries(vouchersByPlan).forEach(([planId, data]) => {
        totalVouchers += data.vouchers.length;
        doc.fontSize(12)
           .fillColor('#374151')
           .text(`• ${data.plan.name}: ${data.vouchers.length} vouchers`);
      });

      doc.moveDown(1);
      doc.fontSize(12)
         .fillColor('#1F2937')
         .text(`Total vouchers: ${totalVouchers}`);

      doc.end();

    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generateVoucherPDF,
  generateBulkVoucherPDF
};
