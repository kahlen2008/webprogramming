// ❌ Reassigning exports only changes this local variable.
// module.exports still points to the original empty {}.
exports = {
  add: (a, b) => a + b,
  PI: 3.14,
};
