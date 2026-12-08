# Quellen und Metadaten

Lege Bild- oder Videodateien direkt in diesen Ordner. Zu jeder Quelldatei
gehört eine Metadatendatei mit dem vollständigen Quellnamen und dem Suffix
`.meta.json`: `plakat.jpg` → `plakat.jpg.meta.json`, `clip.mp4` →
`clip.mp4.meta.json`.

Die Metadaten enthalten Herkunft, Autor:in, Datum und die Beurteilung zu jeder
Frage. `answer` ist `0` für Nein, `1` für Ja und `-1`, wenn die Frage für diese
Quelle nicht gestellt werden soll. `explanation` ist optional; leere oder
fehlende Erklärungen werden nicht angezeigt. Das `beispiel.svg` samt
`beispiel.svg.meta.json` zeigt ein vollständiges Beispiel.

Fragen-Schlüssel: `qualified` (Fachkenntnis), `documented` (Belege),
`neutral` (politische Neutralität), `languageNeutral` (neutrale Sprache),
`upToDate` (Aktualität) und `verifiable` (Überprüfbarkeit und Abgleich mit
anderen Quellen).

Pro Quelle werden alle anwendbaren Fragen in der im Quiz festgelegten
Reihenfolge gestellt.

Unterstützte Formate: JPG, PNG, GIF, WEBP, AVIF, BMP, SVG, MP4, M4V, MOV,
MPEG, MPG und WEBM.

Starte diese Website im App1-Ordner mit `run.cmd 2` unter Windows oder
`sh ./run 2` in einem Linux-/Remote-VS-Code-Terminal. In einer Remote-VS-Code-
Sitzung öffne auf dem iPad den weitergeleiteten Port im Ports-Bereich. Die
Serveradresse wird im Terminal angezeigt; wenn Port 8000 schon belegt ist,
wird automatisch ein freier Folgeport gewählt.
