const { google } = require('googleapis');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function completeEnterpriseCreation() {
  try {
    // Load service account credentials
    const keyFile = '/Volumes/SSD/Projects/projects/hostpot/secrets/satevamdm-888e8ce7fca7.json';
    
    const auth = new google.auth.GoogleAuth({
      keyFile: keyFile,
      scopes: ['https://www.googleapis.com/auth/androidmanagement'],
      projectId: 'satevamdm'
    });
    
    const authClient = await auth.getClient();
    const androidmanagement = google.androidmanagement({ version: 'v1', auth: authClient });
    
    console.log('Creating a new signup URL...\n');
    
    // Create a new signup URL
    const signupResponse = await androidmanagement.signupUrls.create({
      requestBody: {
        projectId: 'satevamdm'
      }
    });
    
    const signupUrl = signupResponse.data.url;
    const signupName = signupResponse.data.name;
    
    console.log('✅ Signup URL created!\n');
    console.log('📋 INSTRUCTIONS:');
    console.log('1. Open this URL in your browser:');
    console.log(`   ${signupUrl}\n`);
    console.log('2. Complete the signup with your company details');
    console.log('3. After completion, come back here and press ENTER\n');
    
    await new Promise(resolve => {
      rl.question('Press ENTER after completing the signup in your browser...', resolve);
    });
    
    console.log('\nCreating enterprise from completed signup...');
    
    // Now create the enterprise using the completed signup
    const enterpriseResponse = await androidmanagement.enterprises.create({
      requestBody: {
        enterpriseName: 'YAPO AGBAN LEON EVARISTE',
        projectId: 'satevamdm',
        signupUrlName: signupName
      }
    });
    
    if (enterpriseResponse.data) {
      const enterpriseId = enterpriseResponse.data.name.split('/')[1];
      console.log('\n✅ Enterprise created successfully!');
      console.log(`Enterprise Name: ${enterpriseResponse.data.name}`);
      console.log(`Enterprise ID: ${enterpriseId}`);
      console.log('\n📝 Update your .env file with:');
      console.log(`GOOGLE_AMAPI_ENTERPRISE_ID=${enterpriseId}`);
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.response && error.response.data) {
      console.error('Details:', JSON.stringify(error.response.data, null, 2));
    }
    console.log('\nIf you see "Enterprise already exists", try listing enterprises:');
    console.log('node list-enterprises.js');
  } finally {
    rl.close();
  }
}

completeEnterpriseCreation();