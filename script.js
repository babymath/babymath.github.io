const quizCard = document.getElementById("quiz-card");
const scoreElement = document.getElementById("score");
const progressLabel = document.getElementById("progress-label");
const progressPercent = document.getElementById("progress-percent");
const progressBar = document.getElementById("progress-bar");
const pageEyebrow = document.getElementById("page-eyebrow");
const pageTitle = document.getElementById("page-title");
const scorePanel = document.getElementById("score-panel");
const progressSection = document.getElementById("progress-section");

const questionsDirectoryUrl =
  "https://api.github.com/repos/babymath/babymath.github.io/contents/questions?ref=main";
const shortNames = {
  sm: "station master",
  bsm: "basic science & mathematics",
  dai: "data analysis & interpretation",
};

let exams = [];
let questions = [];
let answers = [];
let currentIndex = 0;
let score = 0;

function displayName(name) {
  return name.replace(/\b\w/g, (character) => character.toUpperCase());
}

function setPageHeading(eyebrow, title) {
  pageEyebrow.textContent = eyebrow;
  pageTitle.textContent = title;
}

function renderExamSelection() {
  scorePanel.hidden = true;
  progressSection.hidden = true;
  setPageHeading("Practice Test", "Choose an exam");

  quizCard.innerHTML = `
    <h2 class="selection-title">Select an exam to get started</h2>
    <div class="selection-list">
      ${exams
        .map(
          (exam, index) => `
            <button class="selection-option" type="button" data-exam="${index}">
              <span>${escapeHtml(displayName(exam.name))}</span>
              <span class="selection-arrow" aria-hidden="true">&rarr;</span>
            </button>
          `
        )
        .join("")}
    </div>
  `;

  quizCard.querySelectorAll("[data-exam]").forEach((button) => {
    button.addEventListener("click", () => {
      renderTopicSelection(exams[Number(button.dataset.exam)]);
    });
  });
}

function renderTopicSelection(exam) {
  setPageHeading(displayName(exam.name), "Choose a topic");
  quizCard.innerHTML = `
    <button id="back-to-exams" class="back-button" type="button">&larr; All exams</button>
    <h2 class="selection-title">Select a topic</h2>
    <div class="selection-list">
      ${exam.topics
        .map(
          (topic, index) => `
            <button class="selection-option" type="button" data-topic="${index}">
              <span>${escapeHtml(displayName(topic.name))}</span>
              <span class="selection-arrow" aria-hidden="true">&rarr;</span>
            </button>
          `
        )
        .join("")}
    </div>
  `;

  document
    .getElementById("back-to-exams")
    .addEventListener("click", renderExamSelection);
  quizCard.querySelectorAll("[data-topic]").forEach((button) => {
    button.addEventListener("click", () => {
      startExam(exam, exam.topics[Number(button.dataset.topic)]);
    });
  });
}

async function startExam(exam, topic) {
  setPageHeading(displayName(exam.name), displayName(topic.name));
  quizCard.innerHTML = '<p class="loading">Loading questions...</p>';

  try {
    const response = await fetch(topic.url);
    if (!response.ok) {
      throw new Error(`Could not load questions (${response.status})`);
    }

    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("The question file is empty or invalid.");
    }

    questions = data;
    answers = Array(questions.length).fill(null);
    currentIndex = 0;
    score = 0;
    scoreElement.textContent = "0";
    scorePanel.hidden = true;
    progressSection.hidden = false;
    showQuestion();
  } catch (error) {
    quizCard.innerHTML = `
      <p class="error">${escapeHtml(error.message)}</p>
      <button id="back-to-topics" class="action-button" type="button">Back to topics</button>
    `;
    document.getElementById("back-to-topics").addEventListener("click", () => {
      renderTopicSelection(exam);
    });
  }
}

async function loadExams() {
  quizCard.innerHTML = '<p class="loading">Loading exams...</p>';

  try {
    const response = await fetch(questionsDirectoryUrl);
    if (!response.ok) {
      throw new Error(`Could not load exam files (${response.status})`);
    }

    const files = await response.json();
    if (!Array.isArray(files)) {
      throw new Error("The questions directory response is invalid.");
    }

    const examsByName = new Map();
    files.forEach((file) => {
      const match =
        file.type === "file" && typeof file.name === "string"
          ? file.name.match(/^([a-z]+)_([a-z]+)_(\d+)\.json$/)
          : null;
      if (
        !match ||
        typeof file.download_url !== "string" ||
        !shortNames[match[1]] ||
        !shortNames[match[2]]
      ) {
        return;
      }

      const examName = shortNames[match[1]];
      let exam = examsByName.get(examName);
      if (!exam) {
        exam = { name: examName, topics: [] };
        examsByName.set(examName, exam);
      }

      exam.topics.push({
        name: shortNames[match[2]],
        fileNumber: match[3],
        fileName: file.name,
        url: file.download_url,
      });
    });

    examsByName.forEach((exam) => {
      const topicCounts = new Map();
      exam.topics.forEach((topic) => {
        topicCounts.set(topic.name, (topicCounts.get(topic.name) ?? 0) + 1);
      });
      exam.topics.forEach((topic) => {
        if (topicCounts.get(topic.name) > 1) {
          topic.name = `${topic.name} (Set ${topic.fileNumber})`;
        }
      });
    });

    exams = Array.from(examsByName.values());
    if (exams.length === 0) {
      throw new Error(
        "No exam files found. Name files as exam_topic_number.json."
      );
    }

    renderExamSelection();
  } catch (error) {
    quizCard.innerHTML = `
      <p class="error">${escapeHtml(error.message)}</p>
      <button id="retry-exams" class="action-button" type="button">Retry</button>
    `;
    document
      .getElementById("retry-exams")
      .addEventListener("click", loadExams);
  }
}

