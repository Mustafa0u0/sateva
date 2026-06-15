#!/usr/bin/env node

/**
 * Générer PDF depuis le Manuel Utilisateur MDM Sateva FR HTML
 * Nécessite: npm install puppeteer
 */

const fs = require('fs');
const path = require('path');

async function genererPDF() {
  try {
    const puppeteer = require('puppeteer');

    console.log('🚀 Démarrage de la génération PDF français...');

    // Lancer le navigateur
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();

    // Lire le fichier HTML français
    const htmlPath = path.join(__dirname, 'Manuel_MDM_Sateva_FR.html');
    const htmlContent = fs.readFileSync(htmlPath, 'utf8');

    // Définir le contenu et attendre le chargement des polices
    await page.setContent(htmlContent, { 
      waitUntil: 'networkidle0',
      timeout: 30000 
    });

    // Générer PDF avec paramètres haute qualité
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
          <span style="font-weight: 600;">Manuel Utilisateur MDM Sateva</span>
        </div>
      `,
      footerTemplate: `
        <div style="font-size: 10px; color: #666; width: 100%; text-align: center; margin-bottom: 0.5in;">
          <span>Page <span class="pageNumber"></span> de <span class="totalPages"></span></span>
          <span style="margin-left: 2em;">© 2026 Sateva Technologies</span>
        </div>
      `,
      preferCSSPageSize: false
    });

    // Sauvegarder PDF
    const outputPath = path.join(__dirname, 'Manuel_MDM_Sateva_FR.pdf');
    fs.writeFileSync(outputPath, pdfBuffer);

    await browser.close();

    console.log('✅ PDF français généré avec succès !');
    console.log(`📄 Fichier sauvegardé comme : ${outputPath}`);
    console.log(`📦 Taille du fichier : ${(pdfBuffer.length / 1024 / 1024).toFixed(2)} MB`);

    // Créer aussi une carte de référence rapide française
    await genererReferenceRapide();

  } catch (error) {
    console.error('❌ Erreur génération PDF :', error.message);
    process.exit(1);
  }
}

async function genererReferenceRapide() {
  const quickRefHTML = `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Carte de Référence Rapide MDM Sateva</title>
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
        <div class="title">Carte de Référence Rapide MDM</div>
        <div class="subtitle">Étapes essentielles pour l'inscription et la gestion d'appareils</div>
    </div>

    <div class="section">
        <h3>🏢 Admin : Créer Inscription d'Appareil</h3>
        <div class="step">
            <strong>1.</strong> Connexion portail admin : <code>http://localhost:3000</code> (admin/admin123)<br>
            <strong>2.</strong> Naviguer vers MDM → Cliquer "Inscrire Appareil"<br>
            <strong>3.</strong> Entrer nom d'appareil → Cliquer "Générer QR d'Inscription"<br>
            <strong>4.</strong> Partager code QR avec technicien terrain
        </div>
    </div>

    <div class="section">
        <h3>📱 Technicien : Inscrire Appareil Android</h3>
        <div class="step">
            <strong>1.</strong> <span class="important">Réinitialisation usine appareil</span> (Paramètres → Système → Réinitialiser)<br>
            <strong>2.</strong> Démarrer installation → Se connecter au WiFi<br>
            <strong>3.</strong> <span class="important">Sur écran "Bonjour" : TAPER 6 FOIS</span><br>
            <strong>4.</strong> Scanner code QR avec caméra<br>
            <strong>5.</strong> Attendre 5-10 minutes pour installation automatique
        </div>
        
        <div class="warning">
            <strong>⚠️ Critique :</strong> Doit taper exactement 6 fois sur écran d'accueil pour activer mode QR !
        </div>
    </div>

    <div class="section">
        <h3>🔧 Accès Statut d'Appareil (Appareils MDM Seulement)</h3>
        <div class="step">
            <strong>Comment accéder :</strong> Appui long sur logo Sateva sur écran d'accueil (2-3 secondes)<br>
            <strong>Affiche :</strong> Statut WiFi, connexion VPN, diffusion hotspot, stats quotidiennes<br>
            <strong>Contrôles :</strong> Redémarrer WiFi, Redémarrer VPN, Voir logs
        </div>
    </div>

    <div class="section">
        <h3>🚨 Dépannage d'Urgence</h3>
        <div class="step">
            <strong>Appareil ne répond plus :</strong> Tableau de bord admin → Appareil → Envoyer commande "Redémarrer"<br>
            <strong>Réinitialisation complète :</strong> Tableau de bord admin → Appareil → Envoyer commande "Effacer"<br>
            <strong>Réinscription :</strong> Générer nouveau code QR → Réinitialisation usine → Réinscrire<br>
            <strong>Problèmes réseau :</strong> Écran Statut d'Appareil → "Redémarrer WiFi" ou "Redémarrer VPN"
        </div>
    </div>

    <div class="section">
        <h3>📞 Informations de Support</h3>
        <div class="step">
            <strong>Portail Admin :</strong> http://localhost:3000<br>
            <strong>Configuration Requise :</strong> Android 7.0+, Google Play Services<br>
            <strong>Expiration QR :</strong> 24 heures (générer codes frais)<br>
            <strong>Mises à Jour Statut :</strong> Toutes les 30 secondes quand en ligne
        </div>
    </div>

    <div style="text-align: center; margin-top: 40px; color: #666; font-size: 12px;">
        <p>© 2026 Sateva Technologies | Référence Rapide MDM v1.0</p>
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

    const quickRefPath = path.join(__dirname, 'Reference_Rapide_MDM_Sateva_FR.pdf');
    fs.writeFileSync(quickRefPath, quickRefBuffer);
    
    await browser.close();
    
    console.log('📋 Carte de référence rapide française générée !');
    console.log(`📄 Référence rapide sauvegardée comme : ${quickRefPath}`);
    
  } catch (error) {
    console.log('⚠️  Génération référence rapide échouée :', error.message);
  }
}

// Exécuter le générateur
if (require.main === module) {
  genererPDF();
}

module.exports = { genererPDF };