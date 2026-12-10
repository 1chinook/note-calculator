const STORAGE_KEY = "not-hesaplama-v2";
const COLORS = ["#648f86", "#c7795b", "#7b82b4", "#c39b4a", "#9c6f91", "#5f86a5"];

const INITIAL_COURSES = [
  ["Soyut Matematik I", 3],
  ["Nümerik Analiz I", 3],
  ["Soyut Cebir I", 4],
  ["Diferansiyel Geometri", 4],
  ["Kompleks Analiz", 4],
  ["Seç. Mat. V: Fark Denklemleri I", 3],
  ["Topoloji I", 4],
  ["Seç. Mat. III: Uygulamalı Matematik", 3],
  ["Analitik Geometri I", 3],
  ["Diferansiyel Denklemler I", 4],
  ["Seç. Bil. II: Algoritmalar", 3],
  ["Bitirme Çalışması I", 3],
  ["Girişimcilik Kültürü", 1],
];

const DEFAULT_PASS_GRADE = 60;
const state = loadState();
let selectedColor = COLORS[0];
let compactView = localStorage.getItem("not-hesaplama-compact") === "true";

const ui = {
  passGrade: document.querySelector("#passGrade"),
  courseList: document.querySelector("#courseList"),
  emptyState: document.querySelector("#emptyState"),
  courseCount: document.querySelector("#courseCount"),
  overallAverage: document.querySelector("#overallAverage"),
  overallSubtitle: document.querySelector("#overallSubtitle"),
  courseDialog: document.querySelector("#courseDialog"),
  courseForm: document.querySelector("#courseForm"),
  courseName: document.querySelector("#courseName"),
  courseCredit: document.querySelector("#courseCredit"),
  colorOptions: document.querySelector("#colorOptions"),
  examDialog: document.querySelector("#examDialog"),
  examForm: document.querySelector("#examForm"),
  examCourseId: document.querySelector("#examCourseId"),
  examId: document.querySelector("#examId"),
  examName: document.querySelector("#examName"),
  examScore: document.querySelector("#examScore"),
  examWeight: document.querySelector("#examWeight"),
  examDialogTitle: document.querySelector("#examDialogTitle"),
  weightHint: document.querySelector("#weightHint"),
  courseTemplate: document.querySelector("#courseTemplate"),
  toggleCompact: document.querySelector("#toggleCompact"),
};

