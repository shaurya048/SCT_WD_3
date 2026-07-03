/**
 * AuraQuiz - Main Application Controller
 */

// Global Application State
const state = {
  currentScreen: 'home',
  quizzes: [], // All available quizzes (default + custom)
  activeQuiz: null,
  questions: [], // Filtered/limited questions for the current session
  currentQuestionIndex: 0,
  score: 0,
  correctCount: 0,
  answers: [], // Record of user responses: { questionId, userResponse, isCorrect, timeSpent }
  
  // Timer settings
  timerLimit: 15, // seconds per question (0 = no limit)
  timerValue: 0,
  timerInterval: null,
  questionStartTime: null,
  quizStartTime: null,
  quizEndTime: null,
  
  // Current question states
  selectedOptions: [], // For single/multi select
  submitted: false,
  customQuestionsCount: 0 // Counter for creator questions
};

// ==========================================
// Initialization & Screen Navigation
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  loadQuizzes();
  initEventListeners();
  setupInitialCreatorQuestion();
  renderLeaderboardCategories();
  
  // Set default theme to Dark
  if (!localStorage.getItem('aura-theme')) {
    localStorage.setItem('aura-theme', 'dark');
  }
  setTheme(localStorage.getItem('aura-theme'));
});

function loadQuizzes() {
  // 1. Get default quizzes from questions.js (global defaultQuizzes array)
  state.quizzes = [...defaultQuizzes];
  
  // 2. Load custom quizzes from LocalStorage
  const customQuizzes = JSON.parse(localStorage.getItem('auraz_custom_quizzes')) || [];
  state.quizzes = [...state.quizzes, ...customQuizzes];
  
  renderQuizGrid();
}

function navigateTo(screenId) {
  // Hide all screens
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.remove('active');
  });
  
  // Show target screen
  const targetScreen = document.getElementById(`${screenId}-screen`);
  if (targetScreen) {
    targetScreen.classList.add('active');
    state.currentScreen = screenId;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

// ==========================================
// Theme Management
// ==========================================
function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('aura-theme', theme);
}

// ==========================================
// Home Screen Controllers
// ==========================================
function renderQuizGrid() {
  const quizListContainer = document.getElementById('quiz-list');
  quizListContainer.innerHTML = '';
  
  state.quizzes.forEach(quiz => {
    const isCustom = quiz.id.startsWith('custom_');
    const card = document.createElement('div');
    card.className = 'quiz-card glass-panel';
    card.innerHTML = `
      ${isCustom ? '<span class="quiz-card-custom-badge">Custom</span>' : ''}
      <div class="quiz-card-icon">${quiz.icon || '📝'}</div>
      <h3>${quiz.title}</h3>
      <p>${quiz.description}</p>
      <div class="quiz-card-meta">
        <span class="quiz-card-badge">${quiz.category}</span>
        <span>${quiz.questions.length} Qs</span>
      </div>
    `;
    
    card.addEventListener('click', () => startQuizSession(quiz));
    quizListContainer.appendChild(card);
  });
}

function startQuizSession(quiz) {
  state.activeQuiz = quiz;
  
  // 1. Get Settings
  const difficulty = document.getElementById('select-difficulty').value;
  const timerSetting = parseInt(document.getElementById('select-timer').value);
  const limitSetting = parseInt(document.getElementById('select-limit').value);
  
  state.timerLimit = timerSetting;
  
  // 2. Filter Questions based on difficulty (if not "any")
  let filteredQuestions = [...quiz.questions];
  if (difficulty !== 'any' && !quiz.id.startsWith('custom_')) {
    // Note: custom quizzes don't have per-question difficulty by default, so we check default ones
    filteredQuestions = filteredQuestions.filter(q => !q.difficulty || q.difficulty === difficulty);
  }
  
  // If no questions match the difficulty, fallback to all questions
  if (filteredQuestions.length === 0) {
    filteredQuestions = [...quiz.questions];
  }
  
  // 3. Shuffle Questions
  filteredQuestions.sort(() => Math.random() - 0.5);
  
  // 4. Limit questions count
  if (limitSetting > 0 && filteredQuestions.length > limitSetting) {
    state.questions = filteredQuestions.slice(0, limitSetting);
  } else {
    state.questions = filteredQuestions;
  }
  
  if (state.questions.length === 0) {
    alert("This quiz doesn't have any questions matching your filters.");
    return;
  }
  
  // 5. Initialize gameplay variables
  state.currentQuestionIndex = 0;
  state.score = 0;
  state.correctCount = 0;
  state.answers = [];
  state.quizStartTime = new Date();
  
  // Update UI Elements
  document.getElementById('quiz-category-badge').innerText = quiz.category;
  document.getElementById('live-score-val').innerText = '0';
  
  // Transition to Quiz Screen
  navigateTo('quiz');
  loadQuestion(0);
}

