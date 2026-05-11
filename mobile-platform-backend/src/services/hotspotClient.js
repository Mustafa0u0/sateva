const { hotspot } = require('../config');
const { requestJson } = require('../utils/httpClient');

const ensureHotspotBridgeConfig = () => {
  if (!hotspot.baseUrl || !hotspot.secret) {
    throw new Error('Hotspot internal bridge is not configured');
  }
};

const bridgeRequest = async (method, path, body) => {
  ensureHotspotBridgeConfig();
  const response = await requestJson(method, `${hotspot.baseUrl}${path}`, {
    headers: {
      'x-service-secret': hotspot.secret
    },
    body
  });
  return response.data;
};

const listPlans = async () => bridgeRequest('GET', '/mobile/plans');
const createVoucher = async (payload) => bridgeRequest('POST', '/mobile/vouchers', payload);
const createWireGuardPeer = async (payload) => bridgeRequest('POST', '/mobile/wg-peers', payload);
const activateSession = async (payload) => bridgeRequest('POST', '/mobile/activate-session', payload);
const getSession = async ({ voucherCode, clientIp }) =>
  bridgeRequest('GET', `/mobile/session?voucher_code=${encodeURIComponent(voucherCode)}&client_ip=${encodeURIComponent(clientIp)}`);

module.exports = {
  listPlans,
  createVoucher,
  createWireGuardPeer,
  activateSession,
  getSession
};