function createSeedCourse(name, credit, index) {
  return {
    id: uid(),
    name,
    credit,
    color: COLORS[index % COLORS.length],
    exams: [
      { id: uid(), name: "Vize", score: null, weight: 37.5 },
      { id: uid(), name: "Kısa Sınav", score: null, weight: 12.5 },
      { id: uid(), name: "Final", score: null, weight: 50 },
    ],
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.courses)) {
      saved.courses.forEach((course) => {
        if (!Number(course.credit)) course.credit = 3;
      });
      if (!validGrade(saved.passGrade)) saved.passGrade = DEFAULT_PASS_GRADE;
      return saved;
    }
  } catch (_) {}
  return {
    passGrade: DEFAULT_PASS_GRADE,
    courses: INITIAL_COURSES.map(([name, credit], index) => createSeedCourse(name, credit, index)),
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatNumber(value) {
  return Number(value).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
}

const WEIGHT_TOLERANCE = 1e-9;

function courseStats(course) {
  const totalWeight = course.exams.reduce((sum, exam) => sum + Number(exam.weight), 0);
  const gradedExams = course.exams.filter((exam) => exam.score !== null && exam.score !== "");
  const gradedWeight = gradedExams.reduce((sum, exam) => sum + Number(exam.weight), 0);
  const weightedPoints = gradedExams.reduce(
    (sum, exam) => sum + Number(exam.score) * Number(exam.weight) / 100,
    0,
  );
  const finalExam = course.exams.find((exam) => exam.name.toLocaleLowerCase("tr-TR").includes("final"));
  const hasFinalScore = Boolean(finalExam && finalExam.score !== null && finalExam.score !== "");
  const overweight = totalWeight > 100 + WEIGHT_TOLERANCE;
  const normalizedAverage = !overweight && gradedWeight > 0 ? Math.min(weightedPoints, 100) : null;
  const countsTowardOverall = hasFinalScore && normalizedAverage !== null;
  return { totalWeight, normalizedAverage, overweight, countsTowardOverall, finalExam, hasFinalScore, weightedPoints };
}

function validGrade(value) {
  return Number.isFinite(value) && value >= 0 && value <= 100;
}

function finalTarget(course, stats) {
  const { finalExam, weightedPoints, totalWeight } = stats;
  if (Math.abs(totalWeight - 100) > WEIGHT_TOLERANCE) return "—";
  if (weightedPoints >= state.passGrade - WEIGHT_TOLERANCE) return "0";
  const missing = course.exams.some(exam => exam !== finalExam && exam.weight > 0 && (exam.score === null || exam.score === ""));
  if (missing) return "—";
  if (Number(finalExam.weight) === 0) return "Olmaz";
  const raw = (state.passGrade - weightedPoints) * 100 / finalExam.weight;
  const minimum = Math.ceil(raw * 100 - WEIGHT_TOLERANCE) / 100;
  return minimum > 100 ? "Olmaz" : formatNumber(minimum);
}

const NEU_GRADE_SCALE = [
  { min: 90, letter: "AA", point: 4.0 },
  { min: 85, letter: "BA", point: 3.5 },
  { min: 75, letter: "BB", point: 3.0 },
  { min: 70, letter: "CB", point: 2.5 },
  { min: 60, letter: "CC", point: 2.0 },
  { min: 55, letter: "DC", point: 1.5 },
  { min: 50, letter: "DD", point: 1.0 },
  { min: 40, letter: "FD", point: 0.5 },
  { min: 0, letter: "FF", point: 0.0 },
];

function gradeEntry(average) {
  if (average === null) return null;
  return NEU_GRADE_SCALE.find((entry) => average >= entry.min) ?? NEU_GRADE_SCALE[NEU_GRADE_SCALE.length - 1];
}

function letterGrade(average) {
  return gradeEntry(average)?.letter ?? "—";
}

function gradePoint(average) {
  return gradeEntry(average)?.point ?? null;
}

function render() {
  ui.courseList.innerHTML = "";
  ui.courseList.classList.toggle("compact", compactView);
  ui.toggleCompact.setAttribute("aria-pressed", String(compactView));
  ui.toggleCompact.textContent = compactView ? "▦ Normal görünüm" : "▦ Kompakt görünüm";
  const statsList = state.courses.map((course) => {
    const stats = courseStats(course);
    renderCourse(course, stats);
    return { credit: Number(course.credit), ...stats };
  });

  const hasCourses = state.courses.length > 0;
  ui.emptyState.hidden = hasCourses;
  ui.courseList.hidden = !hasCourses;
  ui.courseCount.textContent = `${state.courses.length} ders`;

  const completed = statsList.filter((stats) => stats.countsTowardOverall);
  if (completed.length) {
    const creditTotal = completed.reduce((sum, course) => sum + course.credit, 0);
    const average = creditTotal > 0
      ? completed.reduce((sum, course) => sum + course.normalizedAverage * course.credit, 0) / creditTotal
      : completed.reduce((sum, item) => sum + item.normalizedAverage, 0) / completed.length;
    const ano = creditTotal > 0
      ? completed.reduce((sum, course) => sum + gradePoint(course.normalizedAverage) * course.credit, 0) / creditTotal
      : completed.reduce((sum, item) => sum + gradePoint(item.normalizedAverage), 0) / completed.length;
    ui.overallAverage.textContent = formatNumber(average);
    ui.overallSubtitle.textContent = `ANO ${formatNumber(ano)} • ${formatNumber(creditTotal)} kredi • ${completed.length} ders`;
  } else {
    ui.overallAverage.textContent = "—";
    ui.overallSubtitle.textContent = "Henüz hesaplanmadı";
  }
}

function renderCourse(course, stats = courseStats(course)) {
  const fragment = ui.courseTemplate.content.cloneNode(true);
  const accent = fragment.querySelector(".course-accent");
  const nameInput = fragment.querySelector(".course-name-input");
  const examList = fragment.querySelector(".exam-list");
  const creditInput = fragment.querySelector(".course-credit-input");

  accent.style.background = course.color;
  nameInput.value = course.name;
  nameInput.addEventListener("change", () => {
    const newName = nameInput.value.trim();
    nameInput.value = newName || course.name;
    if (newName) {
      course.name = newName;
      saveState();
    }
  });

  creditInput.value = course.credit;
  creditInput.addEventListener("change", () => {
    const value = Number(creditInput.value);
    if (value >= 0.5 && value <= 30) {
      course.credit = value;
      saveState();
      render();
    } else {
      creditInput.value = course.credit;
    }
  });

  fragment.querySelector(".course-average").textContent = stats.normalizedAverage === null
    ? "—"
    : formatNumber(stats.normalizedAverage);
  fragment.querySelector(".letter-grade").textContent = stats.countsTowardOverall
    ? letterGrade(stats.normalizedAverage)
    : "—";

  const totalWeight = fragment.querySelector(".total-weight");
  totalWeight.textContent = `%${formatNumber(stats.totalWeight)}`;
  totalWeight.className = `total-weight ${stats.overweight ? "error" : stats.totalWeight >= 100 - WEIGHT_TOLERANCE ? "complete" : "warning"}`;

  const track = fragment.querySelector(".weight-track span");
  track.style.width = `${Math.min(stats.totalWeight, 100)}%`;
  if (stats.overweight) track.classList.add("error");

  if (!course.exams.length) {
    examList.innerHTML = '<div class="no-exams">Henüz sınav eklenmedi.</div>';
  } else {
    course.exams.forEach((exam) => examList.append(createExamRow(course, exam, stats)));
  }

  fragment.querySelector(".add-exam").addEventListener("click", () => openExamDialog(course.id));
  fragment.querySelector(".delete-course").addEventListener("click", () => deleteCourse(course.id));
  ui.courseList.append(fragment);
}

function createExamRow(course, exam, stats) {
  const row = document.createElement("div");
  const target = exam === stats.finalExam && !stats.hasFinalScore ? finalTarget(course, stats) : null;
  const name = target ? "Final hedefi" : exam.name;
  const score = target ?? (exam.score === null || exam.score === "" ? "Not gir" : formatNumber(exam.score));
  row.className = target ? "exam-row final-target-row" : "exam-row";
  row.innerHTML = `
    <button class="exam-name edit-exam" type="button" aria-label="${escapeHtml(name)} — ${escapeHtml(exam.name)} sınavını düzenle">${escapeHtml(name)}</button>
    <button class="exam-score edit-exam" type="button" aria-label="${escapeHtml(score)} — ${escapeHtml(exam.name)} notunu düzenle">${escapeHtml(score)}</button>
    <button class="exam-weight edit-exam" type="button" aria-label="${escapeHtml(exam.name)} ağırlığını düzenle">%${formatNumber(exam.weight)}</button>
    <button class="delete-exam" type="button" aria-label="${escapeHtml(exam.name)} sınavını sil">×</button>
  `;
  row.querySelectorAll(".edit-exam").forEach((button) => {
    button.addEventListener("click", () => openExamDialog(course.id, exam.id));
  });
  row.querySelector(".delete-exam").addEventListener("click", () => {
    course.exams = course.exams.filter((item) => item.id !== exam.id);
    saveState();
    render();
  });
  return row;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
}

function openCourseDialog() {
  ui.courseForm.reset();
  ui.courseCredit.value = 3;
  selectedColor = COLORS[state.courses.length % COLORS.length];
  renderColors();
  ui.courseDialog.showModal();
  setTimeout(() => ui.courseName.focus(), 0);
}

function renderColors() {
  ui.colorOptions.innerHTML = "";
  COLORS.forEach((color) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `color-option${selectedColor === color ? " selected" : ""}`;
    button.style.background = color;
    button.setAttribute("aria-label", `Ders rengi ${color}`);
    button.addEventListener("click", () => {
      selectedColor = color;
      renderColors();
    });
    ui.colorOptions.append(button);
  });
}

