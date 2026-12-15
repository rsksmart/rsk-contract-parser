# RSK-contract-parser

> NodeJS module to interact with smart contracts and native RSK contracts.

## Overview

`rsk-contract-parser` is a comprehensive tool for parsing, analyzing, and interacting with smart contracts on the Rootstock (RSK) blockchain. It provides functionalities for decoding contract methods, events, and identifying contract interfaces (such as ERC standards), with special support for RSK native contracts.

## Features

- **Contract Analysis**: Identify implemented ERC standards and interface support
- **Event Decoding**: Parse and decode event logs from transactions
- **Proxy Detection**: Identify and analyze proxy patterns
- **Method Decoding**: Decode contract method calls from transaction data
- **RSK Native Contracts**: Special handling for RSK-specific contracts and event formats
- **Blockchain Interaction**: Easy contract interaction through the included Contract class

## Requirements

- Node.js >= 20

## Installation

```bash
npm install @rsksmart/rsk-contract-parser
```

## Usage

### Creating a `ContractParser` instance

The `ContractParser` class is the main class. It can be used to parse contracts, decode events, and interact with contracts on the blockchain by instantiating `Contract` instances.

```javascript
import { ContractParser, createRskNodeProvider } from '@rsksmart/rsk-contract-parser';

// You can use the default provider (public rsk nodes)
const nod3 = createRskNodeProvider('testnet');
const parser = new ContractParser({ nod3 });
```

**Note:** If an abi is not provided, ContractParser will use a default one that covers most standards. However, it's strongly recommended to provide the contract's ABI to fully allow contract interactions and events decoding.


### Working with Token Contracts

You can use the `ContractParser` class to retrieve default token data from a contract:

```javascript
import { ContractParser, createRskNodeProvider } from '@rsksmart/rsk-contract-parser';

const nod3 = createRskNodeProvider('mainnet');
const parser = new ContractParser({ nod3 });

const tokenAddress = '0x3A15461d8aE0F0Fb5Fa2629e9DA7D66A794a6e37'; // USDRIF on Mainnet
const blockNumber = 7376491;

// Set the contract instance for the parser using the current set ABI
const contract = parser.makeContract(tokenAddress);

// Call contract methods
const name = await contract.call('name', [], { blockNumber }); // 'RIF US Dollar'
const symbol = await contract.call('symbol', [], { blockNumber }); // 'USDRIF'
const decimals = await contract.call('decimals', [], { blockNumber }); // 18
const totalSupply = await contract.call('totalSupply', [], { blockNumber }); // BigInt('0xhexValue')

// parser.getDefaultTokenData() can also be used to retrieve the default token data at a specific block
const tokenData = await parser.getDefaultTokenData(contract, blockNumber);
console.log(tokenData);
```

Result: 

```javascript
{
  name: 'RIF US Dollar',
  symbol: 'USDRIF',
  decimals: 18,
  totalSupply: BigInt('0xhexValue')
}
```

`parser.makeContract()` method returns a `Contract` instance. You can use it directly like in the following example:

```javascript
import { Contract, createRskNodeProvider } from '@rsksmart/rsk-contract-parser';

const nod3 = createRskNodeProvider('mainnet');

const abi = undefined; // Not required. Default parser ABI already supports ERC20 interface.
const address = '0x3A15461d8aE0F0Fb5Fa2629e9DA7D66A794a6e37'; // USDRIF on Mainnet

const contract = new Contract(abi, { address, nod3 });

// Call contract methods. Methods without params can skip the params argument
const name = await contract.call('name'); // 'RIF US Dollar'
const symbol = await contract.call('symbol'); // 'USDRIF'
const decimals = await contract.call('decimals'); // 18
const totalSupply = await contract.call('totalSupply'); // BigInt('0xhexValue')

// with params...
const params = ['0xaddress'];
const balance = await contract.call('balanceOf', params); // BigInt('0xhexValue')

// with specific call options...
const options = {
  txData: {},
  blockNumber: 'latest'
}

const balance = await contract.call('balanceOf', params, options); // BigInt('0xhexValue')
```

#### Overloaded methods

