# mascot slots

Drop art in this folder and the site picks it up on the next build. No code changes.
Any of png, webp, avif, svg, gif or jpg works. The file name picks the slot:

| file name   | where it shows                                                      |
| ----------- | ------------------------------------------------------------------- |
| `hero.*`    | the big spot next to the headline on the home page (about 420px)    |
| `logo.*`    | the small mark at the top of the rail and the mobile dock (square)  |
| `peek.*`    | the 404 page and the footer                                         |
| `sleep.*`   | the status page when the bot is resting                             |

Until a slot has a file, the site shows a paw print glyph there, so nothing looks broken.
For the best result use a transparent background and export at 2x of the size above.
