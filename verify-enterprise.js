const { google } = require('googleapis');

async function verifyEnterprise() {
  try {
    // Load service account credentials
    const keyFile = '/Volumes/SSD/Projects/projects/hostpot/secrets/sateva-mdm-service-account.json';
    
    const auth = new google.auth.GoogleAuth({
      keyFile: keyFile,
      scopes: ['https://www.googleapis.com/auth/androidmanagement'],
      projectId: 'sateva-mdm-prod'
    });
    
    const authClient = await auth.getClient();
    const androidmanagement = google.androidmanagement({ version: 'v1', auth: authClient });
    
    console.log('Testing access to enterprise LC00nrmo0x...\n');
    
    try {
      // Try to get enterprise details
      const enterprise = await androidmanagement.enterprises.get({
        name: 'enterprises/LC00nrmo0x'
      });
      
      console.log('✅ SUCCESS! Service account can access the enterprise.');
      console.log('Enterprise details:', JSON.stringify(enterprise.data, null, 2));
      
    } catch (error) {
      console.log('❌ Service account CANNOT access enterprise LC00nrmo0x');
      console.log('Error:', error.message);
      console.log('\nThis means the enterprise was created with a different account.');
      console.log('\nSolutions:');
      console.log('1. Create a NEW enterprise with THIS service account');
      console.log('2. Use OAuth2 with the account that created the enterprise');
      
      console.log('\n\nLet\'s list what enterprises THIS service account can see:');
      
      try {
        const list = await androidmanagement.enterprises.list({
          projectId: 'sateva-mdm-prod',
          pageSize: 100
        });
        
        if (list.data.enterprises) {
          console.log('\n✅ Enterprises accessible by this service account:');
          list.data.enterprises.forEach(e => {
            console.log(`  - ${e.name} (${e.enterpriseDisplayName})`);
          });
        } else {
          console.log('\n❌ No enterprises accessible by this service account');
        }
      } catch (listError) {
        console.log('Error listing:', listError.message);
      }
    }
    
  } catch (error) {
    console.error('Setup error:', error.message);
  }
}

verifyEnterprise();