#!/usr/bin/env node
'use strict';

require('dotenv').config();

const { runHealthCheck } = require('./src/services/healthService');
const logger = require('./src/logging/logger');

runHealthCheck()
  .then(({ allOk }) => process.exit(allOk ? 0 : 1))
  .catch(err => {
    logger.error('Health check error:', err.message);
    process.exit(1);
  });