function openExamDialog(courseId, examId = "") {
  const course = state.courses.find((item) => item.id === courseId);
  if (!course) return;
  const exam = course.exams.find((item) => item.id === examId);

  ui.examForm.reset();
  ui.examCourseId.value = courseId;
  ui.examId.value = examId;
  ui.examDialogTitle.textContent = exam ? "Sınavı düzenle" : "Sınav ekle";
  if (exam) {
    ui.examName.value = exam.name;
    ui.examScore.value = exam.score ?? "";
    ui.examWeight.value = exam.weight;
  }
  updateWeightHint();
  ui.examDialog.showModal();
  setTimeout(() => ui.examName.focus(), 0);
}

function updateWeightHint() {
  const course = state.courses.find((item) => item.id === ui.examCourseId.value);
  if (!course) return;
  const otherTotal = course.exams
    .filter((item) => item.id !== ui.examId.value)
    .reduce((sum, item) => sum + Number(item.weight), 0);
  const nextTotal = otherTotal + Number(ui.examWeight.value || 0);
  ui.weightHint.textContent = `Bu kayıtla ağırlık toplamı %${formatNumber(nextTotal)} olacak.`;
  ui.weightHint.classList.toggle("error", nextTotal > 100 + WEIGHT_TOLERANCE);
}

