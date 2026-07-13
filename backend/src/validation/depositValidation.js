const { makeValidator, required, isString, trim, oneOf } = require('./simpleValidator');

const createDepositSchema = {
  body: makeValidator({
    bagNumber: [required('Bag number'), isString(), trim()],
    claimMethod: [required('Claim method'), oneOf(['DIGITAL', 'PAPER', 'BOTH'], 'Claim method')],
  }),
};

module.exports = { createDepositSchema };
