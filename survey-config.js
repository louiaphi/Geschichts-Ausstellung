// Images are discovered automatically from pictures/. Update the answer labels
// and emotional multipliers when the survey choices and scoring are decided.
window.SURVEY_CONFIG = {
  imagesPerParticipant: 5,
  answers: [
    { label: "macht mich wütend", emotionalMultiplier: 1 },
    { label: "lässt mich kalt", emotionalMultiplier: 0 },
    { label: "kann ich mich mit identifizieren", emotionalMultiplier: 0.4 },
    { label: "finde ich abstossend", emotionalMultiplier: 0.9 },
    { label: "finde ich lustig", emotionalMultiplier: 0.9 },
    { label: "bringt mich zum nachdenken", emotionalMultiplier: 0.3 }
  ]
};
