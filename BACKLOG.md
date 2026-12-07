# Backlog

Notes from testing, not yet implemented.

1. **Site-wide setting to hide/show the timer and keystroke count.** Seeing the
   keystroke count while mid-attempt (especially after a mistake) feels bad -
   want this to be as zen as possible. Default should be to only show
   keystrokes after completion; show live during the attempt only if the
   setting is explicitly enabled.

2. **Hints need deeper explanations of the movements, not just what a command
   does.** E.g. for "Stand up a service config" (template-3), the hint has
   command strings like `<C-r>a` explained at a high level, but doesn't break
   down what each piece of the command means for someone still learning it.

3. **Reconsider the "worth tightening up" inefficiency heuristics - the
   language/framing is good, but the underlying judgment calls may need
   calibration.** Example: the repeated-motion check assumes `5j` is always
   better than `jjjjj`, but that's not universally true (e.g. if the digit row
   is awkward on someone's keyboard). Keep the tone/wording, but reconsider
   how confidently these are flagged as "wrong" versus "an option worth
   knowing about."

4. **codemirror-vim leaves a trailing newline after some multi-line deletes.**
   `dG`, `jdj` or `Vjd` that reach the last line of the file leave `"keep\n"` where real
   Vim leaves `"keep"`, so a level whose natural solution does that can never match its
   target. Also, `dd` on the last line followed by `P` puts an extra blank line. The ladder
   avoids both; worth checking the older levels (they have no `parSolution` yet, so
   `npm run validate` can't replay them).
