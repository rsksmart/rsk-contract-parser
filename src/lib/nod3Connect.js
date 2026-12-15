import Nod3 from '@rsksmart/nod3'
import { RSK_RELEASES } from './nativeContracts/bridgeAbi'

export const nod3Connect = (url) => {
  url = url || process.env.RSK_NODE_URL || 'http://localhost:4444'
  return new Nod3(
    new Nod3.providers.HttpProvider(url)
  )
}

// Default network URLs
export const publicRskNodeUrls = {
  mainnet: {
    url: 'https://public-node.rsk.co',
    id: '30'
  },
  testnet: {
    url: 'https://public-node.testnet.rsk.co',
    id: '31'
  }
}

export const createRskNodeProvider = (network, customUrl) => {
  if (!Object.hasOwn(RSK_RELEASES, network)) {
    throw new Error(`network must be one of: ${Object.keys(RSK_RELEASES).join(', ')}`)
  }

  const url = customUrl || publicRskNodeUrls[network]?.url
  if (!url) {
    throw new Error(`${network} has no public node: pass the node URL as customUrl`)
  }
  const provider = new Nod3.providers.HttpProvider(url)
  return new Nod3(provider)
}

export default nod3Connect()
