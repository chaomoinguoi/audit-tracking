const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logger = {
  info: (message, data = {}) => {
    const log = `[${new Date().toISOString()}] INFO: ${message} ${JSON.stringify(data)}\n`;
    console.log(log);
    fs.appendFileSync(path.join(logsDir, 'info.log'), log);
  },
  error: (message, error = {}) => {
    const log = `[${new Date().toISOString()}] ERROR: ${message} ${JSON.stringify(error)}\n`;
    console.error(log);
    fs.appendFileSync(path.join(logsDir, 'error.log'), log);
  },
  warn: (message, data = {}) => {
    const log = `[${new Date().toISOString()}] WARN: ${message} ${JSON.stringify(data)}\n`;
    console.warn(log);
    fs.appendFileSync(path.join(logsDir, 'warn.log'), log);
  },
};

module.exports = logger;