"use strict";Object.defineProperty(exports, "__esModule", { value: true });exports.delegateOf = delegateOf; // RSKIP-545 delegation indicator: 0xef0100 followed by the 20-byte delegate address, 23 bytes in all
const DELEGATION_CODE = /^(?:0x)?ef0100([0-9a-f]{40})$/i;

/**
 * Returns the delegate address when the code is a delegation indicator, otherwise null.
 * @param {string} code - Account code as hex, as eth_getCode returns it
 * @returns {string|null} The delegate as a lowercase 0x-prefixed address, or null
 */
function delegateOf(code) {
  if (typeof code !== 'string') return null;
  const match = DELEGATION_CODE.exec(code);
  return match ? `0x${match[1].toLowerCase()}` : null;
}