// ==========================================
// Gameplay Mechanics
// ==========================================
function loadQuestion(index) {
  clearInterval(state.timerInterval);
  state.submitted = false;
  state.selectedOptions = [];
  state.currentQuestionIndex = index;
  
  const question = state.questions[index];
  
  // Update progress numbers
  document.getElementById('current-q-num').innerText = index + 1;
  document.getElementById('total-q-num').innerText = state.questions.length;
  
  // Update progress bar
  const pct = ((index) / state.questions.length) * 100;
  document.getElementById('progress-bar-fill').style.width = `${pct}%`;
  
  // Render Question Text
  document.getElementById('question-text').innerText = question.questionText;
  
  // Render Options depending on type
  renderOptions(question);
  
  // Hide feedback panel
  const feedbackPanel = document.getElementById('feedback-panel');
  feedbackPanel.classList.add('hidden');
  feedbackPanel.classList.remove('slide-down');
  
  // Reset Action button to Submit
  const actionBtn = document.getElementById('btn-action');
  actionBtn.innerText = 'Submit Answer';
  actionBtn.className = 'btn btn-primary btn-action';
  
  // Setup timer
  setupTimer();
}

function renderOptions(question) {
  const container = document.getElementById('options-container');
  container.innerHTML = '';
  
  if (question.type === 'single' || question.type === 'boolean') {
    question.options.forEach((option, idx) => {
      const charCode = String.fromCharCode(65 + idx); // A, B, C, D...
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.innerHTML = `
        <span class="option-marker">${charCode}</span>
        <span class="option-text">${escapeHtml(option)}</span>
      `;
      btn.addEventListener('click', () => selectOptionSingle(btn, option));
      container.appendChild(btn);
    });
  } 
  else if (question.type === 'multi') {
    question.options.forEach((option, idx) => {
      const charCode = String.fromCharCode(65 + idx);
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.innerHTML = `
        <span class="option-marker">${charCode}</span>
        <span class="option-text">${escapeHtml(option)}</span>
      `;
      btn.addEventListener('click', () => toggleOptionMulti(btn, option));
      container.appendChild(btn);
    });
  } 
  else if (question.type === 'blank') {
    const wrapper = document.createElement('div');
    wrapper.className = 'blank-input-wrapper';
    wrapper.innerHTML = `
      <input type="text" id="blank-answer" class="custom-input blank-input" placeholder="Type your answer here..." autocomplete="off">
    `;
    container.appendChild(wrapper);
    
    // Focus the text input
    setTimeout(() => {
      const input = document.getElementById('blank-answer');
      if (input) {
        input.focus();
        input.addEventListener('keypress', (e) => {
          if (e.key === 'Enter' && !state.submitted) {
            submitAnswer();
          }
        });
      }
    }, 100);
  }
}

function selectOptionSingle(buttonEl, optionValue) {
  if (state.submitted) return;
  
  // Clear other selections
  document.querySelectorAll('.option-btn').forEach(btn => {
    btn.classList.remove('selected');
  });
  
  buttonEl.classList.add('selected');
  state.selectedOptions = [optionValue];
}

function toggleOptionMulti(buttonEl, optionValue) {
  if (state.submitted) return;
  
  const index = state.selectedOptions.indexOf(optionValue);
  if (index > -1) {
    state.selectedOptions.splice(index, 1);
    buttonEl.classList.remove('selected');
  } else {
    state.selectedOptions.push(optionValue);
    buttonEl.classList.add('selected');
  }
}

// ==========================================
// Timer Logic
// ==========================================
function setupTimer() {
  const timerContainer = document.getElementById('timer-container');
  const timerProgress = document.getElementById('timer-progress');
  const timerText = document.getElementById('timer-text');
  
  state.questionStartTime = new Date();
  
  if (state.timerLimit === 0) {
    timerContainer.style.display = 'none';
    return;
  }
  
  timerContainer.style.display = 'flex';
  timerContainer.classList.remove('timer-urgent');
  
  state.timerValue = state.timerLimit;
  timerText.innerText = state.timerValue;
  
  // Reset circular dash
  timerProgress.style.strokeDasharray = '100, 100';
  
  state.timerInterval = setInterval(() => {
    state.timerValue--;
    timerText.innerText = state.timerValue;
    
    // Update SVG progress circle
    const percentage = (state.timerValue / state.timerLimit) * 100;
    timerProgress.style.strokeDasharray = `${percentage}, 100`;
    
    if (state.timerValue <= 5) {
      timerContainer.classList.add('timer-urgent');
    }
    
    if (state.timerValue <= 0) {
      clearInterval(state.timerInterval);
      handleTimeout();
    }
  }, 1000);
}

