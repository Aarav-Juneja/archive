const hre = require("hardhat");
const ethers = hre.ethers;
require("dotenv").config()

// get some important data
const {API_KEY, PRIVATE_KEY, PUBLIC_KEY} = process.env
const contract = require("../artifacts/contracts/721+.sol/NFT.json")
const contractAddress = "0x1A954B98CEeA3e8d7c746126a139538A8dd6aF67"

// Provider
const alchemyProvider = new ethers.providers.AlchemyProvider(network="ropsten", API_KEY);

// Signer
const signer = new ethers.Wallet(PRIVATE_KEY, alchemyProvider);

// Contract
const NFT = new ethers.Contract(contractAddress, contract.abi, signer);

async function executeContract() {
    await NFT.mintNFT(PUBLIC_KEY, 32)
    // await NFT.setName("Happy Birthday");
    // NFT.setSymbol("AJ");
    // NFT.setTokenURI("https://gateway.pinata.cloud/ipfs/QmZoW7zWdtDkqNK2wgwnVDsmA1Bpb5c9KVtAxgbrJuLEjh", 7)
    // NFT.setTokenURI("https://gateway.pinata.cloud/ipfs/QmZoW7zWdtDkqNK2wgwnVDsmA1Bpb5c9KVtAxgbrJuLEjh", 49)
}
executeContract()

/* 
uses hardhat along with, alchemy to get it quickly wiht fewer amount of lines
technical functionallity isn't supported
*/