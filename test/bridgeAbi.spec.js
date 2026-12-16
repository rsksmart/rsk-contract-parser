import { expect } from 'chai'
import { Interface } from '@ethersproject/abi'
import { bridge as upstreamBridge } from '@rsksmart/rsk-precompiled-abis'
import orchid from '../src/lib/nativeContracts/bridge-orchid.json'
import wasabi from '../src/lib/nativeContracts/bridge-wasabi.json'
import iris from '../src/lib/nativeContracts/bridge-iris.json'
import fingerroot from '../src/lib/nativeContracts/bridge-fingerroot.json'
import hop from '../src/lib/nativeContracts/bridge-hop.json'
import lovell from '../src/lib/nativeContracts/bridge-lovell.json'
import reed from '../src/lib/nativeContracts/bridge-reed.json'
import vetiver from '../src/lib/nativeContracts/bridge-vetiver.json'
import cardamom from '../src/lib/nativeContracts/bridge-cardamom.json'
import { getRskReleaseByBlockNumber, RSK_RELEASES } from '../src/lib/nativeContracts/bridgeAbi'
import { getBridgeAddress, getRemascAddress, removeAbiSignatureData } from '../src/lib/utils'
import { ContractParser } from '../src/lib/ContractParser'

describe('All abis must be in ascendant order', () => {
  const mainnetAbis = RSK_RELEASES.mainnet
  const testnetAbis = RSK_RELEASES.testnet

  for (let i = 1; i < mainnetAbis.length; i++) {
    it('Should current height not be lower than the previous one', () => {
      expect(mainnetAbis[i].height).to.be.at.least(mainnetAbis[i - 1].height)
    })
  }

  for (let i = 1; i < testnetAbis.length; i++) {
    it('Should current height not be lower than the previous one', () => {
      expect(testnetAbis[i].height).to.be.at.least(testnetAbis[i - 1].height)
    })
  }
})

describe('getBridgeAbi(txBlockNumber, bitcoinNetwork) should return the correct ABI for the bridge', () => {
  const mainnetTestExpectations = [
    { height: 0, abi: orchid, name: 'orchid' },
    { height: 1, abi: orchid, name: 'orchid' },
    { height: 3614801, abi: iris, name: 'iris' },
    { height: 5468005, abi: fingerroot, name: 'fingerroot' },
    { height: 7338024, abi: lovell, name: 'lovell' },
    { height: 8052200, abi: reed, name: 'reed' },
    { height: 8804200, abi: vetiver, name: 'vetiver' },
    { height: 9583599, abi: vetiver, name: 'vetiver' },
    { height: 9583600, abi: cardamom, name: 'cardamom' }
  ]
  const testnetTestExpectations = [
    { height: 0, abi: wasabi, name: 'wasabi' },
    { height: 1, abi: wasabi, name: 'wasabi' },
    { height: 3103001, abi: hop, name: 'hop' },
    { height: 6110487, abi: lovell, name: 'lovell' },
    { height: 6835700, abi: reed, name: 'reed' },
    { height: 7604200, abi: vetiver, name: 'vetiver' },
    { height: 8479599, abi: vetiver, name: 'vetiver' },
    { height: 8479600, abi: cardamom, name: 'cardamom' }
  ]

  for (const { height, abi, name } of mainnetTestExpectations) {
    it(`Should return ${name} abi for height ${height} in mainnet`, () => {
      const release = getRskReleaseByBlockNumber(height, 'mainnet')
      expect(release.abi).to.be.deep.equal(abi)
    })
  }

  for (const { height, abi, name } of testnetTestExpectations) {
    it(`Should return ${name} abi for height ${height} in testnet`, () => {
      const release = getRskReleaseByBlockNumber(height, 'testnet')
      expect(release.abi).to.be.deep.equal(abi)
    })
  }

  it('Should throw for a network that is not a key of RSK_RELEASES', () => {
    expect(() => getRskReleaseByBlockNumber(3003, 'wondernet')).to.throw('network must be one of: mainnet, testnet, regtest')
    expect(() => getRskReleaseByBlockNumber(3003, 'toString')).to.throw('network must be one of')
  })

  it('Should return the latest bridge ABI for block tag "latest"', () => {
    const release1 = getRskReleaseByBlockNumber('latest', 'mainnet')
    const release2 = getRskReleaseByBlockNumber('latest', 'testnet')
    expect(release1.abi).to.be.deep.equal(mainnetTestExpectations[mainnetTestExpectations.length - 1].abi)
    expect(release2.abi).to.be.deep.equal(testnetTestExpectations[testnetTestExpectations.length - 1].abi)
  })

  it('Should throw an error when block number is not either a number or block tag "latest"', () => {
    expect(() => getRskReleaseByBlockNumber('not a number', 'mainnet')).to.throw()
    expect(() => getRskReleaseByBlockNumber([], 'mainnet')).to.throw()
    expect(() => getRskReleaseByBlockNumber({}, 'mainnet')).to.throw()
    expect(() => getRskReleaseByBlockNumber(true, 'mainnet')).to.throw()
  })
})