function handleTimeout() {
  state.submitted = true;
  
  const question = state.questions[state.currentQuestionIndex];
  const timeSpent = state.timerLimit;
  
  // Record answer as incorrect/empty
  state.answers.push({
    questionId: question.id,
    userResponse: question.type === 'multi' ? [] : '',
    isCorrect: false,
    timeSpent: timeSpent
  });
  
  showAnswerEvaluation(false, true); // (isCorrect = false, timeout = true)
}

// ==========================================
// Answer Submission & Evaluation
// ==========================================
function submitAnswer() {
  if (state.submitted) return;
  
  const question = state.questions[state.currentQuestionIndex];
  let userResponse;
  let isCorrect = false;
  
  // Stop timer
  clearInterval(state.timerInterval);
  
  const endTime = new Date();
  const timeSpent = state.timerLimit > 0 
    ? Math.min(state.timerLimit, Math.round((endTime - state.questionStartTime) / 1000))
    : Math.round((endTime - state.questionStartTime) / 1000);

  // 1. Gather response
  if (question.type === 'single' || question.type === 'boolean') {
    if (state.selectedOptions.length === 0) {
      alert("Please select an option before submitting!");
      setupTimer(); // resume timer
      return;
    }
    userResponse = state.selectedOptions[0];
    isCorrect = (userResponse === question.correctAnswer);
  } 
  else if (question.type === 'multi') {
    if (state.selectedOptions.length === 0) {
      alert("Please select at least one option!");
      setupTimer(); // resume timer
      return;
    }
    userResponse = [...state.selectedOptions];
    
    // Compare array elements
    const correctAnswers = question.correctAnswer;
    const hasAllCorrect = correctAnswers.every(ans => userResponse.includes(ans));
    const hasNoIncorrect = userResponse.every(ans => correctAnswers.includes(ans));
    isCorrect = (hasAllCorrect && hasNoIncorrect);
  } 
  else if (question.type === 'blank') {
    const inputVal = document.getElementById('blank-answer').value.trim();
    if (!inputVal) {
      alert("Please type your answer!");
      setupTimer(); // resume timer
      return;
    }
    userResponse = inputVal;
    
    // Perform case insensitive matching
    isCorrect = (userResponse.toLowerCase() === question.correctAnswer.toLowerCase());
  }
  
  state.submitted = true;
  
  // 2. Score Calculation
  let questionPoints = 0;
  if (isCorrect) {
    state.correctCount++;
    questionPoints = 20; // Base score
    
    // Speed bonus if timer active
    if (state.timerLimit > 0) {
      const speedRatio = (state.timerLimit - timeSpent) / state.timerLimit;
      const speedBonus = Math.round(speedRatio * 10); // max 10 points bonus
      questionPoints += speedBonus;
    }
    state.score += questionPoints;
    document.getElementById('live-score-val').innerText = state.score;
  }
  
  // 3. Record response
  state.answers.push({
    questionId: question.id,
    userResponse: userResponse,
    isCorrect: isCorrect,
    timeSpent: timeSpent,
    pointsGained: questionPoints
  });
  
  showAnswerEvaluation(isCorrect, false);
}

