import { expect } from 'chai'
import secp256k1 from 'secp256k1'
import { recoverAuthority } from '../src'
import delegateAToD from './authorizations/t4-delegate-A-to-D.tx.json'
import clearA from './authorizations/t4-clear-A.tx.json'
import redelegateAToD2 from './authorizations/t4-redelegate-A-to-D2.tx.json'
import invalidAndValid from './authorizations/t4-invalid-and-valid.tx.json'

const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n
const HALF_N = N / 2n
const hex = n => `0x${n.toString(16)}`

const SPEC_AUTHORITY = '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266'
const DELEGATE = '0x1234567890123456789012345678901234567890'
// RSKIP-545 "Authorization signing" test vector
const specTuple = {
  chainId: '0x21',
  address: DELEGATE,
  nonce: '0x0',
  yParity: '0x1',
  r: '0x1ee45ad498fc0c39f6abb56072a4a6fd35a21053ed245b4bafee8f67b2d3dab1',
  s: '0x0c4caf636ce61912cb585918862a7d449fbb4c9daebb3c37c57021656f5a491b'
}

// Lab regtest accounts, chain 33
const A = '0xcf7cdbbb5f7ba79d3ffe74a0bba13fc0295f6036'
const B = '0x39b12c05e8503356e3a7df0b7b33efa4c054c409'

// Signed offline by `cast wallet sign-auth` with the RSKIP-545 test key, delegate DELEGATE
const castTuples = [
  ['chain id 0, valid on every chain', { chainId: '0x0', nonce: '0x0', r: '0xc242bf2c74bf6bcd9928b20ab22950fb09ee9a45c2a4a758a9045362a84b58b1', s: '0x3a913b64bf740f98285ce229c6b8dcf638e81f3858f7728ca9acfd66980ba23c' }],
  ['nonce 127, the last one-byte RLP integer', { chainId: '0x1f', nonce: '0x7f', r: '0x5c8a0e9c008e93f64827879415f111e83a4025d376893996f5e4047a298a5fe6', s: '0x7a55fa1d8d9f8a62189b1a61c50fc26101c127727c25698d65528c2b5eb48b41' }],
  ['nonce 128, the first prefixed RLP integer', { chainId: '0x1f', nonce: '0x80', r: '0x5420e06eb2f6dac9e0d1c49373d2390b3eebaf20e346b3fd41940a3667f94ca8', s: '0x12ea179b996997d232947ca7c4096596bec1ac72f0114ee6b34acc924a15f535' }],
  ['nonce 2^64 - 2, the highest nonce the node applies', { chainId: '0x1e', nonce: '0xfffffffffffffffe', r: '0x22b9588670a06b35676f1784db73c796773d10d532ab774876149a1d30194939', s: '0x5c9f2b27cee9d0bebcb636a8f1a3021c20595cee0c34eb129d327b97375c1a4e' }],
  ['nonce 2^64 - 1, which the node skips at step 2 before it recovers', { chainId: '0x1e', nonce: '0xffffffffffffffff', r: '0xeef0618928f631614321ba4f6fe0a93f263ef54d4f3f685a5e8870c228fccc31', s: '0x4d42468ceb001174693c069a153078c530e1f187a6cca5e8a453ad0097746923' }]
]

const authorizationsOf = tx => tx.result.authorizationList

describe('recoverAuthority()', function () {
  describe('recovers the signer', function () {
    it('of the RSKIP-545 test vector', () => {
      expect(recoverAuthority(specTuple)).to.equal(SPEC_AUTHORITY)
    })

    it('of regtest block 6, A delegates to D (yParity 0)', () => {
      expect(authorizationsOf(delegateAToD).map(recoverAuthority)).to.deep.equal([A])
    })

    it('of regtest block 10, A clears its delegation (address 0x0, r with 63 hex digits)', () => {
      expect(authorizationsOf(clearA).map(recoverAuthority)).to.deep.equal([A])
    })

    it('of regtest block 11, A re-delegates to D2', () => {
      expect(authorizationsOf(redelegateAToD2).map(recoverAuthority)).to.deep.equal([A])
    })

    it('of each tuple of regtest block 13, a stale-nonce tuple from A then a valid one from B', () => {
      expect(authorizationsOf(invalidAndValid).map(recoverAuthority)).to.deep.equal([A, B])
    })

    for (const [name, fields] of castTuples) {
      it(`with ${name}`, () => {
        expect(recoverAuthority({ ...fields, address: DELEGATE, yParity: '0x1' })).to.equal(SPEC_AUTHORITY)
      })
    }
  })

  describe('yParity', function () {
    it('recovers a different key with the other parity, 0', () => {
      const authority = recoverAuthority({ ...specTuple, yParity: '0x0' })
      expect(authority).to.match(/^0x[0-9a-f]{40}$/)
      expect(authority).to.not.equal(SPEC_AUTHORITY)
    })

    it('returns null for 2', () => {
      expect(recoverAuthority({ ...specTuple, yParity: '0x2' })).to.equal(null)
    })

    // With r = 2, r + secp256k1n is still below the field prime, so ecrecover alone recovers a key for ids 2 and 3.
    it('recovers a key for 0 and 1 with r equal to 2', () => {
      for (const yParity of ['0x0', '0x1']) {
        expect(recoverAuthority({ ...specTuple, r: '0x2', yParity })).to.match(/^0x[0-9a-f]{40}$/)
      }
    })

    it('returns null for 2 and 3 with r equal to 2', () => {
      for (const yParity of ['0x2', '0x3']) {
        expect(recoverAuthority({ ...specTuple, r: '0x2', yParity })).to.equal(null)
      }
    })

    it('returns null for 27, a legacy v', () => {
      expect(recoverAuthority({ ...specTuple, yParity: '0x1b' })).to.equal(null)
    })
  })

  describe('s', function () {
    it('accepts s equal to secp256k1n/2', () => {
      expect(recoverAuthority({ ...specTuple, s: hex(HALF_N) })).to.match(/^0x[0-9a-f]{40}$/)
    })

    it('returns null for s equal to secp256k1n/2 + 1', () => {
      expect(recoverAuthority({ ...specTuple, s: hex(HALF_N + 1n) })).to.equal(null)
    })

    it('returns null for the high-s twin of the test vector, which ecrecover alone maps to the same signer', () => {
      expect(recoverAuthority({ ...specTuple, s: hex(N - BigInt(specTuple.s)), yParity: '0x0' })).to.equal(null)
    })

    it('returns null for s equal to 0', () => {
      expect(recoverAuthority({ ...specTuple, s: '0x0' })).to.equal(null)
    })
  })

  describe('r', function () {
    it('returns null for r equal to 0', () => {
      expect(recoverAuthority({ ...specTuple, r: '0x0' })).to.equal(null)
    })

    it('returns null for r equal to secp256k1n', () => {
      expect(recoverAuthority({ ...specTuple, r: hex(N) })).to.equal(null)
    })

    it('recovers a key for r equal to 1, a valid x coordinate below secp256k1n', () => {
      expect(recoverAuthority({ ...specTuple, r: '0x1' })).to.match(/^0x[0-9a-f]{40}$/)
    })

    it('returns null for r equal to 5, which is the x coordinate of no curve point', () => {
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
