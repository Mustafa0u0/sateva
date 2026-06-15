// Google Android Management API (AMAPI) wrapper.
//
// Every exported function returns a consistent shape: { success, data, error }.
// Nothing here ever throws to the caller — a missing dependency, missing
// credentials, or an API error is always reported as { success: false, error }.
// This keeps the admin server alive even when MDM is half-configured.
//
// The real AMAPI calls only fire when the MDM layer is fully configured
// (MDM_ENABLED=true + project id + service-account key + enterprise id).
// Until then every call short-circuits to { success: false, error: 'MDM not configured' }.
// See SETUP_MDM.md for how to provision the Google side.

const { mdm } = require('../config');

let cachedClient = null;

const isConfigured = () =>
  Boolean(
    mdm.enabled &&
      mdm.googleProjectId &&
      mdm.googleServiceAccountKey &&
      mdm.googleEnterpriseId
  );

const enterpriseName = () => `enterprises/${mdm.googleEnterpriseId}`;

// Lazily build (and cache) the authenticated AMAPI client. googleapis is
// required inside the function so that, if the dependency is not installed yet,
// it surfaces as a graceful { success:false } rather than a module-load crash.
const getClient = async () => {
  if (cachedClient) {
    return cachedClient;
  }

  // eslint-disable-next-line global-require
  const { google } = require('googleapis');
  const auth = new google.auth.GoogleAuth({
    keyFile: mdm.googleServiceAccountKey,
    scopes: ['https://www.googleapis.com/auth/androidmanagement']
  });
  const authClient = await auth.getClient();
  cachedClient = google.androidmanagement({ version: 'v1', auth: authClient });
  return cachedClient;
};

const run = async (label, fn) => {
  if (!isConfigured()) {
    return { success: false, data: null, error: 'MDM not configured' };
  }

  try {
    const data = await fn();
    return { success: true, data, error: null };
  } catch (error) {
    console.error(`[googleAmapi] ${label} failed:`, error.message);
    return { success: false, data: null, error: error.message };
  }
};

// Create a one-time enrollment token for a device. `deviceId` is stashed in
// additionalData so the status webhook can correlate the Google device back to
// our local mdm_devices row.
const createEnrollmentToken = (deviceId) =>
  run('createEnrollmentToken', async () => {
    const client = await getClient();
    const res = await client.enterprises.enrollmentTokens.create({
      parent: enterpriseName(),
      requestBody: {
        additionalData: deviceId,
        oneTimeOnly: true
      }
    });
    return res.data; // { name, value, qrCode, expirationTimestamp, ... }
  });

// Fetch the live device record from Google (enrollment + applied state).
const getEnrollmentStatus = (googleDeviceId) =>
  run('getEnrollmentStatus', async () => {
    const client = await getClient();
    const res = await client.enterprises.devices.get({
      name: `${enterpriseName()}/devices/${googleDeviceId}`
    });
    return res.data;
  });

// Push a policy to a device. AMAPI models policy as a named resource that is
// upserted via patch, then bound to the device through device.policyName.
const pushPolicy = (googleDeviceId, policyJson) =>
  run('pushPolicy', async () => {
    const client = await getClient();
    const policyName = `${enterpriseName()}/policies/${googleDeviceId}`;

    const policyRes = await client.enterprises.policies.patch({
      name: policyName,
      requestBody: policyJson
    });

    await client.enterprises.devices.patch({
      name: `${enterpriseName()}/devices/${googleDeviceId}`,
      updateMask: 'policyName',
      requestBody: { policyName }
    });

    return policyRes.data;
  });

// Read current device health / applied state.
const getDeviceStatus = (googleDeviceId) =>
  run('getDeviceStatus', async () => {
    const client = await getClient();
    const res = await client.enterprises.devices.get({
      name: `${enterpriseName()}/devices/${googleDeviceId}`
    });
    return res.data;
  });

// Retire / unenroll a device from the enterprise.
const unenrollDevice = (googleDeviceId) =>
  run('unenrollDevice', async () => {
    const client = await getClient();
    const res = await client.enterprises.devices.delete({
      name: `${enterpriseName()}/devices/${googleDeviceId}`
    });
    return res.data || {};
  });

// Send a command to a device (lock, reboot, wipe, etc.)
const sendCommand = (googleDeviceId, commandJson) =>
  run('sendCommand', async () => {
    const client = await getClient();
    const res = await client.enterprises.devices.issueCommand({
      name: `${enterpriseName()}/devices/${googleDeviceId}`,
      requestBody: commandJson
    });
    return res.data || {};
  });

module.exports = {
  isConfigured,
  createEnrollmentToken,
  getEnrollmentStatus,
  pushPolicy,
  getDeviceStatus,
  unenrollDevice,
  sendCommand
};
