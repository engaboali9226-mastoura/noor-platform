import assert from "node:assert/strict";
import test from "node:test";
import { createR386HostedComposition } from "../../../tools/data-foundation/r386/r386-hosted-composition.mjs";

test("R386 hosted composition remains disabled when the release flag is absent", async () => {
  assert.equal(await createR386HostedComposition({}), undefined);
});

test("R386 hosted composition remains disabled when explicitly disabled", async () => {
  assert.equal(await createR386HostedComposition({ NOOR_R386_RUNTIME: "disabled" }), undefined);
});

test("R386 hosted composition rejects unknown release flag values", async () => {
  await assert.rejects(
    createR386HostedComposition({ NOOR_R386_RUNTIME: "true" }),
    /R386_HOSTED_CONFIGURATION_DENIED/,
  );
});

test("R386 hosted composition fails closed when enabled without its protected credentials", async () => {
  await assert.rejects(
    createR386HostedComposition({ NOOR_R386_RUNTIME: "enabled" }),
    /R386_HOSTED_CONFIGURATION_DENIED/,
  );
});
