const { makeValidator, required, isString, minLen, trim } = require("./simpleValidator");

const loginSchema = {
  body: makeValidator({
    username: [required("Username"), isString(), trim()],
    password: [required("Password"), isString()],
  }),
};

const createUserSchema = {
  body: makeValidator({
    username: [required("Username"), isString(), trim(), minLen(3, "Username")],
    displayName: [required("Display name"), isString(), trim()],
    password: [required("Password"), isString(), minLen(8, "Password")],
    role: [required("Role")],
    assignedCounter: [],
  }),
};

module.exports = { loginSchema, createUserSchema };
