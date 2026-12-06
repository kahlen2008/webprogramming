// module.exports can be anything, e.g. one function.
// exports can't do this, because exports = fn would be lost.
module.exports = function greet(name) {
  return `Hello, ${name}!`;
};