describe('A release that shares its height with the previous one', () => {
  for (const network of ['mainnet', 'testnet']) {
    const releases = RSK_RELEASES[network]
    releases.slice(1).forEach((release, i) => {
      const previous = releases[i]
      if (release.height !== previous.height) return
      it(`Should keep every ${previous.name} ABI entry in ${release.name} on ${network}`, () => {
        expect(release.abi.map(removeAbiSignatureData)).to.deep.include.members(previous.abi.map(removeAbiSignatureData))
      })
    })
  }
})

describe('Newest release', () => {
  it('Should hold the pinned package Bridge ABI', () => {
    for (const network of ['mainnet', 'testnet']) {
      expect(RSK_RELEASES[network].at(-1).abi.map(removeAbiSignatureData), network).to.deep.equal(upstreamBridge.abi.map(removeAbiSignatureData))
    }
  })
})

describe('regtest', () => {
  const namesOf = releases => releases.map(release => release.name)
  const mainnetNewest = RSK_RELEASES.mainnet.at(-1)
  const testnetNewest = RSK_RELEASES.testnet.at(-1)
  const mainnetHasTestnetNewest = namesOf(RSK_RELEASES.mainnet).includes(testnetNewest.name)
  const newest = mainnetHasTestnetNewest ? mainnetNewest : testnetNewest

  it('Should return the newest release of mainnet and testnet at every height', () => {
    for (const height of [0, 1000, 'latest']) {
      const release = getRskReleaseByBlockNumber(height, 'regtest')
      expect(release.name, height).to.equal(newest.name)
      expect(release.abi, height).to.equal(newest.abi)
    }
  })

  it('Should list every mainnet and testnet release once, active from height 0', () => {
    const regtest = RSK_RELEASES.regtest
    const bothNetworks = [...RSK_RELEASES.mainnet, ...RSK_RELEASES.testnet]
    expect(namesOf(regtest)).to.have.members([...new Set(namesOf(bothNetworks))])
    for (const { name, abi } of bothNetworks) {
      expect(regtest.find(release => release.name === name), name).to.include({ height: 0, abi })
    }
  })

  it('Should keep the activation order of each network', () => {
    for (const network of ['mainnet', 'testnet']) {
      const networkNames = namesOf(RSK_RELEASES[network])
      const regtestNames = namesOf(RSK_RELEASES.regtest).filter(name => networkNames.includes(name))
      expect(regtestNames, network).to.deep.equal(networkNames)
    }
  })

  it('Should decode Bridge events in a ContractParser for network id 33', () => {
    const requester = '0x1111111111111111111111111111111111111111'
    const iface = new Interface(vetiver.filter(i => i.type === 'event'))
    const { data, topics } = iface.encodeEventLog(iface.getEvent('union_rbtc_requested'), [requester, 1000])
    const log = { address: getBridgeAddress(), data, topics, blockNumber: '0x1', logIndex: '0x0' }
    // nod3.net.version() returns { id, name }, with id the node's net_version as a string
    const parser = new ContractParser({ nod3: {}, initConfig: { net: { id: '33' } }, txBlockNumber: 1 })

    const [event] = parser.parseTxLogs([log])
    expect(event.event).to.equal('union_rbtc_requested')
    expect(event.args).to.deep.equal([requester, '0x03e8'])
  })
})

describe('Bridge ABI peg-out fee methods', () => {
  const pegOutWeis = '1000000000000000000' // 1e18

  it('decodes getEstimatedFeesForPegOutAmount(uint256 pegOutAmountInWeis) from the Vetiver ABI', () => {
    const iface = new Interface(vetiver.filter(i => i.type === 'function'))
    const data = iface.encodeFunctionData('getEstimatedFeesForPegOutAmount', [pegOutWeis])
    const parsed = iface.parseTransaction({ data })
    expect(parsed.name).to.equal('getEstimatedFeesForPegOutAmount')
    expect(parsed.args.pegOutAmountInWeis.toString()).to.equal(pegOutWeis)
  })

  it('decodes getEstimatedFeesForNextPegOutEvent() from the Vetiver ABI', () => {
    const iface = new Interface(vetiver.filter(i => i.type === 'function'))
    const data = iface.encodeFunctionData('getEstimatedFeesForNextPegOutEvent', [])
    const parsed = iface.parseTransaction({ data })
    expect(parsed.name).to.equal('getEstimatedFeesForNextPegOutEvent')
  })

  it('upstream @rsksmart/rsk-precompiled-abis exposes the peg-out fee methods with the expected wire-format selectors', () => {
    const iface = new Interface(upstreamBridge.abi.filter(i => i.type === 'function'))
    expect(iface.getSighash('getEstimatedFeesForPegOutAmount(uint256)')).to.equal('0xd2b712f4')
    expect(iface.getSighash('getEstimatedFeesForNextPegOutEvent()')).to.equal('0x7817d854')
  })
})

describe('Native contract address helpers', () => {
  it('getBridgeAddress returns the RSK Bridge precompile address', () => {
    expect(getBridgeAddress()).to.equal('0x0000000000000000000000000000000001000006')
  })

  it('getRemascAddress returns the RSK REMASC precompile address', () => {
    expect(getRemascAddress()).to.equal('0x0000000000000000000000000000000001000008')
  })
})