function showAnswerEvaluation(isCorrect, isTimeout = false) {
  const question = state.questions[state.currentQuestionIndex];
  const container = document.getElementById('options-container');
  const feedbackPanel = document.getElementById('feedback-panel');
  const feedbackIcon = document.getElementById('feedback-icon');
  const feedbackMsg = document.getElementById('feedback-message');
  const feedbackExpl = document.getElementById('feedback-explanation');
  
  // Disable option controls
  if (question.type === 'single' || question.type === 'multi' || question.type === 'boolean') {
    // Add success/danger classes to option buttons
    const buttons = container.querySelectorAll('.option-btn');
    buttons.forEach(btn => {
      const btnText = btn.querySelector('.option-text').innerText;
      
      const isSelected = question.type === 'multi'
        ? state.selectedOptions.includes(btnText)
        : state.selectedOptions[0] === btnText;
        
      const isOptionCorrect = question.type === 'multi'
        ? question.correctAnswer.includes(btnText)
        : question.correctAnswer === btnText;
      
      if (isOptionCorrect) {
        btn.classList.add('correct');
      } else if (isSelected && !isOptionCorrect) {
        btn.classList.add('incorrect');
      }
      
      // Disable hover events
      btn.style.pointerEvents = 'none';
    });
  } 
  else if (question.type === 'blank') {
    const input = document.getElementById('blank-answer');
    if (input) {
      input.disabled = true;
      if (isCorrect) {
        input.style.borderColor = 'var(--success)';
        input.style.backgroundColor = 'var(--success-glow)';
      } else {
        input.style.borderColor = 'var(--danger)';
        input.style.backgroundColor = 'var(--danger-glow)';
      }
    }
  }
  
  // Build feedback
  feedbackPanel.classList.remove('hidden');
  feedbackPanel.classList.add('slide-down');
  
  const statusDiv = feedbackPanel.querySelector('.feedback-status');
  statusDiv.className = 'feedback-status'; // reset
  
  if (isTimeout) {
    statusDiv.classList.add('incorrect');
    feedbackIcon.innerText = '⏰';
    feedbackMsg.innerText = 'Time\'s Up!';
  } else if (isCorrect) {
    statusDiv.classList.add('correct');
    feedbackIcon.innerText = '✅';
    const lastRecord = state.answers[state.answers.length - 1];
    feedbackMsg.innerText = `Correct! (+${lastRecord.pointsGained} pts)`;
  } else {
    statusDiv.classList.add('incorrect');
    feedbackIcon.innerText = '❌';
    feedbackMsg.innerText = 'Incorrect';
  }
  
  // Correct answer helper string for Blanks / Multi select
  let correctDisplayStr = '';
  if (!isCorrect) {
    if (question.type === 'blank') {
      correctDisplayStr = `Correct Answer: <strong>${escapeHtml(question.correctAnswer)}</strong><br><br>`;
    } else if (question.type === 'multi') {
      correctDisplayStr = `Correct Answers: <strong>${escapeHtml(question.correctAnswer.join(', '))}</strong><br><br>`;
    } else if (question.type === 'single' || question.type === 'boolean') {
      correctDisplayStr = `Correct Answer: <strong>${escapeHtml(question.correctAnswer)}</strong><br><br>`;
    }
  }
  
  feedbackExpl.innerHTML = `${correctDisplayStr}${question.explanation}`;
  
  // Update Action Button
  const actionBtn = document.getElementById('btn-action');
  const isLastQuestion = (state.currentQuestionIndex === state.questions.length - 1);
  
  if (isLastQuestion) {
    actionBtn.innerText = 'Finish Quiz';
    actionBtn.className = 'btn btn-primary btn-action';
  } else {
    actionBtn.innerText = 'Next Question';
    actionBtn.className = 'btn btn-primary btn-action';
  }
}

function handleNextStep() {
  if (!state.submitted) {
    // If not submitted, treat the button click as submit
    submitAnswer();
  } else {
    // If already evaluated, advance question index
    const isLastQuestion = (state.currentQuestionIndex === state.questions.length - 1);
    if (isLastQuestion) {
      endQuizSession();
    } else {
      loadQuestion(state.currentQuestionIndex + 1);
    }
  }
}

