import assert from "node:assert/strict";
import { biasedPotential } from "../src/lib/potential.ts";

assert.equal(biasedPotential(3.5, 2), 5.34);
assert.ok(biasedPotential(3.5, 2) < 6);
assert.equal(biasedPotential(5.7, 5.2), 6.5);
assert.ok(biasedPotential(5.7, 5.2) >= 6);
assert.equal(biasedPotential(6.5, 6), 6.84);
assert.equal(biasedPotential(7.3, 7), 7.45);
assert.equal(biasedPotential(7.9, 7.9), 7.9);
assert.ok(biasedPotential(4.6, 4.2) >= 6);
console.log("potential bias tests passed");
