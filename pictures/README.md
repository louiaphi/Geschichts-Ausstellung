# Study images

Put image files directly in this folder. The study server discovers them
automatically, so you do not need to add their filenames to the config.

Set `imagesPerParticipant` in `survey-config.js` to control how many distinct
images each participant sees. The app selects that many at random and shuffles
their order. Make sure the configured number does not exceed the number of
image files in this folder. After adding or removing files, refresh the study
page to rescan the folder.

From the App1 folder, start this site with `run.cmd 1` on Windows or
`sh ./run 1` in a Linux/remote VS Code terminal. In a VS Code remote session,
open the forwarded port from the Ports panel on your iPad.