// ==========================================
// Results & Scoreboard
// ==========================================
function endQuizSession() {
  state.quizEndTime = new Date();
  clearInterval(state.timerInterval);
  
  // Calculate stats
  const totalQuestions = state.questions.length;
  const correct = state.correctCount;
  const accuracy = totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0;
  
  const totalSeconds = Math.round((state.quizEndTime - state.quizStartTime) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const timeDisplay = `${minutes}m ${seconds}s`;
  
  // Fill Results UI
  document.getElementById('results-quiz-name').innerText = state.activeQuiz.title;
  document.getElementById('res-score').innerText = state.score;
  document.getElementById('res-accuracy').innerText = `${accuracy}%`;
  document.getElementById('res-correct').innerText = `${correct} / ${totalQuestions}`;
  document.getElementById('res-time').innerText = timeDisplay;
  
  // Check if player already registered in leaderboard
  document.getElementById('leaderboard-name').value = localStorage.getItem('auraz_last_player_name') || '';
  document.getElementById('leaderboard-form-box').classList.remove('hidden');
  
  // Populate Detailed Review
  renderDetailedReview();
  
  // Navigate
  navigateTo('results');
}

function renderDetailedReview() {
  const container = document.getElementById('review-list-container');
  container.innerHTML = '';
  
  state.questions.forEach((q, idx) => {
    const record = state.answers[idx];
    const item = document.createElement('div');
    item.className = `review-item ${record.isCorrect ? 'item-correct' : 'item-incorrect'}`;
    
    // Format options display
    let userAnsStr = '';
    if (Array.isArray(record.userResponse)) {
      userAnsStr = record.userResponse.length > 0 ? record.userResponse.join(', ') : 'None';
    } else {
      userAnsStr = record.userResponse || 'No Answer (Timeout)';
    }
    
    let correctAnsStr = '';
    if (Array.isArray(q.correctAnswer)) {
      correctAnsStr = q.correctAnswer.join(', ');
    } else {
      correctAnsStr = q.correctAnswer;
    }
    
    item.innerHTML = `
      <div class="review-q-text">${idx + 1}. ${q.questionText}</div>
      <div class="review-answers">
        <span style="color: ${record.isCorrect ? 'var(--success)' : 'var(--danger)'}">
          <strong>Your Answer:</strong> ${escapeHtml(userAnsStr)} 
          (${record.isCorrect ? 'Correct' : 'Incorrect'})
        </span>
        ${!record.isCorrect ? `<span><strong>Correct Answer:</strong> ${escapeHtml(correctAnsStr)}</span>` : ''}
      </div>
      <div class="review-explanation">
        <strong>Explanation:</strong> ${q.explanation}
      </div>
    `;
    
    container.appendChild(item);
  });
}

function saveLeaderboardScore(e) {
  e.preventDefault();
  
  const nameInput = document.getElementById('leaderboard-name');
  const playerName = nameInput.value.trim();
  if (!playerName) return;
  
  // Save last player name for convenience
  localStorage.setItem('auraz_last_player_name', playerName);
  
  const scoreRecord = {
    name: playerName,
    score: state.score,
    accuracy: document.getElementById('res-accuracy').innerText,
    date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  };
  
  const storageKey = `auraz_leaderboard_${state.activeQuiz.id}`;
  const scores = JSON.parse(localStorage.getItem(storageKey)) || [];
  
  scores.push(scoreRecord);
  // Sort descending by score
  scores.sort((a, b) => b.score - a.score);
  
  // Keep top 10
  const topScores = scores.slice(0, 10);
  localStorage.setItem(storageKey, JSON.stringify(topScores));
  
  // Hide form, show leaderboard modal
  document.getElementById('leaderboard-form-box').classList.add('hidden');
  
  // Update Leaderboard overlay selection and open modal
  document.getElementById('leaderboard-filter').value = state.activeQuiz.id;
  openLeaderboardModal(state.activeQuiz.id);
}

// ==========================================
// Leaderboard Modal Control
// ==========================================
function renderLeaderboardCategories() {
  const select = document.getElementById('leaderboard-filter');
  select.innerHTML = '';
  
  state.quizzes.forEach(q => {
    const opt = document.createElement('option');
    opt.value = q.id;
    opt.innerText = q.title;
    select.appendChild(opt);
  });
}

function openLeaderboardModal(quizId = null) {
  const modal = document.getElementById('leaderboard-modal');
  
  // Fill category selection list again (in case custom quiz was added)
  renderLeaderboardCategories();
  
  // Pick active quiz or first available
  const activeId = quizId || (state.quizzes.length > 0 ? state.quizzes[0].id : '');
  document.getElementById('leaderboard-filter').value = activeId;
  
  loadLeaderboardTable(activeId);
  modal.classList.add('active');
}

function closeLeaderboardModal() {
  document.getElementById('leaderboard-modal').classList.remove('active');
}

function loadLeaderboardTable(quizId) {
  const tbody = document.getElementById('leaderboard-table-body');
  tbody.innerHTML = '';
  
  if (!quizId) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted)">No quiz selected.</td></tr>`;
    return;
  }
  
  const storageKey = `auraz_leaderboard_${quizId}`;
  const scores = JSON.parse(localStorage.getItem(storageKey)) || [];
  
  if (scores.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted)">No scores saved yet. Be the first!</td></tr>`;
    return;
  }
  
  scores.forEach((entry, idx) => {
    const row = document.createElement('tr');
    
    // Add gold, silver, bronze trophy for top 3
    let rankDisplay = idx + 1;
    if (idx === 0) rankDisplay = '🥇';
    else if (idx === 1) rankDisplay = '🥈';
    else if (idx === 2) rankDisplay = '🥉';
    
    row.innerHTML = `
      <td style="font-weight: 700; text-align: center;">${rankDisplay}</td>
      <td style="font-weight: 500;">${escapeHtml(entry.name)}</td>
      <td style="color: var(--accent); font-weight: 700;">${entry.score} <span style="font-size:0.75rem; font-weight:normal; color:var(--text-muted)">(${entry.accuracy})</span></td>
      <td style="font-size: 0.85rem; color: var(--text-muted);">${entry.date}</td>
    `;
    tbody.appendChild(row);
  });
}

