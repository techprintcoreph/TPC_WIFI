// Vercel serverless function entry point
const express = require('express');
const SimpleDB = require('./database');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const moment = require('moment');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors());

// Rate limiting - adjusted for Vercel
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200 // Increased for Vercel's serverless nature
});
app.use(limiter);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Initialize database - use Vercel's temp directory
const db = new SimpleDB('/tmp/database.json');

// Generate a new access code
app.post('/api/generate-code', (req, res) => {
  const { adminToken } = req.body;
  
  // Simple admin validation (in production, use proper JWT)
  if (adminToken !== 'admin123') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const code = generateCode();
  const expiresAt = moment().add(1, 'day').format('YYYY-MM-DD HH:mm:ss');

  try {
    const newCode = db.createCode(code, expiresAt, 'admin');
    
    res.json({
      success: true,
      code: code,
      expires_at: expiresAt,
      max_devices: 2
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate code' });
  }
});

// Validate access code
app.post('/api/validate-code', (req, res) => {
  const { code, deviceMac, deviceName } = req.body;

  if (!code || !deviceMac) {
    return res.status(400).json({ error: 'Code and device MAC are required' });
  }

  try {
    // Check if code exists and is valid
    const row = db.findActiveCode(code);

    if (!row) {
      return res.status(404).json({ error: 'Invalid or expired code' });
    }

    // Check if device is already registered
    const device = db.findDeviceByCodeAndMac(row.id, deviceMac);

    if (device) {
      // Device already registered, update last seen
      db.updateDeviceLastSeen(device.id);
      
      // Log usage
      db.logUsage(row.id, deviceMac, 'reconnect', req.ip, req.get('User-Agent'));

      return res.json({
        success: true,
        message: 'Device reconnected successfully',
        expires_at: row.expires_at,
        remaining_time: moment(row.expires_at).diff(moment(), 'minutes')
      });
    }

    // Check if code has available device slots
    if (row.used_devices >= row.max_devices) {
      return res.status(403).json({ error: 'Code has reached maximum device limit' });
    }

    // Register new device
    db.registerDevice(row.id, deviceMac, deviceName || 'Unknown Device');

    // Update used devices count
    db.incrementCodeUsage(row.id);

    // Log usage
    db.logUsage(row.id, deviceMac, 'new_device', req.ip, req.get('User-Agent'));

    res.json({
      success: true,
      message: 'Device registered successfully',
      expires_at: row.expires_at,
      remaining_time: moment(row.expires_at).diff(moment(), 'minutes')
    });
  } catch (err) {
    return res.status(500).json({ error: 'Database error' });
  }
});

// Get code status
app.get('/api/code-status/:code', (req, res) => {
  const { code } = req.params;

  try {
    const codeData = db.getCodeWithDevices(code);

    if (!codeData) {
      return res.status(404).json({ error: 'Code not found' });
    }

    res.json({
      code: codeData.code,
      created_at: codeData.created_at,
      expires_at: codeData.expires_at,
      max_devices: codeData.max_devices,
      used_devices: codeData.used_devices,
      is_active: codeData.is_active,
      is_expired: moment(codeData.expires_at).isBefore(moment()),
      remaining_time: moment(codeData.expires_at).diff(moment(), 'minutes'),
      devices: codeData.devices
    });
  } catch (err) {
    return res.status(500).json({ error: 'Database error' });
  }
});

// Admin dashboard data
app.get('/api/admin/stats', (req, res) => {
  try {
    const stats = db.getStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Get recent codes
app.get('/api/admin/recent-codes', (req, res) => {
  try {
    const codes = db.getRecentCodes(50);
    res.json(codes);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Helper function to generate random code
function generateCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Serve main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve admin page
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Initialize sample data on first run
app.use((req, res, next) => {
  // Check if database is empty and initialize sample data
  if (db.data.codes.length === 0) {
    try {
      // Insert sample admin user
      db.insert('admin_users', {
        username: 'admin',
        password: 'admin123',
        created_at: new Date().toISOString(),
        is_active: 1
      });

      // Generate sample codes
      const sampleCodes = [
        { code: 'ABC12345', hours: 24 },
        { code: 'XYZ67890', hours: 12 },
        { code: 'TEST1234', hours: 6 }
      ];

      sampleCodes.forEach((sample) => {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + sample.hours);
        db.createCode(sample.code, expiresAt.toISOString(), 'system');
      });
    } catch (err) {
      console.error('Error initializing sample data:', err);
    }
  }
  next();
});

// Export for Vercel
module.exports = app;
