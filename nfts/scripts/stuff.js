require("dotenv").config()
// comments have been misplaced around the code
// get some important data
const {API_URL, PRIVATE_KEY, PUBLIC_KEY} = process.env
// packages
const { createAlchemyWeb3 } = require("@alch/alchemy-web3")
// configuration using the api
const web3 = createAlchemyWeb3(API_URL)
// the old contract
const contract = require("../artifacts/contracts/721+.sol/NFT.json")
// console.log(JSON.stringify(contract.abi))
// the old contract address
const contractAddress = "0x1A954B98CEeA3e8d7c746126a139538A8dd6aF67"
const NFT = new web3.eth.Contract(contract.abi, contractAddress)

const tokenId = 7;
const func = NFT.methods.setApprovalForAll('0x000000000000000000000000000000000000000', true).encodeABI();
const tx = {
    from: PUBLIC_KEY,
    to: contractAddress,
    gas: 500000,
    data: func
}
// trans data
async function executeContract(tx, PRIVATE_KEY){
    // get nonce
    const nonce = await web3.eth.getTransactionCount(PUBLIC_KEY, 'latest')
    tx.nonce = nonce;
    const signPromise = web3.eth.accounts.signTransaction(tx, PRIVATE_KEY)
    // a promise with a catch system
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
executeContract(tx, PRIVATE_KEY)


// import data:
/*
uses a alchemy web 3 api to execute data
*/