function clearLeaderboardScores() {
  const quizId = document.getElementById('leaderboard-filter').value;
  if (!quizId) return;
  
  if (confirm("Are you sure you want to clear the high scores for this quiz?")) {
    localStorage.removeItem(`auraz_leaderboard_${quizId}`);
    loadLeaderboardTable(quizId);
  }
}

// ==========================================
// Quiz Creator Mechanics
// ==========================================
function setupInitialCreatorQuestion() {
  const container = document.getElementById('builder-questions-list');
  container.innerHTML = '';
  state.customQuestionsCount = 0;
  
  // Add first question field block automatically
  addCreatorQuestionField();
}

function addCreatorQuestionField() {
  state.customQuestionsCount++;
  const qIndex = state.customQuestionsCount;
  
  const container = document.getElementById('builder-questions-list');
  const card = document.createElement('div');
  card.className = 'builder-q-card';
  card.id = `builder-q-${qIndex}`;
  
  card.innerHTML = `
    <div class="builder-q-header">
      <span class="builder-q-title">Question #${qIndex}</span>
      ${qIndex > 1 ? `<button type="button" class="btn btn-remove-builder-q" onclick="removeCreatorQuestionField(${qIndex})">Remove</button>` : ''}
    </div>
    
    <div class="form-group">
      <label>Question Text</label>
      <input type="text" class="custom-input q-text-input" placeholder="e.g. What is the capital of France?" required>
    </div>

    <div class="form-group">
      <label>Question Type</label>
      <div class="custom-select-wrapper">
        <select class="custom-select q-type-select" onchange="handleCreatorQuestionTypeChange(${qIndex}, this.value)">
          <option value="single">Single Select (Multiple Choice)</option>
          <option value="multi">Multi Select (Checkboxes)</option>
          <option value="blank">Fill in the Blanks</option>
          <option value="boolean">True / False</option>
        </select>
      </div>
    </div>

    <!-- Dynamic Options & Answers Renders -->
    <div class="builder-options-container" id="options-box-${qIndex}">
      <!-- Default single choice template -->
      <h4>Configure Options</h4>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 8px;">Check the round button next to the correct answer.</p>
      
      <div class="builder-options-list" id="opts-list-${qIndex}">
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="0" checked>
          <input type="text" class="custom-input option-input" placeholder="Option 1" required>
        </div>
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="1">
          <input type="text" class="custom-input option-input" placeholder="Option 2" required>
        </div>
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="2">
          <input type="text" class="custom-input option-input" placeholder="Option 3">
          <button type="button" class="btn-remove-option" onclick="removeOptionRow(this)">&times;</button>
        </div>
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="3">
          <input type="text" class="custom-input option-input" placeholder="Option 4">
          <button type="button" class="btn-remove-option" onclick="removeOptionRow(this)">&times;</button>
        </div>
      </div>
      
      <button type="button" class="btn btn-secondary" style="margin-top: 10px; font-size: 0.8rem; padding: 6px 12px;" onclick="addOptionRow(${qIndex})">
        + Add Option
      </button>
    </div>

    <div class="form-group">
      <label>Explanation</label>
      <input type="text" class="custom-input q-explanation-input" placeholder="Why is this answer correct?" required>
    </div>
  `;
  
  container.appendChild(card);
}

function removeCreatorQuestionField(index) {
  const card = document.getElementById(`builder-q-${index}`);
  if (card) {
    card.remove();
    // Reindex remaining question headers
    const cards = document.querySelectorAll('.builder-q-card');
    state.customQuestionsCount = cards.length;
    
    cards.forEach((c, idx) => {
      const headerTitle = c.querySelector('.builder-q-title');
      headerTitle.innerText = `Question #${idx + 1}`;
    });
  }
}

