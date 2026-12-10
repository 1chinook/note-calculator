const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");

function fixture(courses) {
  const elements = new Map();
  const interaction = new Map();
  const store = new Map();
  if (courses !== undefined) store.set("not-hesaplama-v2", JSON.stringify({ courses }));

  function element() {
    return {
      value: "",
      dataset: {},
      style: {},
      classList: { toggle() {}, add() {} },
      addEventListener() {},
      setAttribute() {},
      append() {},
      querySelector: element,
      querySelectorAll: () => [],
      content: { cloneNode: () => element() },
      focus() {},
      close() {},
    };
  }
  const app = vm.createContext({
    confirm: () => true,
    document: {
      createElement: element,
      querySelector(selector) {
        if (!elements.has(selector)) {
          const node = element();
          node.addEventListener = (type, handler) => interaction.set(selector + type, handler);
          elements.set(selector, node);
        }
        return elements.get(selector);
      },
    },
    localStorage: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
  });
  vm.runInContext(source, app);
  return { app, elements, interaction, store };
}

test("a deleted default course remains deleted after reload", () => {
  const { app, store } = fixture();
  const removed = app.loadState().courses[0].name;
  vm.runInContext("deleteCourse(state.courses[0].id)", app);
  const saved = JSON.parse(store.get("not-hesaplama-v2"));
  assert.equal(fixture(saved.courses).app.loadState().courses.some(course => course.name === removed), false);
  assert.equal(fixture([]).app.loadState().courses.length, 0);
});

test("invalid legacy weights do not count and can be repaired without discarding exams", () => {
  const { elements, interaction, store } = fixture([{
    id: "c", name: "Test", credit: 3,
    exams: [
      { id: "f", name: "Final", weight: 75, score: 100 },
      { id: "v", name: "Vize", weight: 50, score: 100 },
    ],
  }]);
  assert.equal(elements.get("#overallSubtitle").textContent, "Henüz hesaplanmadı");

  const submit = interaction.get("#examFormsubmit");
  elements.get("#examCourseId").value = "c";
  elements.get("#examId").value = "f";
  elements.get("#examName").value = "Final";
  elements.get("#examScore").value = "100";
  elements.get("#examWeight").value = "80";
  submit({ preventDefault() {} });
  assert.match(elements.get("#weightHint").textContent, /aşamaz/);
  elements.get("#examWeight").value = "50";
  submit({ preventDefault() {} });
  assert.equal(elements.get("#overallAverage").textContent, "100");
  assert.equal(JSON.parse(store.get("not-hesaplama-v2")).courses[0].exams.length, 2);
});
test("minimum finals respect hundredths, missing grades and the score limits", () => {
  const { app } = fixture([]);
  function target(score, weight = 40, finalWeight = 100 - weight) {
    const course = { exams: [{ name: "Vize", score, weight }, { name: "Final", score: null, weight: finalWeight }] };
    return app.finalTarget(course, app.courseStats(course));
  }
  assert.equal(target(70), "53,34");
  assert.equal(target(0), "100");
  assert.equal(target(0, 50), "Olmaz");
  assert.equal(target(100, 60), "0");
  assert.equal(target(null), "—");
  assert.equal(target(55, 100), "Olmaz");
  assert.equal(target(70, 50, 60), "—");
});

test("the final score cell switches from the passing target to the recorded grade", () => {
  const { app } = fixture([]);
  const course = { exams: [{ name: "Vize", score: 70, weight: 40 }, { name: "Final", score: null, weight: 60 }] };
  function row(index) {
    return app.createExamRow(course, course.exams[index], app.courseStats(course)).innerHTML;
  }
  assert.match(row(1), /Final hedefi/);
  assert.match(row(1), />53,34</);
  assert.doesNotMatch(row(0), /Final hedefi/);
  course.exams[1].score = 0;
  assert.doesNotMatch(row(1), /Final hedefi/);
  assert.match(row(1), />0</);
});

test("changing the shared passing grade recalculates course targets and persists valid input", () => {
  const courses = [70, 40].map(score => ({
    name: "Ders", credit: 3,
    exams: [{ name: "Vize", weight: 50, score }, { name: "Final", weight: 50, score: null }],
  }));
  const { app, elements, interaction } = fixture(courses);
  const input = elements.get("#passGrade");
  const targets = () => courses.map(course => app.finalTarget(course, app.courseStats(course)));
  assert.deepEqual(targets(), ["50", "80"]);
  input.valueAsNumber = 50;
  input.validity = { valid: true };
  interaction.get("#passGradeinput")();
  assert.deepEqual(targets(), ["30", "60"]);
  input.valueAsNumber = 101;
  interaction.get("#passGradeinput")();
  assert.equal(app.loadState().passGrade, 50);
  interaction.get("#passGradeblur")();
  assert.equal(input.value, 50);
});

test("letterGrade and credit-weighted ANO follow Necmettin Erbakan University scale", () => {
  const { app } = fixture([]);
  const cases = [
    [100, "AA", 4.0],
    [90, "AA", 4.0],
    [89.99, "BA", 3.5],
    [85, "BA", 3.5],
    [84, "BB", 3.0],
    [75, "BB", 3.0],
    [74, "CB", 2.5],
    [70, "CB", 2.5],
    [69, "CC", 2.0],
    [60, "CC", 2.0],
    [59, "DC", 1.5],
    [55, "DC", 1.5],
    [54, "DD", 1.0],
    [50, "DD", 1.0],
    [49, "FD", 0.5],
    [40, "FD", 0.5],
    [39, "FF", 0.0],
    [0, "FF", 0.0],
  ];
  for (const [score, expectedLetter, expectedPoint] of cases) {
    assert.equal(app.letterGrade(score), expectedLetter, `score ${score} letter`);
    assert.equal(app.gradePoint(score), expectedPoint, `score ${score} point`);
  }
  assert.equal(app.letterGrade(null), "—");
  assert.equal(app.gradePoint(null), null);

  const { elements } = fixture([
    { id: "c1", name: "Mat", credit: 4, exams: [{ id: "f1", name: "Final", weight: 100, score: 80 }] }, // BB = 3.0
    { id: "c2", name: "Fiz", credit: 2, exams: [{ id: "f2", name: "Final", weight: 100, score: 62 }] }, // CC = 2.0
  ]);
  // (4*3.0 + 2*2.0) / 6 = 16 / 6 = 2.666... -> "2,67"
  assert.equal(elements.get("#overallSubtitle").textContent, "ANO 2,67 • 6 kredi • 2 ders");
});