function updateProgress() {
  const percent = questions.length
    ? Math.round((currentIndex / questions.length) * 100)
    : 0;

  progressLabel.textContent = `Question ${Math.min(currentIndex + 1, questions.length)} of ${questions.length}`;
  progressPercent.textContent = `${percent}%`;
  progressBar.style.width = `${percent}%`;
}

function showQuestion() {
  const item = questions[currentIndex];

  quizCard.innerHTML = `
    <button id="exit-to-exams" class="back-button" type="button">&larr; All exams</button>
    <p class="question-number">Question ${currentIndex + 1}</p>
    <h2 class="question">${escapeHtml(item.question)}</h2>
    <div class="options" role="group" aria-label="Answer options">
      ${item.options
        .map((option) => {
          const selected = answers[currentIndex] === option;
          return `<button class="option${selected ? " selected" : ""}" type="button"
              data-option="${escapeHtml(option)}" aria-pressed="${selected}">
              ${escapeHtml(option)}
            </button>`;
        })
        .join("")}
    </div>
    <div class="question-footer">
      <button id="previous-button" class="secondary-button" type="button" ${
        currentIndex === 0 ? "disabled" : ""
      }>Previous</button>
      <button id="next-button" class="action-button" type="button">
        ${currentIndex === questions.length - 1 ? "Submit Exam" : "Next Question"}
      </button>
    </div>
  `;

  updateProgress();
  document
    .getElementById("exit-to-exams")
    .addEventListener("click", returnToExams);
  quizCard.querySelectorAll(".option").forEach((button) => {
    button.addEventListener("click", () => selectAnswer(button));
  });
  document
    .getElementById("previous-button")
    .addEventListener("click", previousQuestion);
  document
    .getElementById("next-button")
    .addEventListener("click", nextQuestion);
}

function selectAnswer(selectedButton) {
  answers[currentIndex] = selectedButton.dataset.option;

  quizCard.querySelectorAll(".option").forEach((button) => {
    const selected = button === selectedButton;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function nextQuestion() {
  if (currentIndex < questions.length - 1) {
    currentIndex += 1;
    showQuestion();
  } else {
    submitExam();
  }
}

function previousQuestion() {
  if (currentIndex > 0) {
    currentIndex -= 1;
    showQuestion();
  }
}

function submitExam() {
  score = questions.reduce(
    (total, question, index) =>
      total + (answers[index] === question.answer ? 1 : 0),
    0
  );
  scoreElement.textContent = score;
  scorePanel.hidden = false;
  showResults();
}

function showResults() {
  progressLabel.textContent = "Completed";
  progressPercent.textContent = "100%";
  progressBar.style.width = "100%";

  const percentage = Math.round((score / questions.length) * 100);
  let message = "Keep practicing!";

  if (percentage >= 80) {
    message = "Excellent work!";
  } else if (percentage >= 60) {
    message = "Good effort!";
  }

  const answerReview = questions
    .map((item, index) => {
      const response = answers[index];
      const isCorrect = response === item.answer;
      const status = isCorrect
        ? "Correct"
        : response === null
          ? "Not answered"
          : "Incorrect";
      const resultClass = isCorrect
        ? "review-correct"
        : response === null
          ? "review-unanswered"
          : "review-incorrect";
      return `
        <article class="review-item ${resultClass}">
          <h3>${index + 1}. ${escapeHtml(item.question)}</h3>
          <p>${status} · Your answer: ${escapeHtml(response ?? "No answer")}</p>
          <p>Correct answer: <strong>${escapeHtml(item.answer)}</strong></p>
        </article>
      `;
    })
    .join("");

  quizCard.innerHTML = `
    <div class="results">
      <button id="exit-to-exams" class="back-button" type="button">&larr; All exams</button>
      <div class="result-icon" aria-hidden="true">&#10003;</div>
      <h2>${message}</h2>
      <p>You scored <strong>${score}</strong> out of <strong>${questions.length}</strong> (${percentage}%).</p>
      <button id="restart-button" class="action-button" type="button">Try Again</button>
      <section class="answer-review" aria-label="Answer review">
        <h2>Answer review</h2>
        ${answerReview}
      </section>
    </div>
  `;
  document
    .getElementById("exit-to-exams")
    .addEventListener("click", returnToExams);
  document
    .getElementById("restart-button")
    .addEventListener("click", restartQuiz);
}

function returnToExams() {
  const hasAnswers = answers.some((answer) => answer !== null);
  if (
    hasAnswers &&
    !window.confirm("Leave the exam? Your answers and score will be lost.")
  ) {
    return;
  }

  questions = [];
  answers = [];
  currentIndex = 0;
  score = 0;
  scoreElement.textContent = "0";
  renderExamSelection();
}

function restartQuiz() {
  currentIndex = 0;
  score = 0;
  answers = Array(questions.length).fill(null);
  scoreElement.textContent = "0";
  scorePanel.hidden = true;
  showQuestion();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

loadExams();
