import assert from "node:assert/strict";
import { lab } from "./studionet.mjs";
const { owner, delegate, deploy, tx, read } = lab("contract.py");
await deploy();
const key = owner.address + "/1";
let before;
async function step(label, method, args, state, actor = owner, expectedError) {
  before = await tx(
    label,
    method,
    args,
    async () => {
      const record = await read("inspect_record", key);
      if (expectedError) assert.deepEqual(record, before);
      assert.equal(record.state, state);
      return record;
    },
    { actor, expectedError },
  );
}
await step(
  "invoice",
  "deliver",
  [
    1,
    delegate.address,
    "1440833098",
    "Love Me Do\nFrom Me To You\nShe Loves Me\nI Want to Hold Your Hand\nYesterday\nA Hard Day's Night",
    1250,
  ],
  "DELIVERED",
);
await step(
  "wrongParty",
  "challenge",
  [key, 3],
  "DELIVERED",
  owner,
  "CLIENT_ONLY",
);
await step("dispute", "challenge", [key, 3], "DISPUTED", delegate);
await step("decision", "resolve", [key], "CREDIT");
await step("replay", "resolve", [key], "CREDIT", delegate, "NOT_DISPUTED");
