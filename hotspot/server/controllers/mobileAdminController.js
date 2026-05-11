const mobilePlatformClient = require('../utils/mobilePlatformClient');

const getMobileOverview = async (req, res) => {
  try {
    const overview = await mobilePlatformClient.getOverview();
    res.json(overview);
  } catch (error) {
    console.error('Get mobile overview error:', error);
    res.status(error.status || 500).json({ error: error.message || 'Failed to load mobile overview' });
  }
};

const getMobileUsers = async (req, res) => {
  try {
    const users = await mobilePlatformClient.getUsers();
    res.json(users);
  } catch (error) {
    console.error('Get mobile users error:', error);
    res.status(error.status || 500).json({ error: error.message || 'Failed to load mobile users' });
  }
};

const getMobileDevices = async (req, res) => {
  try {
    const devices = await mobilePlatformClient.getDevices();
    res.json(devices);
  } catch (error) {
    console.error('Get mobile devices error:', error);
    res.status(error.status || 500).json({ error: error.message || 'Failed to load mobile devices' });
  }
};

const getMobileOrders = async (req, res) => {
  try {
    const orders = await mobilePlatformClient.getOrders();
    res.json(orders);
  } catch (error) {
    console.error('Get mobile orders error:', error);
    res.status(error.status || 500).json({ error: error.message || 'Failed to load mobile orders' });
  }
};

module.exports = {
  getMobileOverview,
  getMobileUsers,
  getMobileDevices,
  getMobileOrders
};
