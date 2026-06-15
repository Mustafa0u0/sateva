const { google } = require('googleapis');

async function listEnterprises() {
  try {
    // Load service account credentials
    const keyFile = '/Volumes/SSD/Projects/projects/hostpot/secrets/satevamdm-888e8ce7fca7.json';
    
    // Create auth client with project ID explicitly set
    const auth = new google.auth.GoogleAuth({
      keyFile: keyFile,
      scopes: ['https://www.googleapis.com/auth/androidmanagement'],
      projectId: 'satevamdm'
    });
    
    const authClient = await auth.getClient();
    
    // Set the project ID in the auth client
    authClient.projectId = 'satevamdm';
    
    const androidmanagement = google.androidmanagement({ version: 'v1', auth: authClient });
    
    console.log('Listing enterprises for service account...\n');
    
    // List enterprises with project parameter
    const listResponse = await androidmanagement.enterprises.list({
      projectId: 'satevamdm',
      pageSize: 100
    });
    
    if (listResponse.data.enterprises && listResponse.data.enterprises.length > 0) {
      console.log('✅ Found enterprises:\n');
      listResponse.data.enterprises.forEach((enterprise, index) => {
        console.log(`Enterprise #${index + 1}:`);
        console.log(`  Full Name: ${enterprise.name}`);
        console.log(`  Enterprise ID: ${enterprise.name.split('/')[1]}`);
        console.log(`  Display Name: ${enterprise.enterpriseDisplayName || 'N/A'}`);
        console.log('');
      });
      
      // Get the most recent one
      const latestEnterprise = listResponse.data.enterprises[listResponse.data.enterprises.length - 1];
      const enterpriseId = latestEnterprise.name.split('/')[1];
      
      console.log('📝 Use this in your .env file:');
      console.log(`GOOGLE_AMAPI_ENTERPRISE_ID=${enterpriseId}`);
      
    } else {
      console.log('❌ No enterprises found for this service account.');
      console.log('\nPossible reasons:');
      console.log('1. The enterprise was created with a different account');
      console.log('2. The service account doesn\'t have access');
      console.log('3. The enterprise creation didn\'t complete properly');
      console.log('\nTry creating a new enterprise by:');
      console.log('1. Running: node create-enterprise.js');
      console.log('2. Opening the signup URL it provides');
      console.log('3. Completing the signup process');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response && error.response.data) {
      console.error('Details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

listEnterprises();