'use strict';

const path = require('path');
const { createLogger, format, transports } = require('winston');
require('winston-daily-rotate-file');

// Load config lazily to avoid circular deps
let _config;
function getConfig() {
  if (!_config) _config = require('../config');
  return _config;
}

const { combine, timestamp, printf, colorize, errors } = format;

const logLine = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level.toUpperCase()}] ${stack || message}`;
});

function buildLogger() {
  const cfg = getConfig();
  const logDir = path.resolve(process.cwd(), cfg.logging.dir);

  return createLogger({
    level: cfg.logging.level,
    format: combine(errors({ stack: true }), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logLine),
    transports: [
      new transports.Console({
        format: combine(
          colorize({ all: true }),
          errors({ stack: true }),
          timestamp({ format: 'HH:mm:ss' }),
          logLine
        ),
      }),
      new transports.DailyRotateFile({
        dirname: logDir,
        filename: 'sync-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        maxFiles: '30d',
        zippedArchive: true,
      }),
      new transports.DailyRotateFile({
        dirname: logDir,
        filename: 'error-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        level: 'error',
        maxFiles: '30d',
      }),
    ],
  });
}

const logger = buildLogger();

module.exports = logger;