function deleteCourse(courseId) {
  const course = state.courses.find((item) => item.id === courseId);
  if (!course) return;
  if (!confirm(`“${course.name}” dersi ve sınavları silinsin mi?`)) return;
  state.courses = state.courses.filter((item) => item.id !== courseId);
  saveState();
  render();
}

ui.courseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = ui.courseName.value.trim();
  if (!name) return;
  const credit = Number(ui.courseCredit.value);
  if (!Number.isFinite(credit) || credit < 0.5 || credit > 30) return;
  state.courses.push({ id: uid(), name, credit, color: selectedColor, exams: [] });
  saveState();
  ui.courseDialog.close();
  render();
});

ui.examForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const course = state.courses.find((item) => item.id === ui.examCourseId.value);
  if (!course) return;

  const values = {
    name: ui.examName.value.trim(),
    score: ui.examScore.value === "" ? null : Number(ui.examScore.value),
    weight: Number(ui.examWeight.value),
  };
  if (
    !values.name ||
    (values.score !== null && (!Number.isFinite(values.score) || values.score < 0 || values.score > 100)) ||
    !Number.isFinite(values.weight) ||
    values.weight < 0 ||
    values.weight > 100
  ) {
    return;
  }

  const existing = course.exams.find((item) => item.id === ui.examId.value);
  const currentTotal = courseStats(course).totalWeight;
  const nextTotal = currentTotal - Number(existing?.weight ?? 0) + values.weight;
  if (nextTotal > 100 + WEIGHT_TOLERANCE && nextTotal >= currentTotal - WEIGHT_TOLERANCE) {
    ui.weightHint.textContent = "Sınav ağırlıklarının toplamı %100'ü aşamaz. Ağırlığı azaltın.";
    ui.weightHint.classList.add("error");
    ui.examWeight.focus();
    return;
  }
  if (existing) Object.assign(existing, values);
  else course.exams.push({ id: uid(), ...values });

  saveState();
  ui.examDialog.close();
  render();
});

["addCourseTop", "addCourse", "addFirstCourse"].forEach((id) => {
  document.querySelector(`#${id}`).addEventListener("click", openCourseDialog);
});
document.querySelector("#closeCourseDialog").addEventListener("click", () => ui.courseDialog.close());
document.querySelector("#cancelCourse").addEventListener("click", () => ui.courseDialog.close());
document.querySelector("#closeExamDialog").addEventListener("click", () => ui.examDialog.close());
document.querySelector("#cancelExam").addEventListener("click", () => ui.examDialog.close());
ui.examWeight.addEventListener("input", updateWeightHint);
ui.toggleCompact.addEventListener("click", () => {
  compactView = !compactView;
  localStorage.setItem("not-hesaplama-compact", String(compactView));
  render();
});

ui.passGrade.value = state.passGrade;
ui.passGrade.addEventListener("input", () => {
  const value = ui.passGrade.valueAsNumber;
  if (!validGrade(value) || !ui.passGrade.validity.valid || value === state.passGrade) return;
  state.passGrade = value;
  saveState();
  render();
});
ui.passGrade.addEventListener("blur", () => {
  ui.passGrade.value = state.passGrade;
});

render();
