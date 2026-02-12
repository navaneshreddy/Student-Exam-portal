// script.js

// Sample questions data (expand with real questions)
const sections = {
    A: { // HTML
        name: 'HTML',
        timeLimit: 300, // 5 minutes in seconds
        questions: [
            {
                id: 1,
                question: 'What does HTML stand for?',
                options: ['Hyper Text Markup Language', 'High Text Markup Language', 'Hyper Tabular Markup Language', 'None of these'],
                correctAnswer: 0,
                status: 'notVisited',
                selectedOption: null
            },
            // Add more questions (aim for 5-10 per section)
            {
                id: 2,
                question: 'Which tag is used for the largest heading?',
                options: ['<h3>', '<h1>', '<h2>', '<h6>'],
                correctAnswer: 1,
                status: 'notVisited',
                selectedOption: null
            }
        ]
    },
    B: { // CSS
        name: 'CSS',
        timeLimit: 300,
        questions: [
            {
                id: 1,
                question: 'What does CSS stand for?',
                options: ['Creative Style Sheets', 'Cascading Style Sheets', 'Computer Style Sheets', 'Colorful Style Sheets'],
                correctAnswer: 1,
                status: 'notVisited',
                selectedOption: null
            },
            // Add more
        ]
    },
    C: { // JavaScript
        name: 'JavaScript',
        timeLimit: 300,
        questions: [
            {
                id: 1,
                question: 'Which keyword is used to declare a variable in JS?',
                options: ['var', 'let', 'const', 'All of the above'],
                correctAnswer: 3,
                status: 'notVisited',
                selectedOption: null
            },
            // Add more
        ]
    }
};

let currentSection = 'A';
let currentQuestionIndex = 0;
let timerInterval;
let timeLeft;
let warningCount = 0;
let startTime = Date.now();
let leaderboard = JSON.parse(localStorage.getItem('leaderboard')) || [];
let autoSaveInterval;

// Load from localStorage if available
function loadExamState() {
    const savedState = JSON.parse(localStorage.getItem('examState'));
    if (savedState) {
        sections = savedState.sections;
        currentSection = savedState.currentSection;
        currentQuestionIndex = savedState.currentQuestionIndex;
        timeLeft = savedState.timeLeft;
        warningCount = savedState.warningCount;
        startTime = savedState.startTime;
    } else {
        resetTimers();
    }
}

function resetTimers() {
    Object.keys(sections).forEach(sec => {
        sections[sec].remainingTime = sections[sec].timeLimit;
    });
    timeLeft = sections[currentSection].remainingTime;
}

function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeLeft--;
        sections[currentSection].remainingTime = timeLeft;
        updateTimerDisplay();
        if (timeLeft <= 60 && timeLeft > 10) {
            document.getElementById('timer-display').classList.add('warning');
        } else if (timeLeft <= 10) {
            document.getElementById('timer-display').classList.add('danger');
            document.getElementById('timer-sound').play();
        }
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            submitExam();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    document.getElementById('timer-display').textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

function renderQuestion() {
    const question = sections[currentSection].questions[currentQuestionIndex];
    if (question.status === 'notVisited') {
        question.status = 'notAnswered';
    }
    document.getElementById('question-text').textContent = question.question;
    const optionsContainer = document.getElementById('options-container');
    optionsContainer.innerHTML = '';
    question.options.forEach((opt, idx) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'option';
        input.value = idx;
        input.checked = question.selectedOption === idx;
        input.addEventListener('change', () => {
            question.selectedOption = idx;
            question.status = question.status === 'markedReview' ? 'answeredMarked' : 'answered';
            updatePalette();
            saveState();
        });
        const span = document.createElement('span');
        span.textContent = opt;
        label.appendChild(input);
        label.appendChild(span);
        optionsContainer.appendChild(label);
    });
    updatePalette();
    updateProgress();
    document.getElementById('current-section').textContent = currentSection;
}

function updatePalette() {
    const palette = document.getElementById('palette-buttons');
    palette.innerHTML = '';
    sections[currentSection].questions.forEach((q, idx) => {
        const btn = document.createElement('button');
        btn.textContent = idx + 1;
        btn.classList.add(getStatusClass(q.status));
        btn.addEventListener('click', () => {
            currentQuestionIndex = idx;
            renderQuestion();
        });
        palette.appendChild(btn);
    });
}

function getStatusClass(status) {
    switch (status) {
        case 'notVisited': return 'not-visited';
        case 'notAnswered': return 'not-answered';
        case 'answered': return 'answered';
        case 'markedReview': return 'marked-review';
        case 'answeredMarked': return 'answered-marked';
        default: return 'not-visited';
    }
}

function updateProgress() {
    const total = sections[currentSection].questions.length;
    const completed = sections[currentSection].questions.filter(q => q.selectedOption !== null).length;
    const percent = (completed / total) * 100;
    document.getElementById('progress-fill').style.width = `${percent}%`;
    document.getElementById('progress-text').textContent = `${Math.round(percent)}% Completed`;
}

