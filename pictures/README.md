# Study images

Put image files directly in this folder. The study server discovers them
automatically, so you do not need to add their filenames to the config.

Set `imagesPerParticipant` in `survey-config.js` to control how many distinct
images each participant sees. The app selects that many at random and shuffles
their order. Make sure the configured number does not exceed the number of
image files in this folder. After adding or removing files, refresh the study
page to rescan the folder.

In PowerShell, run `./run 1` from the App1 folder. Then open
`http://127.0.0.1:8000`.
