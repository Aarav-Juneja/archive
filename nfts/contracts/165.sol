// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import '../interfaces/I165.sol';

contract ERC165 {
    function supportsInterface(bytes4 interfaceID) public virtual pure returns (bool) {
        return
          interfaceID == type(IERC165).interfaceId;
    }
}