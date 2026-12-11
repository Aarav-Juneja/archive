pragma solidity ^0.8.0;

import './access.sol';

contract Money is Ownable {
    mapping (address => uint) private ownerToBalance;
    // since no transaction can be run simultaneosly,
    // a simple boolean, can determine if you should accept "executeOperation"
    bool flashLoan = false;
    struct Flash {
        address tokenOne;
        address tokenTwo;
        address ex;
        uint slippage;
    }

    constructor(address aave) {
        address provider = aave;
    }

    function deposit() external payable {
        ownerToBalance[msg.sender] += msg.value;
    }

    function donate() external payable {
        ownerToBalance[owner()] += msg.value;
    }

    function earn(address item, uint amount, address t1, address t2, address m1, address m2, uint slippage) external {
        flashLoan = true;
        bytes data = abi.encode(Flash(t1, t2, m2, slippage));
        flashLoanSimple(address(this), m1, amount, data, 0);
    }

    function executeOperation(
    address asset,
    uint256 amount,
    uint256 premium,
    address initiator,
    bytes calldata params
    ) external returns (bool) {
        if (!flashLoan) {
            return;
        }
        flashLoan = false;
        Flash data = abi.decode(params);

    }

    // data I need
    /**
     * token1,
     * token2,
     * address1,
     * address2,
     * amount
     */
}