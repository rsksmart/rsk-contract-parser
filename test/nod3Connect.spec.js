import { expect } from 'chai'
import { createRskNodeProvider, publicRskNodeUrls } from '../src/lib/nod3Connect'

describe('createRskNodeProvider', () => {
  const customUrl = 'http://127.0.0.1:8545'

  for (const network of ['mainnet', 'testnet']) {
    it(`uses the public ${network} node unless given a URL`, () => {
      expect(createRskNodeProvider(network).provider.url).to.equal(publicRskNodeUrls[network].url)
      expect(createRskNodeProvider(network, customUrl).provider.url).to.equal(customUrl)
    })
  }

  it('uses the given URL for regtest', () => {
    expect(createRskNodeProvider('regtest', customUrl).provider.url).to.equal(customUrl)
  })

  it('throws for regtest without a URL, since regtest has no public node', () => {
    expect(() => createRskNodeProvider('regtest')).to.throw('regtest has no public node: pass the node URL as customUrl')
  })

  it('throws for a network that is not a key of RSK_RELEASES', () => {
    expect(() => createRskNodeProvider('wondernet', customUrl)).to.throw('network must be one of: mainnet, testnet, regtest')
    expect(() => createRskNodeProvider('toString', customUrl)).to.throw('network must be one of')
  })
})