The default ABI carries overloaded names (for example `balanceOf(address)` from ERC-20/721 alongside `balanceOf(address,uint256)` from ERC-1155). Pass the full Solidity signature to pick a specific overload: `contract.call('balanceOf(address,uint256)', [address, id])`. A bare name resolves by argument count — `encodeCall`/`call` select the single overload whose input count matches the params — and when the count still leaves more than one match, or when decoding a result where no count is available, the call throws `Ambiguous method "<name>" — pass the signature: <sig1> | <sig2>` naming the choices.

### Analyzing Contract Details

The `ContractParser` class also allows to get detailed information about a contract:

```javascript
import { ContractParser, createRskNodeProvider } from '@rsksmart/rsk-contract-parser';

const nod3 = createRskNodeProvider('mainnet');
const parser = new ContractParser({ nod3 });

const contractAddress = '0x3A15461d8aE0F0Fb5Fa2629e9DA7D66A794a6e37'; // USDRIF on Mainnet

// Get contract details for latest block
const contractDetails = await parser.getContractDetails(contractAddress);
console.log(contractDetails);
```

Result:

```javascript
{
  address: '0x3A15461d8aE0F0Fb5Fa2629e9DA7D66A794a6e37',
  isProxy: true,
  implementationAddress: '0xabb96fc7d16bbbae444e913cc6729694a4a4d69f',
  beaconAddress: null,
  proxyType: 'ERC1967 Normal',
  methods: [
    'allowance(address,address)',
    'approve(address,uint256)',
    'balanceOf(address)',
    'decimals()',
    'decreaseAllowance(address,uint256)',
    'increaseAllowance(address,uint256)',
    'mint(address,uint256)',
    'name()',
    'symbol()',
    'totalSupply()',
    'transfer(address,uint256)',
    'transferFrom(address,address,uint256)',
    'supportsInterface(bytes4)',
    'burn(address,uint256)'
  ],
  interfaces: [ 'ERC20', 'ERC165', 'ERC1967' ]
}
```

**Note:** It is recommended to set the verified ABI to retrieve the full contract details (in case of proxies, the implementation contract ABI). Using USDRIF verified abi, the result will be something like this:

```javascript
{
  address: '0x3A15461d8aE0F0Fb5Fa2629e9DA7D66A794a6e37',
  isProxy: true,
  implementationAddress: '0xabb96fc7d16bbbae444e913cc6729694a4a4d69f',
  beaconAddress: null,
  proxyType: 'ERC1967 Normal',
  methods: [
      'DEFAULT_ADMIN_ROLE()',
      'allowance(address,address)',
      'approve(address,uint256)',
      'balanceOf(address)',
      'burn(address,uint256)',
      'changeGovernor(address)',
      'decimals()',
      'decreaseAllowance(address,uint256)',
      'getRoleAdmin(bytes32)',
      'getRoleMember(bytes32,uint256)',
      'getRoleMemberCount(bytes32)',
      'governor()',
      'grantRole(bytes32,address)',
      'hasRole(bytes32,address)',
      'increaseAllowance(address,uint256)',
      'initialize(string,string,address,address)',
      'mint(address,uint256)',
      'name()',
      'proxiableUUID()',
      'renounceRole(bytes32,address)',
      'revokeRole(bytes32,address)',
      'supportsInterface(bytes4)',
      'symbol()',
      'totalSupply()',
      'transfer(address,uint256)',
      'transferAllRoles(address)',
      'transferFrom(address,address,uint256)',
      'upgradeTo(address)',
      'upgradeToAndCall(address,bytes)'
    ],
  interfaces: [ 'ERC20', 'ERC165', 'ERC1967' ]
}
```

You can also retrieve the contract details at a specific block number:

```javascript
const contractDetails = await parser.getContractDetails(contractAddress, 100);
```

Result:

```javascript
{
  address: '0x3A15461d8aE0F0Fb5Fa2629e9DA7D66A794a6e37',
  isProxy: false,
  implementationAddress: null,
  beaconAddress: null,
  proxyType: null,
  methods: [],
  interfaces: []
}
```

### Working with Native Contracts

The `ContractParser` class allows interaction with Rootstock native contracts like the Bridge and Remasc.

