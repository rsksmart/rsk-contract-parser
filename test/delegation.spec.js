import { expect } from 'chai'
import { delegateOf, BcSearch } from '../src'

const delegate = '0x1234567890abcdef1234567890abcdef12345678'
const delegationCode = `0xef0100${delegate.slice(2)}`
const contractCode = '0x6080604052348015600f57600080fd5b50'

describe('delegateOf()', function () {
  it('returns the delegate of 23-byte delegation code', () => {
    expect(delegateOf(delegationCode)).to.equal(delegate)
  })

  it('returns the delegate in lowercase from uppercase hex', () => {
    expect(delegateOf(`0xEF0100${delegate.slice(2).toUpperCase()}`)).to.equal(delegate)
  })

  it('accepts code without the 0x prefix', () => {
    expect(delegateOf(delegationCode.slice(2))).to.equal(delegate)
  })

  const notDelegations = [
    ['24-byte code', `${delegationCode}00`],
    ['22-byte code', delegationCode.slice(0, -2)],
    ['contract code', contractCode],
    ['another 0xef version', `0xef0101${delegate.slice(2)}`],
    ['the prefix at another offset', `0x00ef0100${delegate.slice(4)}`],
    ['non-hex digits', `0xef0100${'z'.repeat(40)}`],
    ['empty code', '0x'],
    ['an empty string', ''],
    ['null', null],
    ['undefined', undefined],
    ['a number', 0xef0100]
  ]
  for (const [name, code] of notDelegations) {
    it(`returns null for ${name}`, () => {
      expect(delegateOf(code)).to.equal(null)
    })
  }
})

describe('BcSearch with delegation code', function () {
  const address = '0x00000000000000000000000000000000000000aa'
  const codeFromBlock50 = code => ({
    eth: {
      getBlock: async hashOrNumber => hashOrNumber === 'latest' ? { number: 100 } : null,
      getCode: async (_address, blockNumber) => blockNumber >= 50 ? code : '0x'
    }
  })

  it('finds the block where contract code appears', async () => {
    const search = BcSearch(codeFromBlock50(contractCode))
    expect(await search.deploymentBlock(address)).to.equal(50)
  })

  it('finds no deployment block for an account that holds delegation code', async () => {
    const search = BcSearch(codeFromBlock50(delegationCode))
    expect(await search.deploymentBlock(address)).to.equal(undefined)
  })

  it('finds no deployment tx for an account that holds delegation code', async () => {
    const search = BcSearch(codeFromBlock50(delegationCode))
    expect(await search.deploymentTx(address)).to.equal(undefined)
  })
})
