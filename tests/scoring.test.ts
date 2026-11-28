import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreItem, normalize } from "../lib/scoring.ts";
import { ITEMS, itemById, modelLine, segment } from "../lib/curriculum.ts";

const it = (id: string) => itemById(id)!;

test("normalize strips punctuation and spells digits", () => {
  assert.deepEqual(normalize("Cat!"), ["cat"]);
  assert.deepEqual(normalize("2."), ["two"]);
});

test("exact word is ok, case and punctuation ignored", () => {
  assert.equal(scoreItem(it("s2-cat"), "Cat."), "ok");
  assert.equal(scoreItem(it("s2-cat"), "um cat"), "ok");
});

test("near misses are close, others try", () => {
  assert.equal(scoreItem(it("s2-cat"), "cap"), "close");
  assert.equal(scoreItem(it("s2-cat"), "cot"), "close"); // one letter off
  assert.equal(scoreItem(it("s2-cat"), "elephant"), "try");
  assert.equal(scoreItem(it("s2-cat"), ""), "try");
});

test("homophones accepted for sight words", () => {
  assert.equal(scoreItem(it("s4-to"), "two"), "ok");
  assert.equal(scoreItem(it("s4-to"), "2"), "ok");
  assert.equal(scoreItem(it("s4-i"), "eye"), "ok");
  assert.equal(scoreItem(it("s4-you"), "U"), "ok");
});

test("letter sounds are gentle", () => {
  assert.equal(scoreItem(it("s1-s"), "sss"), "ok");
  assert.equal(scoreItem(it("s1-s"), "sun"), "ok");
  assert.equal(scoreItem(it("s1-s"), "banana"), "close");
  assert.equal(scoreItem(it("s1-s"), ""), "try");
});

test("digraph segmentation and model lines", () => {
  assert.deepEqual(segment("ship"), ["sh", "i", "p"]);
  assert.deepEqual(segment("duck"), ["d", "u", "ck"]);
  assert.match(modelLine(it("s3-ship")), /shhh\.\.\. ih\.\.\. puh\.\.\. ship!/);
});

test("item ids are unique", () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
});

import { VOICES, voiceOrDefault, DEFAULT_VOICE } from "../lib/voices.ts";
test("voices: five choices, unknown ids fall back to the default", () => {
  assert.equal(VOICES.length, 5);
  assert.equal(voiceOrDefault("Shu"), "Shu");
  assert.equal(voiceOrDefault("Morgana"), DEFAULT_VOICE);
  assert.equal(voiceOrDefault(undefined), DEFAULT_VOICE);
});
