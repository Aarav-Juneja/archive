require("dotenv").config()
const {API_URL, PRIVATE_KEY, PUBLIC_KEY} = process.env
const web3 = require("@alch/alchemy-web3").createAlchemyWeb3(API_URL)
const NFT = require("./contracts/NFT.json")
const mongoose = require("mongoose")

mongoose.connect('mongodb://localhost:27017')
const NFTSchema = new mongoose.Schema({
    _id: Number,
    owner: String,
    tokenURI: String,
    authAddress: String
})
const saleSchema = new mongoose.Schema({
    from: String,
    to: String,
    price: Number
})
const NFT = mongoose.model('NFT', NFTSchema);
const Sale = mongoose.model('Sale', saleSchema)
function updateEvents(events) {
    const res = events.returnValues;
    if (events.event == "Transfer") {
        zero = x => web3.toBigNumber(x).isZero()
        if (zero(x)) {
            const newData = new NFT({
                _id: res[_tokenId],
                owner: res[_to],
                tokenURI: '',
                authAddress: ''
            });
            newData.save()
        } else if (zero(x)) {
            NFT.deleteOne({_id: res[_tokenId]})
        } else {
            NFT.updateOne({owner: _to})
        }
    } else if (events.type == 'Approval') {
        NFT.updateOne({authAddress: res[_approved]})
    }
}

// Setup
myContract.getPastEvents('allEvents', {
    fromBlock: 0
}, function(error, events){console.log(events);})
.then(function(events){
    updateEvents(events)
});

myContract.events.allEvents({
    fromBlock: 0
})
.on("connected", function(subscriptionId){
    console.log(subscriptionId);
})
.on('data', function(event){
    updateEvents(event)
})
.on('changed', function(event){
    updateEvents(event)
})
.on('error', function(error, receipt) { // If the transaction was rejected by the network with a receipt, the second parameter will be the receipt.
    console.error(error)
    console.log(receipt)
});
