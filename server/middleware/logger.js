const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const rfs = require('rotating-file-stream');

const logDirectory = path.join(__dirname, '../../logs');

// Ensure log directory exists
if (!fs.existsSync(logDirectory)) {
  fs.mkdirSync(logDirectory);
}

// Create a rotating write stream
const accessLogStream = rfs.createStream('access.log', {
  interval: '1d', // rotate daily
  path: logDirectory,
  compress: 'gzip' // compress rotated files
});

const logger = morgan('combined', {
  stream: accessLogStream,
  skip: (req, res) => process.env.NODE_ENV === 'test'
});

const consoleLogger = morgan('dev', {
  skip: (req, res) => process.env.NODE_ENV === 'test'
});

module.exports = { logger, consoleLogger };