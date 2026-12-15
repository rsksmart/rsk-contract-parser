"use strict";Object.defineProperty(exports, "__esModule", { value: true });exports.RSK_RELEASES = void 0;exports.getRskReleaseByBlockNumber = getRskReleaseByBlockNumber;var _bridgeOrchid = _interopRequireDefault(require("./bridge-orchid.json"));
var _bridgeWasabi = _interopRequireDefault(require("./bridge-wasabi.json"));
var _bridgePapyrus = _interopRequireDefault(require("./bridge-papyrus.json"));
var _bridgeIris = _interopRequireDefault(require("./bridge-iris.json"));
var _bridgeFingerroot = _interopRequireDefault(require("./bridge-fingerroot.json"));
var _bridgeHop = _interopRequireDefault(require("./bridge-hop.json"));
var _bridgeLovell = _interopRequireDefault(require("./bridge-lovell.json"));
var _bridgeReed = _interopRequireDefault(require("./bridge-reed.json"));
var _bridgeVetiver = _interopRequireDefault(require("./bridge-vetiver.json"));
var _bridgeCardamom = _interopRequireDefault(require("./bridge-cardamom.json"));function _interopRequireDefault(e) {return e && e.__esModule ? e : { default: e };}

const RSK_RELEASES = exports.RSK_RELEASES = {
  mainnet: [
  {
    name: 'orchid',
    height: 0,
    abi: _bridgeOrchid.default
  },
  {
    name: 'wasabi',
    height: 1591000,
    abi: _bridgeWasabi.default
  },
  {
    name: 'papyrus',
    height: 2392700,
    abi: _bridgePapyrus.default
  },
  {
    name: 'iris',
    height: 3614800,
    abi: _bridgeIris.default
  },
  {
    name: 'hop',
    height: 4598500,
    abi: _bridgeHop.default
  },
  {
    name: 'fingerroot',
    height: 5468000,
    abi: _bridgeFingerroot.default
  },
  {
    name: 'lovell',
    height: 7338024,
    abi: _bridgeLovell.default
  },
  {
    name: 'reed',
    height: 8052200,
    abi: _bridgeReed.default
  },
  {
    name: 'vetiver',
    height: 8804200,
    abi: _bridgeVetiver.default
  },
  // Vetiver's height until Core sets Cardamom's: its ABI only adds to Vetiver's.
  {
    name: 'cardamom',
    height: 8804200,
    abi: _bridgeCardamom.default
  }],

  testnet: [
  {
    name: 'wasabi',
    height: 0,
    abi: _bridgeWasabi.default
  },
  {
    name: 'papyrus',
    height: 863000,
    abi: _bridgePapyrus.default
  },
  {
    name: 'iris',
    height: 2060500,
    abi: _bridgeIris.default
  },
  {
    name: 'hop',
    height: 3103000,
    abi: _bridgeHop.default
  },
  {
    name: 'fingerroot',
    height: 4015800,
    abi: _bridgeFingerroot.default
  },
  {
    name: 'lovell',
    height: 6110487,
    abi: _bridgeLovell.default
  },
  {
    name: 'reed',
    height: 6835700,
    abi: _bridgeReed.default
  },
  {
    name: 'vetiver',
    height: 7604200,
    abi: _bridgeVetiver.default
  },
  // Vetiver's height until Core sets Cardamom's: its ABI only adds to Vetiver's.
  {
    name: 'cardamom',
    height: 7604200,
    abi: _bridgeCardamom.default
  }]

};

// regtest activates every upgrade at genesis. Mainnet lists every release from orchid on, and a
// release reaches testnet first, so a name only testnet has is the newest and goes last.
const releasesByName = new Map(
  [...RSK_RELEASES.mainnet, ...RSK_RELEASES.testnet].map((release) => [release.name, { ...release, height: 0 }])
);
RSK_RELEASES.regtest = [...releasesByName.values()];

/**
 * Get the RSK release for a given block number and network.
 * @param {number | string} blockNumber - The block number to get the release for. Default is 'latest'.
 * @param {string} network - The network to get the release for. Can be "mainnet", "testnet" or "regtest".
 * @returns {Object} The release for the given block number and network.
 * @example
 * const mainnetRelease = getRskReleaseByBlockNumber(6200000, 'mainnet')
 * console.log(mainnetRelease)
 *
 * // result
 * {
 *   name: 'fingerroot',
 *   height: 5468000,
 *   abi
 * }
 *
 *  const testnetRelease = getRskReleaseByBlockNumber(6200000, 'testnet')
 *  console.log(testnetRelease)
 *
 *  // result
 *  {
 *    name: 'lovell',
 *    height: 6110487,
 *    abi
 *  }
 */
function getRskReleaseByBlockNumber(blockNumber = 'latest', network) {
  if (typeof blockNumber !== 'number' && blockNumber !== 'latest') {
    throw new Error('blockNumber must be a number or "latest"');
  }

  if (!Object.hasOwn(RSK_RELEASES, network)) {
    throw new Error(`network must be one of: ${Object.keys(RSK_RELEASES).join(', ')}`);
  }

  const releases = RSK_RELEASES[network];
  const lastIndex = releases.length - 1;

  if (blockNumber === 'latest' || blockNumber >= releases[lastIndex].height) {
    return releases[lastIndex];
  }

  for (let i = 1; i <= lastIndex; i++) {
    const previousRelease = releases[i - 1];
    if (blockNumber >= previousRelease.height && blockNumber < releases[i].height) {
      return previousRelease;
    }
  }
}