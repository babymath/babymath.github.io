const quizCard = document.getElementById("quiz-card");
const scoreElement = document.getElementById("score");
const progressLabel = document.getElementById("progress-label");
const progressPercent = document.getElementById("progress-percent");
const progressBar = document.getElementById("progress-bar");

const jsonFileName =
  "(station master)(basic science & mathematics).json";
const questionsUrl = `questions/${encodeURIComponent(jsonFileName)}`;

let questions = [];
let currentIndex = 0;
let score = 0;
let answered = false;

function updateProgress() {
  const completed = answered ? currentIndex + 1 : currentIndex;
  const percent = questions.length
    ? Math.round((completed / questions.length) * 100)
    : 0;

  progressLabel.textContent = `Question ${Math.min(currentIndex + 1, questions.length)} of ${questions.length}`;
  progressPercent.textContent = `${percent}%`;
  progressBar.style.width = `${percent}%`;
}

function showQuestion() {
  answered = false;
  const item = questions[currentIndex];

  quizCard.innerHTML = `
    <p class="question-number">Question ${currentIndex + 1}</p>
    <h2 class="question">${escapeHtml(item.question)}</h2>
    <div class="options" role="group" aria-label="Answer options">
      ${item.options
        .map(
          (option, index) =>
            `<button class="option" type="button" data-option="${escapeHtml(option)}">
              ${escapeHtml(option)}
            </button>`
        )
        .join("")}
    </div>
    <div class="question-footer">
      <p id="feedback" class="feedback" aria-live="polite"></p>
      <button id="next-button" class="action-button" type="button" hidden>
        ${currentIndex === questions.length - 1 ? "View Results" : "Next Question"}
      </button>
    </div>
  `;

  updateProgress();
  quizCard.querySelectorAll(".option").forEach((button) => {
    button.addEventListener("click", () => selectAnswer(button));
  });
  document
    .getElementById("next-button")
    .addEventListener("click", nextQuestion);
}

function selectAnswer(selectedButton) {
  if (answered) return;

  answered = true;
  const item = questions[currentIndex];
  const selectedAnswer = selectedButton.dataset.option;
  const isCorrect = selectedAnswer === item.answer;

  if (isCorrect) {
    score += 1;
    scoreElement.textContent = score;
  }

  quizCard.querySelectorAll(".option").forEach((button) => {
    button.disabled = true;
    if (button.dataset.option === item.answer) {
      button.classList.add("correct");
    }
  });

  if (!isCorrect) {
    selectedButton.classList.add("wrong");
  }

  const feedback = document.getElementById("feedback");
  feedback.textContent = isCorrect
    ? "Correct!"
    : `Incorrect — answer: ${item.answer}`;
  feedback.className = `feedback ${isCorrect ? "correct" : "wrong"}`;
  document.getElementById("next-button").hidden = false;
  updateProgress();
}

function nextQuestion() {
  if (currentIndex < questions.length - 1) {
    currentIndex += 1;
    showQuestion();
  } else {
    showResults();
  }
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

  quizCard.innerHTML = `
    <div class="results">
      <div class="result-icon" aria-hidden="true">&#10003;</div>
      <h2>${message}</h2>
      <p>You scored <strong>${score}</strong> out of <strong>${questions.length}</strong> (${percentage}%).</p>
      <button id="restart-button" class="action-button" type="button">Try Again</button>
    </div>
  `;
  document
    .getElementById("restart-button")
    .addEventListener("click", restartQuiz);
}

function restartQuiz() {
  currentIndex = 0;
  score = 0;
  scoreElement.textContent = "0";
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

async function loadQuestions() {
  try {
    const response = await fetch(questionsUrl);
    if (!response.ok) {
      throw new Error(`Could not load questions (${response.status})`);
    }

    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("The question file is empty or invalid.");
    }

    questions = data;
    showQuestion();
  } catch (error) {
    quizCard.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }
}

loadQuestions();
