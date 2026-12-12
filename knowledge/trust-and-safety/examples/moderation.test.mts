import { test } from "node:test";
import assert from "node:assert/strict";
import { canMessage, transition, notice, reporterView, type Case, type Member } from "./moderation.mts";

const builder: Member = { id: "b1", status: "active", role: "builder" };
const giver: Member = { id: "g1", status: "active", role: "giver" };
const empty = () => ({ accepted: new Set<string>(), blocked: new Set<string>() });

test("a Builder can't DM a Giver until the Giver accepts", () => {
  const g = empty();
  assert.deepEqual(canMessage(builder, giver, g), { ok: false, why: "send a request first" });
  g.accepted.add("g1->b1");
  assert.deepEqual(canMessage(builder, giver, g), { ok: true });
  assert.deepEqual(canMessage(giver, builder, g), { ok: true });
});

test("block wins over acceptance and is silent", () => {
  const g = empty(); g.accepted.add("g1->b1"); g.blocked.add("g1->b1");
  assert.deepEqual(canMessage(builder, giver, g), { ok: false, why: "recipient unavailable" });
});

test("pending members can't message", () => {
  assert.equal(canMessage({ ...builder, status: "pending" }, giver, { ...empty(), accepted: new Set(["g1->b1"]) }).ok, false);
});

const open: Case = { id: "c1", subjectId: "b2", contentRef: "post/123", detection: "automated", state: "open", reporterId: "b1", log: [] };
const ana = { id: "mod_ana", human: true }, joy = { id: "mod_joy", human: true }, bot = { id: "classifier", human: false };

test("automation can open a case but never decide", () => {
  assert.throws(() => transition(open, "actioned", bot, { rule: "R3-no-pitching" }), /only a human/);
});

test("an action cites the rule and produces a Santa Clara notice", () => {
  assert.throws(() => transition(open, "actioned", ana), /specific rule/);
  const c = transition(open, "actioned", ana, { rule: "R3-no-pitching" });
  assert.deepEqual(notice(c, "https://fanm.example/appeal/c1"),
    { content: "post/123", rule: "R3-no-pitching", detectedBy: "automated", appeal: "https://fanm.example/appeal/c1", appealWithinDays: 14 });
  assert.deepEqual(reporterView(c), { caseId: "c1", outcome: "action taken" });
});

test("appeals are reviewed by a different human, with reasoning", () => {
  const actioned = transition(open, "actioned", ana, { rule: "R3-no-pitching" });
  const appealed = transition(actioned, "appealed", { id: "b2", human: true });
  assert.throws(() => transition(appealed, "reversed", ana, { note: "x" }), /not involved/);
  assert.throws(() => transition(appealed, "reversed", joy), /reasoning/);
  const done = transition(appealed, "reversed", joy, { note: "It was an answer to a question, not a pitch." });
  assert.equal(done.state, "reversed");
  assert.deepEqual(done.log.map((l) => l.state), ["actioned", "appealed", "reversed"]);
});

test("illegal transitions are refused", () => {
  assert.throws(() => transition(open, "reversed", joy, { note: "x" }), /illegal/);
});