```javascript
import {
  ContractParser,
  getRskReleaseByBlockNumber,
  RSK_RELEASES,
  createRskNodeProvider,
  publicRskNodeUrls
} from '@rsksmart/rsk-contract-parser';

const network = 'mainnet';
// For a regtest node: network = 'regtest', createRskNodeProvider(network, '<your node URL>') (regtest has no public node) and net.id '33'
const nod3 = createRskNodeProvider(network);
const initConfig = {
  net: {
    id: '30' // '30' for RSK Mainnet, '31' for RSK Testnet, '33' for regtest
  }
}

const parser = new ContractParser({ nod3, initConfig });

// Get RSK native contract addresses (both networks)
const bridgeAddress = parser.getNativeContractAddress('bridge'); // '0x0000000000000000000000000000000001000006'
const remascAddress = parser.getNativeContractAddress('remasc'); // '0x0000000000000000000000000000000001000008'

// To interact with the bridge and decode its events, we need to get the correct rsk release for the specified block and network, which contains the proper bridge ABI
const bridgeRelease = getRskReleaseByBlockNumber(7338024, network);

// Each network has its own RSK releases values. On 'regtest' every upgrade is active from genesis, so the newest release applies at every height.
console.log(RSK_RELEASES[network]);
```

### Bridge specific

You can retrieve the latest bridge ABI and methods supported by the parser like the following:

```javascript
import { getLatestBridgeMethods, getLatestBridgeAbi } from '@rsksmart/rsk-contract-parser';

const bridgeAbi = getLatestBridgeAbi();
const bridgeMethods = getLatestBridgeMethods();

```

Another way to do this is by retrieving the latest rsk release using the `getRskReleaseByBlockNumber` method:

```javascript
import { getRskReleaseByBlockNumber } from '@rsksmart/rsk-contract-parser';

const latestRskRelease = getRskReleaseByBlockNumber('latest', 'mainnet');
console.log(latestRskRelease);
```

Result:

```javascript
{
  name // <rsk-release-name>,
  height // <activation-block-number>,
  abi // <bridge-abi>
}
```

### NFT event topics

The parser exports the topic0 of the NFT events in its own ERC-721 and ERC-1155 ABIs. Each value is a lowercase `0x`-prefixed hex string, the form a node returns in `log.topics[0]`, so it can be compared with `===`. `ERC721_AND_ERC1155_EVENT_TOPIC0S` is a frozen array with the topic0 of every event in both ABIs, once each. ERC-20 and ERC-721 share the `Transfer` topic0; ERC-721 indexes the tokenId, so its log has 4 topics and an ERC-20 log has 3, which is what tells them apart.

```javascript
import {
  ERC721_TRANSFER_TOPIC0,
  ERC1155_TRANSFER_SINGLE_TOPIC0,
  ERC1155_TRANSFER_BATCH_TOPIC0,
  ERC721_AND_ERC1155_EVENT_TOPIC0S
} from '@rsksmart/rsk-contract-parser';

const isNftTransfer = log => log.topics.length === 4 && [ERC721_TRANSFER_TOPIC0, ERC1155_TRANSFER_SINGLE_TOPIC0, ERC1155_TRANSFER_BATCH_TOPIC0].includes(log.topics[0]);

const nftEventTopic0s = new Set(ERC721_AND_ERC1155_EVENT_TOPIC0S);
```

### Delegated accounts (RSKIP-545)

`delegateOf(code)` tells an account's delegation indicator from contract code. It returns the delegate as a lowercase `0x`-prefixed address when the code is exactly the 23 bytes `0xef0100 || address`, and `null` otherwise. It reads the code only: a contract deployed before Vetiver whose code has the same 23 bytes reads as a delegation too.

```javascript
import { delegateOf } from '@rsksmart/rsk-contract-parser';

const code = await nod3.eth.getCode(address, blockNumber);
const delegate = delegateOf(code); // '0x1234…7890' or null
```

### Authorization authorities (RSKIP-545)

A set-code transaction (type `0x4`) carries an `authorizationList`, and the node returns no signer for its tuples. `recoverAuthority(tuple)` recovers it from the tuple's `yParity`, `r` and `s` over `keccak256(0x05 || rlp([chainId, address, nonce]))`. It returns the authority as a lowercase `0x`-prefixed address, or `null` where the node refuses the signature: a `yParity` other than 0 or 1, an `r` or `s` of 0, an `r` not below the curve order, an `s` above half the curve order, a signature that recovers no key, or a zero-address result. It does not check the chain id or the nonce: a tuple the node skips for those still has a signer.

