const { makeValidator, required, isString, trim } = require('./simpleValidator');

const verifyTokenSchema = {
  body: makeValidator({
    token: [required('QR token'), isString(), trim()],
  }),
};

const verifySlipSchema = {
  body: makeValidator({
    slipCode: [required('Slip code'), isString(), trim()],
  }),
};

module.exports = { verifyTokenSchema, verifySlipSchema };
