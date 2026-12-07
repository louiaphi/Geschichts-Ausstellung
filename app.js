(function () {
  "use strict";

  const config = window.SURVEY_CONFIG;
  const storageKey = "image-response-study-sessions-v1";
  const app = document.getElementById("app");
  const restartButton = document.getElementById("restart-button");
  const finishButton = document.getElementById("finish-button");
  const brandHome = document.getElementById("brand-home");
  let imagePool = [];
  let images = [];
  let currentIndex = 0;
  let answers = [];
  let seenIds = [];
  let screen = "welcome";
  let activeSessionId = null;
  let storageError = "";

  function validConfig() {
    return config &&
      Number.isInteger(config.imagesPerParticipant) &&
      config.imagesPerParticipant > 0 &&
      Array.isArray(config.answers) &&
      config.answers.length === 6 &&
      config.answers.every(function (answer) {
        return answer && typeof answer.label === "string" &&
          (answer.emotionalMultiplier === null ||
            (typeof answer.emotionalMultiplier === "number" &&
              Number.isFinite(answer.emotionalMultiplier) &&
              answer.emotionalMultiplier >= 0));
      });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[character];
    });
  }

  function readSessions() {
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) return [];
      const sessions = JSON.parse(stored);
      if (!Array.isArray(sessions)) {
        throw new Error("Saved survey data is not in the expected format.");
      }
      return sessions;
    } catch (error) {
      storageError = "Saved response data could not be read: " + error.message;
      return [];
    }
  }

  function saveSession() {
    if (!activeSessionId || seenIds.length === 0) return;
    const sessions = readSessions().filter(function (session) {
      return session.id !== activeSessionId;
    });
    sessions.push({
      id: activeSessionId,
      completedAt: new Date().toISOString(),
      seenIds: seenIds.slice(),
      answers: answers.slice()
    });
    try {
      localStorage.setItem(storageKey, JSON.stringify(sessions));
    } catch (error) {
      storageError = "Your answers could not be saved in this browser: " + error.message;
    }
  }

  function showStorageError() {
    if (!storageError) return "";
    return '<p class="storage-warning" role="alert">' + escapeHtml(storageError) + "</p>";
  }

  function renderWelcome() {
    document.querySelector(".topbar").classList.remove("results-mode");
    finishButton.hidden = true;
    const availableImages = imagePool;
    const canStart = availableImages.length >= config.imagesPerParticipant;
    const sourceNote = availableImages.length
      ? '<p class="small-note">' + availableImages.length + ' pictures found in <code>pictures/</code>. Each participant sees ' +
        config.imagesPerParticipant + ' in random order.' +
        (canStart ? "" : ' Add at least ' + (config.imagesPerParticipant - availableImages.length) + ' more or lower <code>imagesPerParticipant</code> in <code>survey-config.js</code>.') + '</p>'
      : '<p class="small-note">No supported image files were found in <code>pictures/</code>. Add images there, then refresh this page.</p>';

    app.innerHTML =
      '<section class="intro-grid">' +
        '<div class="intro-copy">' +
          '<p class="eyebrow"><span class="eyebrow-line"></span> Eine Studie zur visuellen Wahrnehmung</p>' +
          '<h1>Schau genauer hin.<br><em>Vertraue deiner</em><br>ersten Reaktion.</h1>' +
          '<p class="intro-description">View a series of images and choose the response that feels right. There are no right or wrong answers.</p>' +
          '<div class="intro-actions">' +
            '<button class="primary-button" id="start-button" type="button"' + (canStart ? "" : " disabled") + '>Begin the study <span aria-hidden="true">→</span></button>' +
          '</div>' +
          sourceNote +
        '</div>' +
        '<aside class="intro-aside">' +
          '<div class="orbit-art" aria-hidden="true"><span class="orbit-ring orbit-ring-one"></span><span class="orbit-ring orbit-ring-two"></span><span class="orbit-dot"></span><span class="orbit-cross">+</span><span class="orbit-caption">IMAGE<br>NO. 001</span></div>' +
          '<div class="study-facts"><div><span class="fact-number">06</span><span class="fact-label">possible responses</span></div><div><span class="fact-number">' + String(config.imagesPerParticipant).padStart(2, "0") + '</span><span class="fact-label">images per participant</span></div></div>' +
        '</aside>' +
      '</section>' +
      '<section class="privacy-strip"><span class="privacy-icon" aria-hidden="true">◉</span><p><strong>Private by design.</strong> Responses and group statistics are saved only in this browser on this device. They are not shared across browsers or devices.</p></section>' +
      showStorageError();

    const startButton = document.getElementById("start-button");
    if (startButton) startButton.addEventListener("click", startSurvey);
  }

  function startSurvey() {
    if (imagePool.length < config.imagesPerParticipant) return;
    images = shuffleImages(imagePool).slice(0, config.imagesPerParticipant);
    currentIndex = 0;
    answers = [];
    seenIds = [];
    activeSessionId = createSessionId();
    screen = "survey";
    markCurrentImageSeen();
    renderSurvey();
  }

  function shuffleImages(sourceImages) {
    const shuffled = sourceImages.slice();
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      const image = shuffled[index];
      shuffled[index] = shuffled[swapIndex];
      shuffled[swapIndex] = image;
    }
    return shuffled;
  }

  function createSessionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "session-" + Date.now() + "-" + Math.random().toString(36).slice(2);
  }

  function markCurrentImageSeen() {
    const image = images[currentIndex];
    if (image && !seenIds.includes(image.id)) seenIds.push(image.id);
  }

  function renderSurvey() {
    document.querySelector(".topbar").classList.remove("results-mode");
    finishButton.hidden = false;
    const image = images[currentIndex];
    if (!image) {
      completeSurvey();
      return;
    }
    const progress = currentIndex + 1;
    const progressPercent = (progress / images.length) * 100;
    const options = config.answers.map(function (answer, index) {
      return '<button class="answer-option" type="button" data-answer="' + index + '">' +
        '<span class="answer-number">' + String(index + 1).padStart(2, "0") + '</span>' +
        '<span class="answer-label">' + escapeHtml(answer.label) + '</span>' +
        '<span class="answer-arrow" aria-hidden="true">↗</span>' +
      '</button>';
    }).join("");

    app.innerHTML =
      '<section class="survey-view">' +
        '<div class="survey-heading"><div><p class="eyebrow"><span class="eyebrow-line"></span> Dein erster Eindruck</p><h1>Was siehst du?</h1></div><p class="question-count">BILD <strong>' + String(progress).padStart(2, "0") + '</strong> <span>/ ' + String(images.length).padStart(2, "0") + '</span></p></div>' +
        '<div class="progress-track" aria-label="Fortschritt: Bild ' + progress + ' von ' + images.length + '"><span style="width:' + progressPercent + '%"></span></div>' +
        '<div class="question-layout">' +
          '<figure class="image-frame"><img src="' + escapeHtml(image.src) + '" alt="' + escapeHtml(image.alt) + '"><figcaption><span>FIG. ' + String(progress).padStart(2, "0") + '</span><span>' + escapeHtml(image.name) + '</span></figcaption></figure>' +
          '<div class="answer-panel"><p class="answer-instruction">Choose one response</p><div class="answer-list">' + options + '</div><p class="answer-footnote">Go with your immediate reaction. You can end the study at any time.</p></div>' +
        '</div>' +
      '</section>' + showStorageError();

    app.querySelectorAll("[data-answer]").forEach(function (button) {
      button.addEventListener("click", function () {
        selectAnswer(Number(button.getAttribute("data-answer")));
      });
    });
  }

  function selectAnswer(answerIndex) {
    answers.push({
      imageId: images[currentIndex].id,
      answerIndex: answerIndex
    });
    currentIndex += 1;
    if (currentIndex >= images.length) {
      completeSurvey();
      return;
    }
    markCurrentImageSeen();
    renderSurvey();
  }

  function completeSurvey() {
    saveSession();
    screen = "results";
    finishButton.hidden = true;
    renderResults();
  }

  function finishEarly() {
    saveSession();
    screen = "results";
    finishButton.hidden = true;
    renderResults();
  }

  function imageStats(image) {
    const sessions = readSessions();
    const countByAnswer = config.answers.map(function () { return 0; });
    let responseCount = 0;
    let multiplierTotal = 0;
    let scoredResponseCount = 0;

    sessions.forEach(function (session) {
      (session.answers || []).forEach(function (response) {
        if (response.imageId !== image.id || !Number.isInteger(response.answerIndex)) return;
        if (response.answerIndex < 0 || response.answerIndex >= config.answers.length) return;
        countByAnswer[response.answerIndex] += 1;
        responseCount += 1;
        const multiplier = config.answers[response.answerIndex].emotionalMultiplier;
        if (typeof multiplier === "number" && Number.isFinite(multiplier)) {
          multiplierTotal += multiplier;
          scoredResponseCount += 1;
        }
      });
    });

    return {
      seenCount: sessions.filter(function (session) {
        return (session.seenIds || []).includes(image.id);
      }).length,
      countByAnswer: countByAnswer,
      responseCount: responseCount,
      emotionalScore: emotionalScore(multiplierTotal, scoredResponseCount)
    };
  }

  function emotionalScore(total, count) {
    const configuredMultipliers = config.answers.map(function (answer) {
      return answer.emotionalMultiplier;
    }).filter(function (multiplier) {
      return typeof multiplier === "number" && Number.isFinite(multiplier);
    });
    if (!count || configuredMultipliers.length !== config.answers.length) return null;
    const maxMultiplier = Math.max.apply(null, configuredMultipliers);
    if (maxMultiplier <= 0) return null;
    return Math.round((total / count / maxMultiplier) * 100);
  }

  function calculateOutlierScore() {
    const otherSessions = readSessions().filter(function (session) {
      return session.id !== activeSessionId;
    });
    const responseScores = answers.map(function (response) {
      const peerAnswers = [];
      otherSessions.forEach(function (session) {
        (session.answers || []).forEach(function (peerResponse) {
          if (peerResponse.imageId === response.imageId) peerAnswers.push(peerResponse.answerIndex);
        });
      });
      if (!peerAnswers.length) return null;
      const sameAnswerCount = peerAnswers.filter(function (answerIndex) {
        return answerIndex === response.answerIndex;
      }).length;
      return 1 - (sameAnswerCount / peerAnswers.length);
    }).filter(function (score) {
      return score !== null;
    });
    if (!responseScores.length) return null;
    const average = responseScores.reduce(function (total, score) {
      return total + score;
    }, 0) / responseScores.length;
    return {
      score: Math.round(average * 100),
      comparedImages: responseScores.length,
      peerCount: otherSessions.length
    };
  }

  function renderResults() {
    document.querySelector(".topbar").classList.add("results-mode");
    const outlier = calculateOutlierScore();
    const imageCards = images.filter(function (image) {
      return seenIds.includes(image.id);
    }).map(function (image) {
      const stats = imageStats(image);
      const distribution = config.answers.map(function (answer, index) {
        const count = stats.countByAnswer[index];
        const percentage = stats.responseCount ? (count / stats.responseCount) * 100 : 0;
        return '<div class="distribution-row"><div class="distribution-label"><span>' + escapeHtml(answer.label) + '</span><strong>' + count + '</strong></div><div class="distribution-track"><span style="width:' + percentage + '%"></span></div></div>';
      }).join("");
      const scoreText = stats.emotionalScore === null
        ? '<span class="score-unavailable">Set all six multipliers in survey-config.js</span>'
        : '<span class="emotion-number">' + stats.emotionalScore + '<small>/100</small></span>';
      return '<article class="result-card">' +
        '<div class="result-image"><img src="' + escapeHtml(image.src) + '" alt="' + escapeHtml(image.alt) + '"><span class="image-index">FIG. ' + String(images.indexOf(image) + 1).padStart(2, "0") + '</span></div>' +
        '<div class="result-content"><div class="result-title"><div><p class="eyebrow">BILDREAKTION</p><h3>Bild ' + String(images.indexOf(image) + 1).padStart(2, "0") + '</h3><p class="result-filename">' + escapeHtml(image.name) + '</p></div><div class="seen-stat"><strong>' + stats.seenCount + '</strong><span>' + (stats.seenCount === 1 ? "person" : "people") + ' saw<br>this image</span></div></div>' +
        '<div class="distribution">' + distribution + '</div>' +
        '<div class="emotion-score"><span>Emotional response</span>' + scoreText + '</div>' +
        '</div></article>';
    }).join("");

    const scoreMarkup = outlier
      ? '<div class="score-number">' + outlier.score + '<span>/100</span></div><p class="score-caption">ABWEICHUNGSWERT</p><p class="score-explainer">Deine Antworten wichen im Durchschnitt um <strong>' + outlier.score + '%</strong> von den häufigsten Antworten bei ' + outlier.comparedImages + ' bereits ausgewerteten Bild' + (outlier.comparedImages === 1 ? "" : "ern") + ' ab.</p>'
      : '<div class="score-number score-pending">—<span>/100</span></div><p class="score-caption">ABWEICHUNGSWERT</p><p class="score-explainer">Es gibt noch nicht genügend frühere Antworten zum Vergleichen. Der Wert wird angezeigt, sobald jemand anderes dieselben Bilder bewertet hat.</p>';

    app.innerHTML =
      '<section class="results-view"><p class="eyebrow"><span class="eyebrow-line"></span> Studie abgeschlossen</p><div class="results-heading"><div><h1>Deine Reaktion,<br><em>im Vergleich.</em></h1><p class="intro-description">Hier siehst du, wie deine ersten Eindrücke im Vergleich zu den Antworten in diesem Browser ausfallen.</p></div><div class="outlier-card">' + scoreMarkup + '</div></div>' +
      '<div class="results-divider"><span>DEINE BILDER</span><span>' + String(seenIds.length).padStart(2, "0") + ' ANGEZEIGT</span></div>' +
      (imageCards ? '<div class="result-list">' + imageCards + '</div>' : '<div class="empty-results"><p>No images were shown in this study.</p></div>') +
      '<p class="results-note">Statistics include responses saved on this browser and device only. The emotional score is the average configured multiplier, scaled to 100.</p>' +
      showStorageError() +
      '</section>';
  }

  function restart() {
    if (screen === "survey" && answers.length > 0) {
      const shouldRestart = window.confirm("Restart this study? Your current answers will be discarded.");
      if (!shouldRestart) return;
    }
    if (screen === "survey" && answers.length === 0 && seenIds.length > 0) {
      const shouldRestart = window.confirm("Restart this study? The image already shown will be recorded as seen.");
      if (!shouldRestart) return;
      saveSession();
    }
    currentIndex = 0;
    answers = [];
    seenIds = [];
    activeSessionId = null;
    screen = "welcome";
    renderWelcome();
  }

  async function initialize() {
    if (!validConfig()) {
      app.innerHTML = '<section class="config-error"><p class="eyebrow">Konfiguration erforderlich</p><h1>survey-config.js prüfen</h1><p>Die Studie benötigt genau sechs Antwortmöglichkeiten. Jede Antwort braucht eine Bezeichnung und einen emotionalen Multiplikator, der eine nicht negative Zahl oder <code>null</code> ist.</p></section>';
      return;
    }
    app.innerHTML = '<section class="config-error"><p class="eyebrow">Studie wird geladen</p><h1>Bilder werden gesucht …</h1><p>Bilddateien im Ordner „pictures“ werden eingelesen.</p></section>';
    try {
      const response = await fetch("/api/images");
      if (!response.ok) {
        throw new Error("Image list request returned HTTP " + response.status + ".");
      }
      const discoveredImages = await response.json();
      if (!Array.isArray(discoveredImages) || discoveredImages.some(function (image) {
        return !image || typeof image.id !== "string" || typeof image.src !== "string" ||
          typeof image.name !== "string" || typeof image.alt !== "string";
      })) {
        throw new Error("The image service returned an invalid image list.");
      }
      imagePool = discoveredImages;
      images = imagePool.slice();
      renderWelcome();
    } catch (error) {
      app.innerHTML = '<section class="config-error"><p class="eyebrow">Bilder konnten nicht geladen werden</p><h1>Studienserver starten</h1><p>Starte <code>./run</code> im App1-Ordner und öffne anschließend <code>http://127.0.0.1:8000</code>. Details: ' + escapeHtml(error.message) + '</p></section>';
    }
  }

  restartButton.addEventListener("click", restart);
  finishButton.addEventListener("click", finishEarly);
  brandHome.addEventListener("click", function (event) {
    event.preventDefault();
    if (screen === "survey") restart();
    else renderWelcome();
  });

  initialize();
}());