function handleCreatorQuestionTypeChange(qIndex, type) {
  const box = document.getElementById(`options-box-${qIndex}`);
  box.innerHTML = '';
  
  if (type === 'single') {
    box.innerHTML = `
      <h4>Configure Options</h4>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 8px;">Check the round button next to the correct answer.</p>
      
      <div class="builder-options-list" id="opts-list-${qIndex}">
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="0" checked>
          <input type="text" class="custom-input option-input" placeholder="Option 1" required>
        </div>
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="1">
          <input type="text" class="custom-input option-input" placeholder="Option 2" required>
        </div>
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="2">
          <input type="text" class="custom-input option-input" placeholder="Option 3">
          <button type="button" class="btn-remove-option" onclick="removeOptionRow(this)">&times;</button>
        </div>
      </div>
      <button type="button" class="btn btn-secondary" style="margin-top: 10px; font-size: 0.8rem; padding: 6px 12px;" onclick="addOptionRow(${qIndex})">
        + Add Option
      </button>
    `;
  } 
  else if (type === 'multi') {
    box.innerHTML = `
      <h4>Configure Options</h4>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 8px;">Check the checkboxes next to ALL correct answers.</p>
      
      <div class="builder-options-list" id="opts-list-${qIndex}">
        <div class="builder-option-row">
          <input type="checkbox" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="0">
          <input type="text" class="custom-input option-input" placeholder="Option 1" required>
        </div>
        <div class="builder-option-row">
          <input type="checkbox" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="1">
          <input type="text" class="custom-input option-input" placeholder="Option 2" required>
        </div>
        <div class="builder-option-row">
          <input type="checkbox" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="2">
          <input type="text" class="custom-input option-input" placeholder="Option 3">
          <button type="button" class="btn-remove-option" onclick="removeOptionRow(this)">&times;</button>
        </div>
      </div>
      <button type="button" class="btn btn-secondary" style="margin-top: 10px; font-size: 0.8rem; padding: 6px 12px;" onclick="addOptionRow(${qIndex}, true)">
        + Add Option
      </button>
    `;
  } 
  else if (type === 'boolean') {
    box.innerHTML = `
      <h4>True / False Options</h4>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 8px;">Pick the correct boolean statement.</p>
      
      <div class="builder-options-list" id="opts-list-${qIndex}">
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="True" checked>
          <span style="font-weight: 500;">True</span>
        </div>
        <div class="builder-option-row">
          <input type="radio" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="False">
          <span style="font-weight: 500;">False</span>
        </div>
      </div>
    `;
  } 
  else if (type === 'blank') {
    box.innerHTML = `
      <h4>Blank Input Answer</h4>
      <div class="form-group">
        <label>Exact Correct Phrase / Word</label>
        <input type="text" class="custom-input option-input" placeholder="e.g. Einstein" required>
      </div>
    `;
  }
}

function addOptionRow(qIndex, isCheckbox = false) {
  const list = document.getElementById(`opts-list-${qIndex}`);
  const rowsCount = list.children.length;
  
  const row = document.createElement('div');
  row.className = 'builder-option-row';
  row.innerHTML = `
    <input type="${isCheckbox ? 'checkbox' : 'radio'}" name="correct-ans-${qIndex}" class="builder-option-radio-checkbox" value="${rowsCount}">
    <input type="text" class="custom-input option-input" placeholder="Option ${rowsCount + 1}" required>
    <button type="button" class="btn-remove-option" onclick="removeOptionRow(this)">&times;</button>
  `;
  list.appendChild(row);
}

function removeOptionRow(btnEl) {
  const row = btnEl.closest('.builder-option-row');
  const list = row.closest('.builder-options-list');
  row.remove();
  
  // Re-value input indexes
  const inputs = list.querySelectorAll('.builder-option-radio-checkbox');
  inputs.forEach((input, idx) => {
    input.value = idx;
  });
}

