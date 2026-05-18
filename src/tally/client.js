'use strict';

const axios = require('axios');
const config = require('../config');
const logger = require('../logging/logger');
const { withRetry } = require('../utils/retry');

class TallyClient {
  constructor() {
    this.baseUrl = config.tally.baseUrl;
    this.timeoutMs = config.tally.timeoutMs;
  }

  /**
   * Sends an XML request to the TallyPrime XML Gateway and returns raw XML string.
   */
  async sendRequest(xmlBody) {
    return withRetry(
      async () => {
        logger.debug(`POST ${this.baseUrl} (${xmlBody.length} bytes)`);
        const res = await axios.post(this.baseUrl, xmlBody, {
          headers: { 'Content-Type': 'text/xml', 'Content-Length': Buffer.byteLength(xmlBody) },
          timeout: this.timeoutMs,
          responseType: 'text',
        });
        if (res.status !== 200) {
          throw new Error(`Tally returned HTTP ${res.status}`);
        }
        return res.data;
      },
      { retries: 3, baseMs: 1500, label: 'TallyRequest' }
    );
  }

  /**
   * Quick reachability check — sends a minimal XML ping.
   */
  async checkHealth() {
    const pingXml = `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC><REPORTNAME>List of Companies</REPORTNAME><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`;
    try {
      const data = await this.sendRequest(pingXml);
      return { ok: true, raw: data.slice(0, 200) };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }
}

const tallyClient = new TallyClient();
module.exports = tallyClient;
