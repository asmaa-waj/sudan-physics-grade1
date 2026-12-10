const quizForm = document.getElementById("unit1-quiz");
const resultSummary = document.getElementById("result-summary");
const resultScore = document.getElementById("result-score");
const resultMessage = document.getElementById("result-message");
const submitButton = quizForm.querySelector(".assessment-submit");

function normalizeAnswer(value) {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
    .replace(/[,\s]/g, "");
}

function selectedAnswer(card) {
  const checked = card.querySelector('input[type="radio"]:checked');
  if (checked) return checked.value;
  const textInput = card.querySelector('input[type="text"]');
  return textInput ? normalizeAnswer(textInput.value) : "";
}

function isCorrectAnswer(card, answer) {
  if (card.dataset.question === "q8") {
    return ["وحدة القياس", "وحدة معيارية"].some(option => normalizeAnswer(option) === answer);
  }
  return answer === card.dataset.correct;
}

function renderQuestionResult(card, isCorrect) {
  const expected = card.dataset.correct;
  const feedback = card.querySelector(".question-feedback");
  const hint = card.querySelector(".question-hint");
  card.classList.toggle("is-correct", isCorrect);
  card.classList.toggle("is-wrong", !isCorrect);
  hint.hidden = isCorrect;

  const correctOption = Array.from(card.querySelectorAll('input[type="radio"]'))
    .find(input => input.value === expected);
  const correctLabel = correctOption ? correctOption.closest(".assessment-option") : null;
  if (correctLabel) {
    correctLabel.classList.add("is-correct");
    const selected = card.querySelector('input[type="radio"]:checked');
    if (selected && selected !== correctOption) {
      selected.closest(".assessment-option").classList.add("is-wrong");
    }
  }

  const textInput = card.querySelector('input[type="text"]');
  if (textInput) textInput.classList.add(isCorrect ? "is-correct" : "is-wrong");

  if (isCorrect) {
    feedback.textContent = "✓ إجابة صحيحة";
    feedback.className = "question-feedback feedback-ok";
    return;
  }

  const answerLabel = card.dataset.answerLabel || expected;
  feedback.textContent = `✗ إجابة غير صحيحة. الإجابة الصحيحة: ${correctLabel ? correctLabel.innerText.trim() : answerLabel}`;
  feedback.className = "question-feedback feedback-no";
}

quizForm.addEventListener("submit", event => {
  event.preventDefault();
  const cards = Array.from(quizForm.querySelectorAll(".assessment-question"));
  let score = 0;

  cards.forEach(card => {
    const isCorrect = isCorrectAnswer(card, selectedAnswer(card));
    if (isCorrect) score++;
    renderQuestionResult(card, isCorrect);
    card.querySelectorAll("input").forEach(input => { input.disabled = true; });
  });

  submitButton.disabled = true;
  resultScore.textContent = String(score);
  resultMessage.textContent = score === cards.length
    ? "أحسنت! أجبت عن جميع الأسئلة إجابة صحيحة."
    : "راجع الإجابات الصحيحة المظللة بالأخضر، ثم أعد المحاولة لتعزيز فهمك.";
  resultSummary.hidden = false;
  resultSummary.focus();
});

document.getElementById("retry-quiz").addEventListener("click", () => {
  window.location.reload();
});

const menu = document.getElementById("menu");
const menuOpen = document.getElementById("menu-open");
const menuClose = document.getElementById("menu-close");
const menuBackdrop = document.getElementById("menu-backdrop");
const menuMedia = window.matchMedia("(max-width: 768px)");
let mobileMenuOpen = false;
let menuScrollY = 0;

function setMenuOpen(open, returnFocus) {
  if (!menuMedia.matches) return;
  mobileMenuOpen = open;
  menu.classList.toggle("is-open", open);
  menu.inert = !open;
  menu.setAttribute("aria-hidden", String(!open));
  menuOpen.setAttribute("aria-expanded", String(open));
  menuBackdrop.hidden = !open;
  menuBackdrop.classList.toggle("is-visible", open);

  if (open) {
    menuScrollY = window.scrollY;
    document.body.style.top = `-${menuScrollY}px`;
    document.body.classList.add("menu-open");
    menuClose.focus();
  } else {
    document.body.classList.remove("menu-open");
    document.body.style.top = "";
    window.scrollTo(0, menuScrollY);
    if (returnFocus !== false) menuOpen.focus();
  }
}

function syncMenuMode() {
  if (menuMedia.matches) {
    menu.inert = !mobileMenuOpen;
    menu.setAttribute("aria-hidden", String(!mobileMenuOpen));
    menu.classList.toggle("is-open", mobileMenuOpen);
    menuBackdrop.hidden = !mobileMenuOpen;
    menuBackdrop.classList.toggle("is-visible", mobileMenuOpen);
    menuOpen.setAttribute("aria-expanded", String(mobileMenuOpen));
    return;
  }

  mobileMenuOpen = false;
  document.body.classList.remove("menu-open");
  document.body.style.top = "";
  menu.classList.remove("is-open");
  menu.inert = false;
  menu.removeAttribute("aria-hidden");
  menuBackdrop.hidden = true;
  menuBackdrop.classList.remove("is-visible");
  menuOpen.setAttribute("aria-expanded", "false");
}

menuOpen.addEventListener("click", () => setMenuOpen(true));
menuClose.addEventListener("click", () => setMenuOpen(false));
menuBackdrop.addEventListener("click", () => setMenuOpen(false));
document.querySelectorAll(".assessment-page .unit-toggle").forEach(toggle => {
  toggle.addEventListener("click", () => {
    const content = document.getElementById(toggle.getAttribute("aria-controls"));
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    content.hidden = expanded;
  });
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && mobileMenuOpen) setMenuOpen(false);
});
if (menuMedia.addEventListener) menuMedia.addEventListener("change", syncMenuMode);
else menuMedia.addListener(syncMenuMode);
syncMenuMode();
