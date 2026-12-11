// SPDX-License-Identifier: MIT
pragma solidity ^0.8.1;

import './721.sol';
import './access.sol';

contract ERC721Metadata is ERC721, Ownable {
    string private _name = 'Contract';
    string private _symbol = 'NFT';
    mapping (uint => string) metadata;

    function name() external view returns (string memory) {
        return _name;
    }

    function symbol() external view returns (string memory) {
        return _symbol;
    }

    function tokenURI (uint _tokenId) external view returns (string memory) {
        return metadata[_tokenId];
    }

    function setName(string memory _newName) external onlyOwner {
        _name = _newName;
    }

    function setSymbol(string memory _newSymbol) external onlyOwner {
        _symbol = _newSymbol;
    }

    function setTokenURI(string memory _URI, uint _tokenId) external {
        require(msg.sender == nftToOwner[_tokenId] || msg.sender == tokenApprovedAddress[_tokenId] || authorizedOperators[nftToOwner[_tokenId]][msg.sender]);
        metadata[_tokenId] = _URI;
    }

    // ERC165
    function supportsInterface(bytes4 interfaceID) public override pure returns (bool) {
        return super.supportsInterface(interfaceID) || interfaceID == 0x5b5e139f;
    }
}