function saveState() {
    const state = {
        sections,
        currentSection,
        currentQuestionIndex,
        timeLeft,
        warningCount,
        startTime
    };
    localStorage.setItem('examState', JSON.stringify(state));
}

function submitExam() {
    clearInterval(timerInterval);
    clearInterval(autoSaveInterval);
    document.querySelector('main').style.display = 'none';
    document.querySelector('footer').style.display = 'none';
    document.querySelector('header').style.display = 'none';
    const resultPage = document.getElementById('result-page');
    resultPage.style.display = 'block';

    let totalScore = 0;
    let totalQuestions = 0;
    let correct = 0;
    let sectionPerformance = '';

    Object.keys(sections).forEach(sec => {
        const secQuestions = sections[sec].questions;
        totalQuestions += secQuestions.length;
        let secCorrect = 0;
        secQuestions.forEach(q => {
            if (q.selectedOption === q.correctAnswer) {
                totalScore++;
                correct++;
                secCorrect++;
            }
        });
        sectionPerformance += `<p>Section ${sec}: ${secCorrect}/${secQuestions.length}</p>`;
    });

    const accuracy = (correct / totalQuestions) * 100;
    const timeTaken = Math.floor((Date.now() - startTime) / 1000 / 60); // in minutes

    document.getElementById('total-score').textContent = totalScore;
    document.getElementById('accuracy').textContent = accuracy.toFixed(2);
    document.getElementById('time-taken').textContent = `${timeTaken} minutes`;
    document.getElementById('section-performance').innerHTML = sectionPerformance;

    // Simple pie chart with CSS
    const pie = document.getElementById('pie-chart');
    pie.style.background = `conic-gradient(green 0% ${accuracy}%, red ${accuracy}% 100%)`;

    // Leaderboard
    const username = prompt('Enter your username for leaderboard:') || 'Guest';
    const entry = { username, score: totalScore, date: new Date().toLocaleString() };
    leaderboard.push(entry);
    leaderboard.sort((a, b) => b.score - a.score);
    localStorage.setItem('leaderboard', JSON.stringify(leaderboard));

    const tbody = document.querySelector('#leaderboard-table tbody');
    tbody.innerHTML = '';
    leaderboard.forEach((entry, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${idx + 1}</td><td>${entry.username}</td><td>${entry.score}</td><td>${entry.date}</td>`;
        tbody.appendChild(tr);
    });

    localStorage.removeItem('examState');
}

document.getElementById('prev-btn').addEventListener('click', () => {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        renderQuestion();
    }
});

document.getElementById('next-btn').addEventListener('click', () => {
    if (currentQuestionIndex < sections[currentSection].questions.length - 1) {
        currentQuestionIndex++;
        renderQuestion();
    } else {
        // Switch section if possible
        const secKeys = Object.keys(sections);
        const nextSecIndex = secKeys.indexOf(currentSection) + 1;
        if (nextSecIndex < secKeys.length) {
            currentSection = secKeys[nextSecIndex];
            currentQuestionIndex = 0;
            timeLeft = sections[currentSection].remainingTime;
            startTimer();
            renderQuestion();
        }
    }
});

document.getElementById('mark-review-btn').addEventListener('click', () => {
    const question = sections[currentSection].questions[currentQuestionIndex];
    if (question.status === 'answered') {
        question.status = 'answeredMarked';
    } else if (question.status === 'notAnswered') {
        question.status = 'markedReview';
    } else if (question.status === 'markedReview') {
        question.status = 'notAnswered';
    } else if (question.status === 'answeredMarked') {
        question.status = 'answered';
    }
    updatePalette();
    saveState();
});

document.getElementById('submit-btn').addEventListener('click', () => {
    document.getElementById('modal').style.display = 'flex';
});

document.getElementById('confirm-submit').addEventListener('click', () => {
    document.getElementById('modal').style.display = 'none';
    submitExam();
});

document.getElementById('cancel-submit').addEventListener('click', () => {
    document.getElementById('modal').style.display = 'none';
});

document.getElementById('toggle-theme').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
});

document.getElementById('fullscreen-btn').addEventListener('click', () => {
    if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen();
    }
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        warningCount++;
        document.getElementById('warning-count').textContent = warningCount;
        document.getElementById('warning-message').style.display = 'block';
    }
});

// Disable right-click
document.addEventListener('contextmenu', e => e.preventDefault());

document.getElementById('restart-btn').addEventListener('click', () => {
    location.reload();
});

// Auto-save every 5 seconds
autoSaveInterval = setInterval(saveState, 5000);

// Initialize
loadExamState();
startTimer();
renderQuestion();

// Extra features: Randomized options (implement in real questions by shuffling array)
// Sound effect already in timer
// Review page: For simplicity, skipped but can add before submit