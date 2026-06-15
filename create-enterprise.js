const { google } = require('googleapis');
const fs = require('fs');

async function createEnterprise() {
  try {
    // Load service account credentials
    const keyFile = '/Volumes/SSD/Projects/projects/hostpot/secrets/satevamdm-888e8ce7fca7.json';
    
    // Create auth client
    const auth = new google.auth.GoogleAuth({
      keyFile: keyFile,
      scopes: ['https://www.googleapis.com/auth/androidmanagement']
    });
    
    const authClient = await auth.getClient();
    const androidmanagement = google.androidmanagement({ version: 'v1', auth: authClient });
    
    // First, create a signup URL
    console.log('Creating signup URL...');
    const signupResponse = await androidmanagement.signupUrls.create({
      requestBody: {
        projectId: 'satevamdm',
        callbackUrl: 'https://localhost:3000'  // Dummy URL, won't actually use
      }
    });
    
    console.log('Signup URL created:', signupResponse.data.url);
    console.log('\nIMPORTANT: This URL would normally be used for manual signup.');
    console.log('Since we need manual enterprise creation through the web interface,');
    console.log('you should use the existing enterprise created via Colab.');
    
    // List existing enterprises instead
    console.log('\nListing enterprises accessible by this service account...');
    const listResponse = await androidmanagement.enterprises.list();
    
    if (listResponse.data.enterprises) {
      console.log('Found enterprises:', listResponse.data.enterprises);
    } else {
      console.log('No enterprises found for this service account.');
      console.log('\nThe enterprise created in Colab belongs to your personal account.');
      console.log('You need to create a new enterprise with THIS service account.');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
    if (error.errors) {
      console.error('Details:', JSON.stringify(error.errors, null, 2));
    }
  }
}

createEnterprise();