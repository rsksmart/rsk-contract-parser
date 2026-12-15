import { expect } from 'chai'
import secp256k1 from 'secp256k1'
import { recoverAuthority } from '../src'

const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n
const HALF_N = N / 2n
const hex = n => `0x${n.toString(16)}`
const ADDRESS = /^0x[0-9a-f]{40}$/

const SPEC_AUTHORITY = '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266'
const DELEGATE = '0x1234567890123456789012345678901234567890'
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'
// RSKIP-545 "Authorization signing" test vector
const specTuple = {
  chainId: '0x21',
  address: DELEGATE,
  nonce: '0x0',
  yParity: '0x1',
  r: '0x1ee45ad498fc0c39f6abb56072a4a6fd35a21053ed245b4bafee8f67b2d3dab1',
  s: '0x0c4caf636ce61912cb585918862a7d449fbb4c9daebb3c37c57021656f5a491b'
}

// Signed offline by `cast wallet sign-auth` with the RSKIP-545 test key
const castTuples = [
  ['yParity 0', { chainId: '0x21', address: DELEGATE, nonce: '0x2', yParity: '0x0', r: '0xc70a27948dccf0d22d785c768e376516990c41c345748f29699f7cf9ea4ebbab', s: '0x49c6ec6b32562feef9b0128c18b63e02213242577ab3fde45dfbabefda100175' }],
  ['a nonce with an odd number of hex digits', { chainId: '0x21', address: DELEGATE, nonce: '0x1', yParity: '0x1', r: '0xc57d1021795ee783d9995fab53e24cfca76b597ea9fc878eb3a75224d7e583ab', s: '0x4591807dcea505ed871b4d7d6eb7f4ef8a1af1b8afa9ae8afaea5baf281d77b9' }],
  ['an r shorter than 32 bytes', { chainId: '0x21', address: DELEGATE, nonce: '0xf', yParity: '0x0', r: '0xcbbfea9add66f822a330fc4050bef7702bb1265c24c0ccf05778e09041ee06', s: '0x675c1610ddb36200389d031526fdfba2956a1f4694ec61872215ddfdcb891852' }],
  ['the zero address, which clears a delegation', { chainId: '0x21', address: ZERO_ADDRESS, nonce: '0x0', yParity: '0x0', r: '0xb613980e9cfd76ca214c6526cb91e6782e76eabac2bff62ab049d684ed9d47db', s: '0x58e70612f8fc43b76e067a20714beef95ba6430d37b273b2a3bc8965f133f4bc' }],
  ['chain id 0, encoded as the empty string', { chainId: '0x0', address: DELEGATE, nonce: '0x0', yParity: '0x1', r: '0xc242bf2c74bf6bcd9928b20ab22950fb09ee9a45c2a4a758a9045362a84b58b1', s: '0x3a913b64bf740f98285ce229c6b8dcf638e81f3858f7728ca9acfd66980ba23c' }],
  ['nonce 2^64 - 1, which the node skips but still has a signer', { chainId: '0x1e', address: DELEGATE, nonce: '0xffffffffffffffff', yParity: '0x1', r: '0xeef0618928f631614321ba4f6fe0a93f263ef54d4f3f685a5e8870c228fccc31', s: '0x4d42468ceb001174693c069a153078c530e1f187a6cca5e8a453ad0097746923' }]
]

describe('recoverAuthority()', function () {
  describe('recovers the signer', function () {
    it('of the RSKIP-545 test vector', () => {
      expect(recoverAuthority(specTuple)).to.equal(SPEC_AUTHORITY)
    })

    for (const [name, tuple] of castTuples) {
      it(`with ${name}`, () => {
        expect(recoverAuthority(tuple)).to.equal(SPEC_AUTHORITY)
      })
    }
  })

  describe('yParity', function () {
    // With r = 2, r + secp256k1n is still below the field prime, so ecrecover alone recovers a key for ids 2 and 3.
    it('returns null for a yParity other than 0 or 1', () => {
      for (const yParity of ['0x2', '0x3']) {
        expect(recoverAuthority({ ...specTuple, r: '0x2', yParity })).to.equal(null)
      }
    })
  })

  describe('s', function () {
    it('accepts s equal to secp256k1n/2', () => {
      expect(recoverAuthority({ ...specTuple, s: hex(HALF_N) })).to.match(ADDRESS)
    })

    it('returns null for s above secp256k1n/2', () => {
      expect(recoverAuthority({ ...specTuple, s: hex(HALF_N + 1n) })).to.equal(null)
    })

    it('returns null for s equal to 0', () => {
      expect(recoverAuthority({ ...specTuple, s: '0x0' })).to.equal(null)
    })
  })

  describe('r', function () {
    it('returns null for r equal to 0', () => {
      expect(recoverAuthority({ ...specTuple, r: '0x0' })).to.equal(null)
    })

    it('accepts r equal to 1', () => {
      expect(recoverAuthority({ ...specTuple, r: '0x1' })).to.match(ADDRESS)
    })

    it('returns null for r not below secp256k1n', () => {
      expect(recoverAuthority({ ...specTuple, r: hex(N) })).to.equal(null)
    })

    it('returns null for an r that is the x coordinate of no curve point', () => {
      expect(recoverAuthority({ ...specTuple, r: '0x5' })).to.equal(null)
    })
  })

  describe('input the node never returns', function () {
    it('throws on an address that is not 20 bytes', () => {
      expect(() => recoverAuthority({ ...specTuple, address: DELEGATE.slice(0, -2) })).to.throw(TypeError, /address/)
    })

    it('throws on a field that is not 0x-prefixed hex', () => {
      expect(() => recoverAuthority({ ...specTuple, nonce: '0' })).to.throw(TypeError, /nonce/)
    })
  })

  describe('secp256k1 errors', function () {
    const originalRecover = secp256k1.recover
    afterEach(() => { secp256k1.recover = originalRecover })

    it('rethrows an error other than a failed recovery', () => {
      secp256k1.recover = () => { throw new Error('library failure') }
      expect(() => recoverAuthority(specTuple)).to.throw('library failure')
    })
  })
})
