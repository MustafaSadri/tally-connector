'use strict';

/**
 * Minimal CLI argument parser.
 * Supports: --health, --daily, --full, --mock, --from=YYYY-MM-DD, --to=YYYY-MM-DD
 */
function parseArgs(argv) {
  const result = {
    health: false,
    daily: false,
    full: false,
    mock: false,
    from: null,
    to: null,
  };

  for (const arg of argv) {
    if (arg === '--health') result.health = true;
    else if (arg === '--daily') result.daily = true;
    else if (arg === '--full') result.full = true;
    else if (arg === '--mock') result.mock = true;
    else if (arg.startsWith('--from=')) result.from = arg.slice(7);
    else if (arg.startsWith('--to=')) result.to = arg.slice(5);
  }

  return result;
}

module.exports = { parseArgs };
