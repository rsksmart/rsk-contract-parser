"use strict";Object.defineProperty(exports, "__esModule", { value: true });exports.recoverAuthority = recoverAuthority;var _rskUtils = require("@rsksmart/rsk-utils");
var _secp256k = _interopRequireDefault(require("secp256k1"));function _interopRequireDefault(e) {return e && e.__esModule ? e : { default: e };}

const MAGIC = Buffer.from([0x05]);
const SECP256K1_N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const HALF_N = SECP256K1_N / 2n;
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
// The message secp256k1 3.x throws when a signature recovers no key.
const RECOVER_FAIL = 'couldn\'t recover public key from signature';

const toBigInt = (value, name) => {
  if (!/^0x[0-9a-f]+$/i.test(value)) throw new TypeError(`${name} must be a 0x-prefixed hex string, got ${value}`);
  return BigInt(value);
};

// RLP integers are big-endian with no leading zero bytes, and zero is the empty string.
const integerBytes = (n) => {
  if (n === 0n) return Buffer.alloc(0);
  const hex = n.toString(16);
  return Buffer.from(hex.length % 2 ? `0${hex}` : hex, 'hex');
};

const word = (n) => Buffer.from(n.toString(16).padStart(64, '0'), 'hex');

// RSKIP-545 step 3 skips a tuple whose signature is outside these bounds.
const isValidSignature = (parity, r, s) => parity <= 1n && r > 0n && r < SECP256K1_N && s > 0n && s <= HALF_N;

const addressBytes = (address) => {
  if (!/^0x[0-9a-f]{40}$/i.test(address)) throw new TypeError(`address must be 20 bytes of 0x-prefixed hex, got ${address}`);
  return Buffer.from(address.slice(2), 'hex');
};

/**
 * Recovers the account that signed an RSKIP-545 authorization tuple, as a node returns it in a transaction's authorizationList.
 * Chain id and nonce are not checked: the signer is returned regardless of whether the node applied the tuple.
 * @param {{ chainId: string, address: string, nonce: string, yParity: string, r: string, s: string }} tuple - hex strings
 * @returns {string|null} the authority as a lowercase 0x-prefixed address, or null when the node refuses the signature
 */
function recoverAuthority({ chainId, address, nonce, yParity, r, s }) {
  const parity = toBigInt(yParity, 'yParity');
  const rValue = toBigInt(r, 'r');
  const sValue = toBigInt(s, 's');
  if (!isValidSignature(parity, rValue, sValue)) return null;

  const preimage = Buffer.concat([MAGIC, _rskUtils.rlp.encode([
  integerBytes(toBigInt(chainId, 'chainId')),
  addressBytes(address),
  integerBytes(toBigInt(nonce, 'nonce'))]
  )]);
  const message = Buffer.from((0, _rskUtils.keccak256)(preimage), 'hex');

  let publicKey;
  try {
    publicKey = _secp256k.default.recover(message, Buffer.concat([word(rValue), word(sValue)]), Number(parity), false);
  } catch (err) {
    // No curve point has r as its x coordinate, so no key recovers.
    if (err.message === RECOVER_FAIL) return null;
    throw err;
  }
  const authority = (0, _rskUtils.add0x)((0, _rskUtils.keccak256)(publicKey.subarray(1)).slice(-40));
  return authority === ZERO_ADDRESS ? null : authority;
}