```javascript
import { recoverAuthority } from '@rsksmart/rsk-contract-parser';

// tx: a type-4 transaction as the node's eth_getTransactionByHash returns it
const authorities = tx.authorizationList.map(recoverAuthority); // ['0xcf7c…6036', null, …]
```

### Parsing Transaction Logs

The `ContractParser` class allows to parse transaction logs.

```javascript
import { ContractParser, createRskNodeProvider } from '@rsksmart/rsk-contract-parser';

const nod3 = createRskNodeProvider('mainnet');
const parser = new ContractParser({ nod3 });

// Transaction receipt
const txReceipt = await nod3.eth.getTransactionReceipt('0xTransactionHash');

// Parse transaction logs from a transaction using the current set ABI
const events = parser.parseTxLogs(txReceipt.logs);
```

### Example

For mainnet tx **0x833ff7250b7b6f0d1e0e048bdf0417af16ea6e0dd5e22929da12d9ea9a68cbff**, we have the following log:

```javascript
{
  logIndex: 0,
  blockNumber: 7389136,
  blockHash: '0x304f91fe91075cf228bf6365cd54e147836b5b1cd56e253d7d928a36b3edb851',
  transactionHash: '0x833ff7250b7b6f0d1e0e048bdf0417af16ea6e0dd5e22929da12d9ea9a68cbff',
  transactionIndex: 3,
  address: '0x2acc95758f8b5f583470ba265eb685a8f45fc9d5',
  data: '0x000000000000000000000000000000000000000000000659a719ccc43e100000',
  topics: [
    '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
    '0x0000000000000000000000007ef673bedb238526168c44885797d117921c66cc',
    '0x000000000000000000000000804c44cec51b24e9f20447f8d21ba153403280d1'
  ]
}
```

After parsing the log, the result would be:

```javascript
{
  logIndex: 0,
  blockNumber: 7389136,
  blockHash: '0x304f91fe91075cf228bf6365cd54e147836b5b1cd56e253d7d928a36b3edb851',
  transactionHash: '0x833ff7250b7b6f0d1e0e048bdf0417af16ea6e0dd5e22929da12d9ea9a68cbff',
  transactionIndex: 3,
  address: '0x2acc95758f8b5f583470ba265eb685a8f45fc9d5',
  data: '0x000000000000000000000000000000000000000000000659a719ccc43e100000',
  topics: [
    '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
    '0x0000000000000000000000007ef673bedb238526168c44885797d117921c66cc',
    '0x000000000000000000000000804c44cec51b24e9f20447f8d21ba153403280d1'
  ],
  // Event signature. It's always the first log topic.
  // This value can also be used to construct the method selector, in this case: `0xddf252ad`
  signature: 'ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
  // Event name
  event: 'Transfer',
  // Event arguments
  args: [
    '0x7ef673bedb238526168c44885797d117921c66cc',
    '0x804c44cec51b24e9f20447f8d21ba153403280d1',
    '0x0659a719ccc43e100000'
  ],
  // abi fragment that decodes this event
  abi: {
    type: 'event',
    anonymous: false,
    name: 'Transfer',
    inputs: [
      { type: 'address', name: 'from', indexed: true },
      { type: 'address', name: 'to', indexed: true },
      { type: 'uint256', name: 'value', indexed: false }
    ]
  },
  // involved addresses in the event
  _addresses: [
    '0x7ef673bedb238526168c44885797d117921c66cc',
    '0x804c44cec51b24e9f20447f8d21ba153403280d1'
  ]
}
```

### Blockchain searches

The `BcSearch` class allows to search specific data on the blockchain.

Deployments:
```javascript
import { BcSearch, createRskNodeProvider } from '@rsksmart/rsk-contract-parser';

const nod3 = createRskNodeProvider('mainnet');

// Initialize blockchain search helper
const bcSearch = BcSearch(nod3);

// Get deployment tx for a contract
const contractAddress = '0x3A15461d8aE0F0Fb5Fa2629e9DA7D66A794a6e37'; // USDRIF
const deployment = await bcSearch.deploymentTx(contractAddress);
```

The deployment search skips delegation code (see [Delegated accounts](#delegated-accounts-rskip-545)): an account that holds it has no deployment block.
