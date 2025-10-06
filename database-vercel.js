const fs = require('fs-extra');
const path = require('path');

class VercelDB {
  constructor(dbPath = '/tmp/database.json') {
    this.dbPath = dbPath;
    this.data = {
      codes: [],
      devices: [],
      usage_logs: [],
      admin_users: [],
      nextId: { codes: 1, devices: 1, usage_logs: 1, admin_users: 1 }
    };
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.dbPath)) {
        this.data = fs.readJsonSync(this.dbPath);
      } else {
        this.save();
      }
    } catch (err) {
      console.error('Error loading database:', err);
      this.save();
    }
  }

  save() {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeJsonSync(this.dbPath, this.data, { spaces: 2 });
    } catch (err) {
      console.error('Error saving database:', err);
    }
  }

  // Generic methods
  insert(table, record) {
    const id = this.data.nextId[table]++;
    const newRecord = { id, ...record };
    this.data[table].push(newRecord);
    this.save();
    return newRecord;
  }

  find(table, condition = {}) {
    return this.data[table].filter(record => {
      return Object.keys(condition).every(key => record[key] === condition[key]);
    });
  }

  findOne(table, condition = {}) {
    return this.data[table].find(record => {
      return Object.keys(condition).every(key => record[key] === condition[key]);
    });
  }

  update(table, condition, updates) {
    const records = this.data[table];
    let updated = 0;
    
    records.forEach(record => {
      if (Object.keys(condition).every(key => record[key] === condition[key])) {
        Object.assign(record, updates);
        updated++;
      }
    });
    
    if (updated > 0) {
      this.save();
    }
    return updated;
  }

  delete(table, condition) {
    const initialLength = this.data[table].length;
    this.data[table] = this.data[table].filter(record => {
      return !Object.keys(condition).every(key => record[key] === condition[key]);
    });
    
    const deleted = initialLength - this.data[table].length;
    if (deleted > 0) {
      this.save();
    }
    return deleted;
  }

  // Specific methods for our use case
  createCode(code, expiresAt, generatedBy = 'system') {
    return this.insert('codes', {
      code,
      created_at: new Date().toISOString(),
      expires_at: expiresAt,
      max_devices: 2,
      used_devices: 0,
      is_active: 1,
      generated_by: generatedBy
    });
  }

  findActiveCode(code) {
    const now = new Date().toISOString();
    const codeRecord = this.findOne('codes', { code, is_active: 1 });
    return codeRecord && codeRecord.expires_at > now ? codeRecord : null;
  }

  registerDevice(codeId, deviceMac, deviceName) {
    return this.insert('devices', {
      code_id: codeId,
      device_mac: deviceMac,
      device_name: deviceName,
      connected_at: new Date().toISOString(),
      last_seen: new Date().toISOString(),
      is_active: 1
    });
  }

  findDeviceByCodeAndMac(codeId, deviceMac) {
    return this.findOne('devices', {
      code_id: codeId,
      device_mac: deviceMac,
      is_active: 1
    });
  }

  updateDeviceLastSeen(deviceId) {
    return this.update('devices', { id: deviceId }, {
      last_seen: new Date().toISOString()
    });
  }

  incrementCodeUsage(codeId) {
    const code = this.findOne('codes', { id: codeId });
    if (code) {
      return this.update('codes', { id: codeId }, {
        used_devices: code.used_devices + 1
      });
    }
    return 0;
  }

  logUsage(codeId, deviceMac, action, ipAddress, userAgent) {
    return this.insert('usage_logs', {
      code_id: codeId,
      device_mac: deviceMac,
      action,
      timestamp: new Date().toISOString(),
      ip_address: ipAddress,
      user_agent: userAgent
    });
  }

  getStats() {
    const now = new Date().toISOString();
    const today = new Date().toISOString().split('T')[0];
    
    return {
      total_codes: this.data.codes.length,
      active_codes: this.data.codes.filter(code => 
        code.is_active === 1 && code.expires_at > now
      ).length,
      total_devices: this.data.devices.filter(device => device.is_active === 1).length,
      today_codes: this.data.codes.filter(code => 
        code.created_at.startsWith(today)
      ).length
    };
  }

  getRecentCodes(limit = 50) {
    return this.data.codes
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, limit)
      .map(code => {
        const deviceCount = this.data.devices.filter(device => 
          device.code_id === code.id && device.is_active === 1
        ).length;
        return { ...code, device_count: deviceCount };
      });
  }

  getCodeWithDevices(code) {
    const codeRecord = this.findOne('codes', { code });
    if (!codeRecord) return null;

    const devices = this.find('devices', { 
      code_id: codeRecord.id, 
      is_active: 1 
    });

    return {
      ...codeRecord,
      devices
    };
  }

  cleanupExpired() {
    const now = new Date().toISOString();
    
    // Deactivate expired codes
    this.update('codes', 
      { is_active: 1 }, 
      { is_active: 0 }
    );
    
    // Deactivate devices for expired codes
    const expiredCodeIds = this.data.codes
      .filter(code => code.expires_at <= now)
      .map(code => code.id);
    
    expiredCodeIds.forEach(codeId => {
      this.update('devices', 
        { code_id: codeId, is_active: 1 }, 
        { is_active: 0 }
      );
    });
  }

  // Initialize sample data
  initializeSampleData() {
    if (this.data.codes.length > 0) return; // Already initialized

    try {
      // Insert sample admin user
      this.insert('admin_users', {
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
        this.createCode(sample.code, expiresAt.toISOString(), 'system');
      });

      console.log('Sample data initialized for Vercel deployment');
    } catch (err) {
      console.error('Error initializing sample data:', err);
    }
  }
}

module.exports = VercelDB;
