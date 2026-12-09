import { expect } from 'chai'
import { createRskNodeProvider, publicRskNodeUrls } from '../src/lib/nod3Connect'

describe('createRskNodeProvider', () => {
  const customUrl = 'http://127.0.0.1:8545'

  it('uses the given URL on every network', () => {
    for (const network of ['mainnet', 'testnet', 'regtest']) {
      expect(createRskNodeProvider(network, customUrl).provider.url, network).to.equal(customUrl)
    }
  })

  it('uses the public node when no URL is given', () => {
    for (const network of ['mainnet', 'testnet']) {
      expect(createRskNodeProvider(network).provider.url, network).to.equal(publicRskNodeUrls[network].url)
    }
  })

  it('throws for a network with no public node when no URL is given', () => {
    expect(() => createRskNodeProvider('regtest')).to.throw('regtest has no public node: pass the node URL as customUrl')
  })

  it('throws for a network that is not a key of RSK_RELEASES', () => {
    expect(() => createRskNodeProvider('wondernet', customUrl)).to.throw('network must be one of: mainnet, testnet, regtest')
    expect(() => createRskNodeProvider('toString', customUrl)).to.throw('network must be one of')
  })
})
