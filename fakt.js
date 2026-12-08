(function () {
  "use strict";

  const app = document.getElementById("app");
  const questionDefinitions = [
    { id: "qualified", text: "Ist die Person fachlich qualifiziert, über das Thema zu sprechen?" },
    { id: "documented", text: "Sind alle Informationen ausreichend belegt?" },
    { id: "neutral", text: "Ist die Quelle neutral und nicht politisch motiviert?" },
    { id: "languageNeutral", text: "Ist die Sprache neutral?" },
    { id: "upToDate", text: "Sind die Informationen noch aktuell?" },
    { id: "verifiable", text: "Ist die Quelle überprüfbar und stimmen die Angaben mit anderen Quellen überein?" }
  ];
  let sources = [];
  let remainingSources = [];
  let currentSource = null;
  let currentQuestion = null;
  let answered = false;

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

  function renderError(message) {
    app.innerHTML =
      '<section class="error-card"><p class="eyebrow">Ein Problem ist aufgetreten</p>' +
      '<h1>Quellen konnten nicht geladen werden</h1><p>' + escapeHtml(message) + '</p>' +
      '<p>Prüfe, ob jede Datei in <code>sources/</code> eine passende <code>.meta.json</code>-Datei hat, und lade die Seite neu.</p></section>';
  }

  function renderWelcome() {
    currentSource = null;
    currentQuestion = null;
    answered = false;
    app.innerHTML =
      '<section class="hero">' +
        '<div class="hero-copy"><p class="eyebrow"><span class="eyebrow-line"></span> Ein Quellencheck</p>' +
          '<h1>Fakt oder<br><em>Fälschung?</em></h1>' +
          '<p class="lead">Finde es heraus, indem du die Quellen analysierst.</p>' +
          '<p class="body-copy">Prüfe Herkunft, Belege und Aussagekraft. Zu jeder Quelle beantworten wir eine passende Frage und erklären dir danach die Hintergründe.</p>' +
          '<button class="primary-button" id="start-button" type="button">Start <span aria-hidden="true">→</span></button>' +
          '<p class="small-note">' + sources.length + ' Quelle' + (sources.length === 1 ? "" : "n") + ' bereit</p>' +
        '</div>' +
        '<aside class="hero-art" aria-hidden="true"><div class="stamp">FAKT<br><span>ODER</span><br>FÄLSCHUNG</div><div class="art-caption">PRÜFEN<br>HINTERFRAGEN<br>VERSTEHEN</div></aside>' +
      '</section>' +
      '<section class="method-strip"><span>01 / HINSEHEN</span><span>02 / HINTERFRAGEN</span><span>03 / EINORDNEN</span></section>';
    document.getElementById("start-button").addEventListener("click", showNextSource);
  }

  function showNextSource() {
    if (!remainingSources.length) remainingSources = shuffle(sources);
    currentSource = remainingSources.pop();
    const applicableQuestions = questionDefinitions.filter(function (question) {
      return currentSource.questionIds.includes(question.id);
    });
    if (!applicableQuestions.length) {
      renderError("Die Metadaten für „" + currentSource.name + "“ enthalten keine anwendbaren Fragen.");
      return;
    }
    currentQuestion = applicableQuestions[Math.floor(Math.random() * applicableQuestions.length)];
    answered = false;
    renderQuestion();
  }

  function shuffle(items) {
    const shuffled = items.slice();
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      const item = shuffled[index];
      shuffled[index] = shuffled[swapIndex];
      shuffled[swapIndex] = item;
    }
    return shuffled;
  }

  function renderMedia() {
    if (currentSource.type === "video") {
      return '<video class="source-media" src="' + escapeHtml(currentSource.src) + '" controls playsinline preload="metadata">Dein Browser kann dieses Video nicht wiedergeben.</video>';
    }
    return '<img class="source-media" src="' + escapeHtml(currentSource.src) + '" alt="Quelle: ' + escapeHtml(currentSource.metadata.title || currentSource.name) + '">';
  }

  function renderQuestion() {
    const questionNumber = sources.length - remainingSources.length;
    app.innerHTML =
      '<section class="quiz-view">' +
        '<div class="quiz-heading"><div><p class="eyebrow"><span class="eyebrow-line"></span> Quelle analysieren</p><h1>Fakt oder Fälschung?</h1></div><p class="question-count">QUELLE <strong>' + String(questionNumber).padStart(2, "0") + '</strong> <span>/ ' + String(sources.length).padStart(2, "0") + '</span></p></div>' +
        '<div class="progress-track"><span style="width:' + (questionNumber / sources.length * 100) + '%"></span></div>' +
        '<div class="source-layout"><figure class="source-frame">' + renderMedia() + '<figcaption><span>QUELLENMATERIAL</span><span>' + escapeHtml(currentSource.name) + '</span></figcaption></figure>' +
        '<section class="question-panel"><p class="question-kicker">DEINE EINSCHÄTZUNG</p><h2>' + escapeHtml(currentQuestion.text) + '</h2>' +
          '<div class="answer-buttons"><button class="answer-button" data-answer="0" type="button"><span>01</span>Nein</button><button class="answer-button" data-answer="1" type="button"><span>02</span>Ja</button></div>' +
          '<div id="feedback"></div>' +
        '</section></div>' +
      '</section>';

    app.querySelectorAll("[data-answer]").forEach(function (button) {
      button.addEventListener("click", function () {
        submitAnswer(Number(button.getAttribute("data-answer")));
      });
    });
  }

  function renderSourceDetails(metadata) {
    const details = [
      ["Herkunft", metadata.origin],
      ["Autor:in", metadata.author],
      ["Datum", metadata.date]
    ].filter(function (entry) {
      return typeof entry[1] === "string" && entry[1].trim().length > 0;
    });
    if (!details.length) return "";
    return '<dl class="source-details">' + details.map(function (entry) {
      return '<div><dt>' + entry[0] + '</dt><dd>' + escapeHtml(entry[1]) + '</dd></div>';
    }).join("") + '</dl>';
  }

  async function submitAnswer(answer) {
    if (answered) return;
    answered = true;
    app.querySelectorAll("[data-answer]").forEach(function (button) {
      button.disabled = true;
    });

    const feedback = document.getElementById("feedback");
    try {
      const response = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceId: currentSource.id,
          questionId: currentQuestion.id,
          answer: answer
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "HTTP " + response.status);

      const explanation = typeof result.explanation === "string" && result.explanation.trim()
        ? '<p class="explanation">' + escapeHtml(result.explanation) + '</p>'
        : "";
      const nextLabel = remainingSources.length
        ? "Nächste Quelle"
        : "Alle Quellen gesehen – erneut starten";

      app.querySelectorAll("[data-answer]").forEach(function (button) {
        const selected = Number(button.getAttribute("data-answer"));
        if (selected === result.expectedAnswer) button.classList.add("correct-answer");
        else if (selected === answer && !result.correct) button.classList.add("wrong-answer");
      });

      feedback.innerHTML =
        '<section class="feedback-card ' + (result.correct ? "is-correct" : "is-wrong") + '" role="status">' +
          '<p class="feedback-status">' + (result.correct ? "Richtig eingeschätzt" : "Leider falsch eingeschätzt") + '</p>' +
          explanation + renderSourceDetails(result.metadata) +
          '<button class="primary-button next-button" id="next-source" type="button">' + nextLabel + ' <span aria-hidden="true">→</span></button>' +
        '</section>';
      document.getElementById("next-source").addEventListener("click", function () {
        if (remainingSources.length) showNextSource();
        else {
          remainingSources = [];
          renderWelcome();
        }
      });
    } catch (error) {
      answered = false;
      app.querySelectorAll("[data-answer]").forEach(function (button) {
        button.disabled = false;
      });
      feedback.innerHTML = '<p class="api-error" role="alert">Antwort konnte nicht geprüft werden: ' + escapeHtml(error.message) + '</p>';
    }
  }

  async function initialize() {
    app.innerHTML = '<section class="error-card"><p class="eyebrow">Wird geladen</p><h1>Quellen werden gesucht …</h1></section>';
    try {
      const response = await fetch("/api/sources");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "HTTP " + response.status);
      if (!Array.isArray(result)) throw new Error("Die Quellenliste hat ein ungültiges Format.");
      sources = result;
      if (!sources.length) {
        renderError("Im Ordner „sources/“ wurden keine Quellen mit passenden Metadaten gefunden.");
        return;
      }
      renderWelcome();
    } catch (error) {
      renderError(error.message);
    }
  }

  initialize();
}());
