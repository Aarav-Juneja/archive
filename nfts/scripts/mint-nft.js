require("dotenv").config()
// get some important data
const {API_URL, PRIVATE_KEY, PUBLIC_KEY} = process.env
// packages
const { createAlchemyWeb3 } = require("@alch/alchemy-web3")
// configuration using the api
const web3 = createAlchemyWeb3(API_URL)
// the old contract
const contract = require("../artifacts/contracts/NFT.sol/Nfts.json")
// console.log(JSON.stringify(contract.abi))
// the old contract address
const contractAddress = "0x1e177AA0708b6D37298bf1f25C2C3E00f54491D2"
// a new nft contract
const NFT = new web3.eth.Contract(contract.abi, contractAddress)
async function mintNFT(tokenURI, name){
    const nonce = await web3.eth.getTransactionCount(PUBLIC_KEY, 'latest')
    const tx = {
        from: PUBLIC_KEY,
        to: contractAddress,
        nonce,
        gas: 500000,
        data: NFT.methods.mintNFT(PUBLIC_KEY, tokenURI, name).encodeABI()
    }
    const signPromise = web3.eth.accounts.signTransaction(tx, PRIVATE_KEY)
    signPromise
        .then((signedTx) => {
        web3.eth.sendSignedTransaction(
            signedTx.rawTransaction,
            function (err, hash) {
            if (!err) {
                console.log(
                "The hash of your transaction is: ",
                hash,
                "\nCheck Alchemy's Mempool to view the status of your transaction!"
                )
            } else {
                console.log(
                "Something went wrong when submitting your transaction:",
                err
                )
            }
            }
        )
        })
        .catch((err) => {
            console.log("Couldn't sign transaction: ", err)
        })
}
mintNFT("https://gateway.pinata.cloud/ipfs/QmNV9wgQYe1C1ZssAYhz1VYUQfJtXkVzBeEVDqzih4NeRR")