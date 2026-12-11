
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.1;

import './165.sol';
import '../interfaces/I721Wallet.sol';
// import '../interfaces/I721.sol';

contract ERC721 is ERC165 {
    event Transfer(address indexed _from, address indexed _to, uint256 indexed _tokenId);
    event Approval(address indexed _owner, address indexed _approved, uint256 indexed _tokenId);
    event ApprovalForAll(address indexed _owner, address indexed _operator, bool _approved);

    mapping (address => uint) ownerToBalance;
    mapping (uint => address) nftToOwner;
    mapping (uint => address) tokenApprovedAddress;
    // like a array, but easier to code
    // authorizedOperators[owner][operator]
    mapping (address => mapping(address => bool)) authorizedOperators;

    function supportsInterface(bytes4 interfaceID) public virtual override pure returns (bool) {
        return interfaceID == 0x80ac58cd || super.supportsInterface(interfaceID);
    }
    
    function balanceOf(address _owner) external view returns (uint256) {
        require(_owner != address(0), "ERC721: 0 address is invalid");
        return ownerToBalance[_owner];
    }

    function ownerOf(uint _tokenId) external view returns (address) {
        require(_tokenId != 0, "ERC721: 0 is invalid");
        require(_tokenId != 0, "ERC721: 0 address is invalid");
        return nftToOwner[_tokenId];
    }

    function safeTransferFrom(address _from, address _to, uint _tokenId, bytes memory _data) public payable {
        _transfer(_from, _to, _tokenId);
        _ERC721Recieved(_from, _to, _tokenId, _data);
    }

    function safeTransferFrom(address _from, address _to, uint _tokenId) public payable {
        // less repitive
        safeTransferFrom(_from, _to, _tokenId, "");
    }

    function transferFrom(address _from, address _to, uint256 _tokenId) external payable {
        _transfer(_from, _to, _tokenId);
        // one line function to transfer nfts
    }

    function approve(address _approved, uint256 _tokenId) external {
        require(msg.sender == nftToOwner[_tokenId] || authorizedOperators[nftToOwner[_tokenId]][msg.sender]);
        tokenApprovedAddress[_tokenId] = _approved;
        emit Approval(msg.sender, _approved, _tokenId);
    }

    function setApprovalForAll(address _operator, bool _approved) external {
        authorizedOperators[msg.sender][_operator] = true;
        emit ApprovalForAll(msg.sender, _operator, _approved);
    }

    function getApproved(uint256 _tokenId) external view returns (address) {
        require(nftToOwner[_tokenId] == address(0));
        return tokenApprovedAddress[_tokenId];
    }

    function isApprovedForAll(address _owner, address _operator) external view returns (bool) {
        return authorizedOperators[_owner][_operator];
    }

    function _transfer(address _from, address _to, uint _tokenId) virtual internal {
        require(_from == nftToOwner[_tokenId]);
        require(_to != address(0));
        // from is the owner, as of two lines ago
        require(msg.sender == _from || msg.sender == tokenApprovedAddress[_tokenId] || authorizedOperators[_from][msg.sender]);
        emit Transfer(_from, _to, _tokenId);
        emit Approval(_from, address(0), _tokenId);
        ownerToBalance[_from]--;
        ownerToBalance[_to]++;
        nftToOwner[_tokenId] = _to;
        tokenApprovedAddress[_tokenId] = address(0);
    }

    function _ERC721Recieved(address _from, address _to, uint _tokenId, bytes memory _data) private returns (bool) {
        if (_to.code.length > 0){
            // call the interface
            bytes4 cfunc = ERC721TokenReceiver(_to).onERC721Received(msg.sender, _from, _tokenId, _data);
            require(cfunc == bytes4(keccak256("onERC721Received(address,address,uint256,bytes)")),
                "ERC721: Invalid contract receiving NFT.");
            return true;
        } else {
            return true;
        }
    }
}