function handleSaveQuiz(e) {
  e.preventDefault();
  
  const title = document.getElementById('create-title').value.trim();
  const category = document.getElementById('create-category').value.trim();
  const icon = document.getElementById('create-icon').value.trim();
  const description = document.getElementById('create-desc').value.trim();
  
  const qCards = document.querySelectorAll('.builder-q-card');
  const compiledQuestions = [];
  
  let validationPassed = true;
  
  qCards.forEach((card, idx) => {
    const qText = card.querySelector('.q-text-input').value.trim();
    const qType = card.querySelector('.q-type-select').value;
    const qExpl = card.querySelector('.q-explanation-input').value.trim();
    
    const questionObj = {
      id: `cq_${Date.now()}_${idx}`,
      type: qType,
      questionText: qText,
      explanation: qExpl
    };
    
    if (qType === 'single') {
      const optInputs = card.querySelectorAll('.option-input');
      const options = [];
      optInputs.forEach(i => {
        if (i.value.trim()) options.push(i.value.trim());
      });
      
      const radioChecked = card.querySelector(`input[name="correct-ans-${idx+1}"]:checked`);
      if (!radioChecked) {
        alert(`Please select a correct answer option for Question #${idx+1}`);
        validationPassed = false;
        return;
      }
      
      const correctIdx = parseInt(radioChecked.value);
      
      if (options.length < 2) {
        alert(`Please supply at least 2 non-empty options for Question #${idx+1}`);
        validationPassed = false;
        return;
      }
      
      questionObj.options = options;
      questionObj.correctAnswer = options[correctIdx];
    } 
    else if (qType === 'multi') {
      const optInputs = card.querySelectorAll('.option-input');
      const options = [];
      optInputs.forEach(i => {
        if (i.value.trim()) options.push(i.value.trim());
      });
      
      const checkedBoxes = card.querySelectorAll(`input[name="correct-ans-${idx+1}"]:checked`);
      if (checkedBoxes.length === 0) {
        alert(`Please check at least one correct option for Multi-Select Question #${idx+1}`);
        validationPassed = false;
        return;
      }
      
      if (options.length < 2) {
        alert(`Please supply at least 2 non-empty options for Question #${idx+1}`);
        validationPassed = false;
        return;
      }
      
      const correctAnswers = [];
      checkedBoxes.forEach(box => {
        const optIdx = parseInt(box.value);
        correctAnswers.push(options[optIdx]);
      });
      
      questionObj.options = options;
      questionObj.correctAnswer = correctAnswers;
    } 
    else if (qType === 'boolean') {
      questionObj.options = ["True", "False"];
      const correctRadio = card.querySelector(`input[name="correct-ans-${idx+1}"]:checked`);
      questionObj.correctAnswer = correctRadio ? correctRadio.value : "True";
    } 
    else if (qType === 'blank') {
      const answerVal = card.querySelector('.option-input').value.trim();
      if (!answerVal) {
        alert(`Please provide the correct blank answer for Question #${idx+1}`);
        validationPassed = false;
        return;
      }
      questionObj.correctAnswer = answerVal;
    }
    
    compiledQuestions.push(questionObj);
  });
  
  if (!validationPassed) return;
  
  if (compiledQuestions.length === 0) {
    alert("Please build at least one question!");
    return;
  }
  
  // Save Quiz object
  const newQuiz = {
    id: `custom_${Date.now()}`,
    title: title,
    category: category,
    icon: icon,
    description: description,
    questions: compiledQuestions
  };
  
  const customQuizzes = JSON.parse(localStorage.getItem('auraz_custom_quizzes')) || [];
  customQuizzes.push(newQuiz);
  localStorage.setItem('auraz_custom_quizzes', JSON.stringify(customQuizzes));
  
  alert("Quiz published successfully! You can now select and play it.");
  
  // Reset creator form
  document.getElementById('quiz-creator-form').reset();
  setupInitialCreatorQuestion();
  
  // Reload and navigate home
  loadQuizzes();
  navigateTo('home');
}

// ==========================================
// Event Listeners Registration
// ==========================================
function initEventListeners() {
  // Navigation Logo click
  document.getElementById('header-logo').addEventListener('click', () => {
    navigateTo('home');
  });
  
  // Leaderboard toggle
  document.getElementById('btn-leaderboard').addEventListener('click', () => openLeaderboardModal());
  document.getElementById('btn-close-leaderboard').addEventListener('click', closeLeaderboardModal);
  document.getElementById('leaderboard-overlay').addEventListener('click', closeLeaderboardModal);
  
  document.getElementById('leaderboard-filter').addEventListener('change', (e) => {
    loadLeaderboardTable(e.target.value);
  });
  
  document.getElementById('btn-clear-leaderboard').addEventListener('click', clearLeaderboardScores);
  
  // Creator view transitions
  document.getElementById('btn-create-quiz').addEventListener('click', () => {
    navigateTo('creator');
  });
  
  document.getElementById('btn-cancel-creator').addEventListener('click', () => {
    if (confirm("Discard all fields?")) {
      navigateTo('home');
    }
  });
  
  document.getElementById('btn-add-builder-q').addEventListener('click', addCreatorQuestionField);
  document.getElementById('quiz-creator-form').addEventListener('submit', handleSaveQuiz);
  
  // Theme Toggle
  document.getElementById('theme-toggle').addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });
  
  // Quit gameplay
  document.getElementById('btn-quit').addEventListener('click', () => {
    if (confirm("Are you sure you want to quit the current quiz session? Your score won't be saved.")) {
      clearInterval(state.timerInterval);
      navigateTo('home');
    }
  });
  
  // Submit/Next Actions in Quiz Screen
  document.getElementById('btn-action').addEventListener('click', handleNextStep);
  
  // Results Screen Actions
  document.getElementById('btn-restart').addEventListener('click', () => {
    startQuizSession(state.activeQuiz);
  });
  
  document.getElementById('btn-go-home').addEventListener('click', () => {
    navigateTo('home');
  });
  
  document.getElementById('leaderboard-form').addEventListener('submit', saveLeaderboardScore);
}

// ==========================================
// Utilities
// ==========================================
function escapeHtml(unsafe) {
  if (typeof unsafe !== 'string') return unsafe;
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
