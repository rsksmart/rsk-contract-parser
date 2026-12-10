import { ContractParser } from './lib/ContractParser'
import { BcSearch } from './lib/BcSearch'
import { delegateOf } from './lib/delegation'
import Contract from './lib/Contract'
import { getRskReleaseByBlockNumber, RSK_RELEASES } from './lib/nativeContracts/bridgeAbi'
import { getLatestBridgeAbi, getLatestBridgeMethods, getBridgeAddress, getRemascAddress } from './lib/utils'
import { publicRskNodeUrls, createRskNodeProvider } from './lib/nod3Connect'
import {
  ERC721_TRANSFER_TOPIC0,
  ERC1155_TRANSFER_SINGLE_TOPIC0,
  ERC1155_TRANSFER_BATCH_TOPIC0,
  ERC721_AND_ERC1155_EVENT_TOPIC0S
} from './lib/nftEventTopics'
import { recoverAuthority } from './lib/authority'
export {
  ContractParser,
  Contract,
  BcSearch,
  delegateOf,
  getRskReleaseByBlockNumber,
  getLatestBridgeAbi,
  getLatestBridgeMethods,
  getBridgeAddress,
  getRemascAddress,
  RSK_RELEASES,
  publicRskNodeUrls,
  createRskNodeProvider,
  ERC721_TRANSFER_TOPIC0,
  ERC1155_TRANSFER_SINGLE_TOPIC0,
  ERC1155_TRANSFER_BATCH_TOPIC0,
  ERC721_AND_ERC1155_EVENT_TOPIC0S,
  recoverAuthority
}

export default ContractParser
