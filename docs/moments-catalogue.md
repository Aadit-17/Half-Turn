# Half-Turn: moments catalogue

58 moments for the 8. Every one puts you on the ball, or about to receive it, with a passing decision to make (sometimes a shot). No pressing or defending moments.

## How this is grouped

The moments are grouped by **phase**, because the phase decides what the opponent's block looks like and what a good decision even is. Inside each phase the moments are split by **zone** and by **the tactical problem**. Two moments that differ only by flank count as one (every moment mirrors on z). A different trap, a different body shape or a different correct answer makes it a new moment.

| Group | Phase | Moments |
|---|---|---|
| A | Build-up against a high press | 8 |
| B | Progressing through a mid block | 9 |
| C | Settled possession against a low block | 9 |
| D | Transition after winning the ball | 8 |
| E | Escaping the counter-press | 5 |
| F | Final-third creation | 7 |
| G | Restarts and second balls | 6 |
| H | Game state: chasing a goal, protecting a lead | 6 |

The four existing types (build-up from the centre-back, switch from the full-back, generic counter, edge-of-box cut-back) are left as they are. None of the moments below copies them; where one is close, the difference is spelled out.

**Conventions.** The pitch is 105 x 68 m with the origin at the centre. We attack +x, our goal is at x = -52.5, and their box starts at x = 36. You are the **right 8** (z > 0) unless a moment says otherwise. `mirror` flips z, so every moment can also be played as the left 8. Facing is given as a direction ("facing the server", "facing +x"). Opponent shapes use the engine's names (`442`, `4231`, `433`, `541`) and block heights (`high`, `mid`, `low`). Times are seconds from the start of the moment. "Us 6" means our holding midfielder, "them 8" their number 8, and so on. Opponent numbers are a shorthand for roles. Where a number and a described side disagree with the engine's mirroring of their formation table, the described side wins ("the winger on your side"). "RW/LW" are our wingers, "RB/LB" our full-backs, "LB(t)" their left-back.

**Passes allowed** is the player's pass budget for the moment. "Return: yes" means a teammate is scripted, or expected, to give the ball back.

**Difficulty** (in the table at the end) runs from 1 (one clear answer, plenty of time) to 5 (a trap that looks right, a timing window under 1 s, or reading the offside line).

## Main sources

These are the pages that shaped the catalogue. Every page cited below was opened and read.

- FIFA Training Centre: [third-player combinations](https://www.fifatrainingcentre.com/en/game/game-analysis/in-possession/third-player-combinations.php), [passing the press](https://fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/passing-the-press.php), [the counter-attack](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php), [switch of play](https://fifatrainingcentre.com/en/game/game-analysis/in-possession/switch-of-play.php), [balls in behind the defence](https://fifatrainingcentre.com/en/game/game-insights/balls-in-behind-the-defence.php), [movement to receive](https://www.fifatrainingcentre.com/en/game/performance-analysis/football-language-analysis/movement-to-receive.php), [game situations for central midfielders](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/position-specific-training/game-situations-developing-central-midfielders.php), [receiving on the half-turn](https://fifatrainingcentre.com/en/practice/talent-coach-programme/build-and-progress/passing-circuit-midfielders-receiving-on-the-half-turn.php), [wall passes in tight spaces](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/create-and-finish/1v1plus-2-small-sided-game-wall-passes-in-tight-spaces.php), [playing out centrally](https://www.fifatrainingcentre.com/en/practice/elite-sessions/in-possession/playing-out-centrally.php)
- Spielverlagerung: [half-space glossary](https://spielverlagerung.com/glossary/pitch-zones/half-space/), [Sassuolo's positional play under De Zerbi](https://spielverlagerung.com/2020/05/02/sassuolos-positional-play-system/), [tactical theory: rest attack](https://spielverlagerung.com/2022/06/16/tactical-theory-rest-attack%ef%bf%bc/)
- Coaches' Voice: [the No.8 role](https://learning.coachesvoice.com/cv/number-8-football-tactics-henderson-kroos-modric-iniesta/), [third-man runs](https://learning.coachesvoice.com/?p=53456), [switches of play](https://learning.coachesvoice.com/cv/switches-of-play-football-tactics-explained/)
- Total Football Analysis: [breaking a low block](https://totalfootballanalysis.com/article/tactical-theory-successfully-break-low-block-tactical-analysis-tactics), [intelligent movements of elite midfielders](https://totalfootballanalysis.com/article/tactical-theory-the-intelligent-movements-of-elite-midfielders-tactical-analysis-tactics), [up-back-through](https://totalfootballanalysis.com/article/coaching-up-back-through-tactical-analysis-tactics), [second-wave corners](https://totalfootballanalysis.com/set-piece-analysis/second-wave-corners-set-piece-analysis-tactics)
- UEFA: [finding space between the lines](https://www.uefa.com/uefachampionsleague/news/029f-1f1f7f9745be-b4346e769d91-1000--champions-league-performance-insights-finding-space-between) (Bellingham, Güler), [setting the press](https://www.uefa.com/uefachampionsleague/news/028a-1a1bf5c2d303-4a5106d81f09-1000--champions-league-performance-insights-setting-the-press) (Southgate on man-for-man pressing)
- The FA: [how to coach game management](http://www.thefa.com/bootroom/resources/coaching/how-to-coach-game-management)
- Others: Soccer Tutor, [De Zerbi's bait-the-press build-up](https://www.soccertutor.com/blogs/inside-football-coaching/de-zerbis-tactics-bait-the-press-build-up-play); The Football Analyst, [attracting the pressure](https://the-footballanalyst.com/?p=8424); Breaking The Lines, [pressing traps](https://breakingthelines.com/@btl/pressing-traps-explained-how-winning-possession-in-high-risk-zones-turns-matches); FourFourTwo, [between the lines](https://www.fourfourtwo.com/features/football-tactics-between-the-lines); Sky Sports, [De Bruyne and the half-space](https://www.skysports.com/football/news/11679/11806750/kevin-de-bruyne-and-the-half-space-manchester-city-s-key-weapon); ESPN, [the pullback](https://africa.espn.com/football/insider/story/_/id/40141000/how-pullback-followed-messi-barcelona-changed-premier-league); Analytics FC, [cutback metrics](https://analyticsfc.co.uk/blog/2021/04/28/developing-new-metrics-cutbacks/); The Analyst, [England's throw-in routines v Croatia](https://theanalyst.com/articles/england-throw-in-routines-croatia/)

---

## A. Build-up against a high press

The opponent pushes its block up (`block: high`) and its front line presses our centre-backs and keeper. The 8 has to find, or make, the free man.

### The Third Man Up
- **id:** `third-man-off-the-nine`
- **phase / zone:** build-up v high press / deep right half-space
- **situation:** The centre-back can't find you directly because their striker's cover shadow is on you. He drives a pass into the 9, who has dropped deep, and the 9 sets it back to you first time. You arrive facing forward. Their 6 has jumped onto the 9, so the space behind him is empty.
- **setup:** me (-18, 7), facing +x and slightly toward the 9. Service in two steps: us 4 at (-34, 9) plays a ground pass to us 9 at (-12, -1) at 0.6 s, and the 9 lays a ground pass off to me at about 1.6 s.
- **key teammates:** us 9 drops from (2, 0) to (-12, -1) between 0 and 0.6 s. Us 10 at (0, -8) spins into the space behind their 6, toward (12, -4), from 1.8 s. RW holds width at (-2, 28). Us 6 at (-26, 0) is the safety ball.
- **key opponents:** `4231`, high. Them 9 curves onto us 4. Them 6 follows our 9 (pressFrom 0.4) and leaves a hole. Them 8 shadows the lane from me to RW and presses me from 2.2 s.
- **good options:** (1) First-time ground pass, or one touch then pass, into the 10's run through the hole their 6 left. That pass takes out the whole midfield line. (2) Ground pass out to RW, which is safe progression but lets their block recover. (3) Back to us 6: retained, but the move is over.
- **traps:** Taking a heavy touch to turn lets them 8 arrive from your blind side. A lofted ball to the 9 is wasted: he has just set it and is facing the wrong way.
- **teaches:** The pass that beats the press often comes to you from the man you can't see. Arrive facing forward and play it before the press resets.
- **passes allowed:** 1-2. Return: no.
- **variants:** which runner is free (the 10, or RW cutting inside); when them 8 presses (1.6 to 2.6 s); whether their 6 follows the 9 (if he doesn't, the 9 turns and you support).
- **sources:** [FIFA third-player combinations](https://www.fifatrainingcentre.com/en/game/game-analysis/in-possession/third-player-combinations.php), [TFA up-back-through](https://totalfootballanalysis.com/article/coaching-up-back-through-tactical-analysis-tactics), [Soccer Tutor, De Zerbi bait-the-press](https://www.soccertutor.com/blogs/inside-football-coaching/de-zerbis-tactics-bait-the-press-build-up-play)

### Lay It and Spin
- **id:** `bounce-and-spin`
- **phase / zone:** build-up v high press / deep centre
- **situation:** You show for the centre-back and the pass arrives with their 8 right on your back. You can't turn. Our 6 is square of you, facing forward and unmarked.
- **setup:** me (-20, 6), facing the server (-x). Service: us 4 at (-34, 8) plays a firm ground pass at 0.7 s.
- **key teammates:** us 6 at (-24, -2), open-bodied. RW at (-6, 28). Us 9 at (8, 0) pinning their centre-backs. After your lay-off, us 6 returns a pass into the space ahead of you if you spin away from the presser.
- **key opponents:** `442`, high. Them 8 starts at (-12, 8) and presses at 0.9 s, arriving on your back as the ball does. Their strikers cut the lanes from us 4 and us 5 into the 6. Them 6 stands off at (-8, 0).
- **good options:** (1) First-time lay-off to us 6, then spin off your marker's shoulder (he follows the ball) to take the return facing forward, then pass to RW or into the 9. (2) Lay-off to us 6 and stay as a support angle.
- **traps:** Turning on the ball: the presser is on your back and the engine's tackle will take it. Playing back to us 4 under his curved run sets their trap.
- **teaches:** With a man tight on your back, the first touch is a pass. Use the man facing forward, then move to be found again.
- **passes allowed:** 2. Return: yes (us 6 gives it back if you move off your marker).
- **variants:** presser arrival (0.6 to 1.2 s); which side the 6 is on (lay-off with the left or right foot); whether them 6 follows the return (then the second pass is to RW rather than the 9).
- **sources:** [FIFA receiving on the half-turn](https://fifatrainingcentre.com/en/practice/talent-coach-programme/build-and-progress/passing-circuit-midfielders-receiving-on-the-half-turn.php), [FIFA passing the press](https://fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/passing-the-press.php)

### Out of the Shadow
- **id:** `out-of-the-cover-shadow`
- **phase / zone:** build-up v high press / deep right half-space
- **situation:** Their striker is curving his press onto our centre-back, and he's standing in the line between the ball and you. If you stay still the centre-back can't pass to you. Two or three steps sideways and you're open.
- **setup:** me (-26, 9), directly behind them 9 from the ball, facing -x. Service: conditional. At 2.0 s us 4 at (-38, 9) passes to me (ground) if the lane from him to me is clear of them 9 by at least 2 m; otherwise he goes back to the keeper and the moment is scored as a failed positioning.
- **key teammates:** us 6 at (-24, -4). RB pushed high at (-20, 30). RW at (-4, 26).
- **key opponents:** `442`, high. Them 9 starts at (-30, 6) and walks toward us 4, blocking the lane. Them 7 (their right-side winger, on our left) tucks in. Their wide midfielder on your side, them 11, holds between RB and you, and presses you from 3.2 s.
- **good options:** After you step out of the shadow and receive: (1) half-turn and a ground pass to RB pushed high, beyond them 11; (2) turn and play into RW's feet.
- **traps:** Running toward the ball also stays in the shadow. Drifting too wide brings you inside their winger's range.
- **teaches:** Your position before the pass decides whether there is a pass at all. Leave the cover shadow.
- **passes allowed:** 1. Return: no.
- **variants:** which side the striker curves from; whether them 11 holds or jumps; serve time (1.6 to 2.4 s).
- **sources:** [FIFA game situations for central midfielders](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/position-specific-training/game-situations-developing-central-midfielders.php), [FIFA playing out centrally](https://www.fifatrainingcentre.com/en/practice/elite-sessions/in-possession/playing-out-centrally.php)

### Drop Into the Line
- **id:** `drop-into-the-back-line`
- **phase / zone:** build-up v high press / deep, between right centre-back and right-back
- **situation:** Their two strikers go man-for-man onto our two centre-backs. You drop wide of the right centre-back, which makes three at the back against two. Their winger has to decide: step up to you, or stay with our right-back, who has pushed high.
- **setup:** me (-38, 17), facing +x on a half-turn. Service: us 4 at (-40, 7) plays a ground pass at 0.8 s.
- **key teammates:** RB at (-18, 30). RW tucks into the half-space at (-6, 18). Us 6 at (-26, 0). Us 10 between the lines at (2, 6).
- **key opponents:** `442`, high. Them 9 and them 10 are on us 4 and us 5. Them 11 (the winger on your side) chooses at 1.2 s, at random: jump to you or stay with RB. Them 6 watches the 10.
- **good options:** If the winger jumps: (1) ground pass down the line to RB, now free. If he stays: (1) carry forward 5 to 10 m until a midfielder commits, then pass into RW in the half-space or the 10. Either way the free man is whoever their winger didn't pick.
- **traps:** The square pass back to us 4, who is being pressed on a curved run. A pass into the 10 while them 6 is in the lane.
- **teaches:** Dropping into the line creates a +1 against a two-man press. Read who their winger leaves.
- **passes allowed:** 1-2. Return: optional (RB can give back for a second pass).
- **variants:** the winger's choice; whether their full-back follows RB (which opens RW); start depth (-36 to -42).
- **sources:** [Coaches' Voice, the No.8 role (Kroos dropping into the inside channel)](https://learning.coachesvoice.com/cv/number-8-football-tactics-henderson-kroos-modric-iniesta/), [FIFA playing out centrally](https://www.fifatrainingcentre.com/en/practice/elite-sessions/in-possession/playing-out-centrally.php)

### The Touchline Trap
- **id:** `touchline-trap`
- **phase / zone:** build-up v high press / deep wide right
- **situation:** You've drifted to the touchline to help the right-back, and the press lets the pass come in. That's the trap. Their winger, full-back and 8 are all converging, and the touchline is a fourth defender. The way out is the lane their 8 just left.
- **setup:** me (-22, 30), facing the server. Service: RB at (-34, 31) plays a ground pass at 0.6 s.
- **key teammates:** RB stays at (-34, 31) for a bounce. Us 10 drops into the inside half-space at (-14, 14) from 0.8 s. RW at (-4, 31) is marked. Us 6 at (-26, 4).
- **key opponents:** `433`, high. Them 11 blocks inside, them 3 (their left-back) jumps to RW, and them 8 presses you from the inside from 0.7 s. Them 9 sits in the cover shadow of the pass to us 6, which looks open but is the baited ball.
- **good options:** (1) First-time pass inside to the 10, into the space their 8 vacated. (2) First-time bounce back to RB, which keeps the ball and resets.
- **traps:** The pass down the line to RW, which their full-back steps in to intercept. The pass to us 6, which them 9 is waiting to cut out. Taking a touch: the trap closes in about a second.
- **teaches:** A pressing trap leaves one lane open on purpose. The safe exit is the space the presser came from.
- **passes allowed:** 1-2. Return: yes (RB, if you bounce it back).
- **variants:** press speed (them 8 arrival 0.9 to 1.5 s); whether the 10 drops (if not, the bounce to RB is the only right answer); whether them 9 baits the 6 or presses RB.
- **sources:** [Breaking The Lines, pressing traps](https://breakingthelines.com/@btl/pressing-traps-explained-how-winning-possession-in-high-risk-zones-turns-matches)

### Use the Keeper
- **id:** `keeper-wall-pass-man-for-man`
- **phase / zone:** build-up v man-for-man press / deep, edge of our box
- **situation:** It's a goal kick and they've gone man-for-man everywhere. Their 8 is following you. The only free player on the pitch is our keeper, so use him as a wall: give it back and spin off your marker. Behind their press, our 9 is one against one with their centre-back on halfway.
- **setup:** me (-42, 12), facing the keeper. Service: our keeper at (-50, 2) plays a ground pass at 1.0 s.
- **key teammates:** our keeper returns any pass into the space ahead of your run (a scripted return toward (-36, 16) when you've moved more than 3 m off your marker). Us 9 at (-2, 0) is 1v1 with their CB on halfway and sprints in behind from 3.5 s. RW at (-10, 30).
- **key opponents:** `433`, high, man-oriented. Them 8 marks you tightly (pressFrom 0.8). Every other outfield player is paired. Their back line is at x = -4.
- **good options:** (1) Bounce to the keeper, spin, take the return facing forward, then a lofted ball over the press into the 9's run. (2) After the return, a ground pass to RW if their full-back has stepped.
- **traps:** Trying to turn your marker (tackled at the edge of our box). A long ball first time with your back to goal: no accuracy and no lane.
- **teaches:** Against man-for-man pressure the keeper is the free man. Combine with him to find a forward-facing touch, then go long into the 1v1.
- **passes allowed:** 2. Return: yes (keeper).
- **variants:** marker distance at the serve (1 to 3 m); whether the 9 or RW is the 1v1 runner; their CB's recovery speed.
- **sources:** [UEFA, setting the press (Southgate on man-for-man)](https://www.uefa.com/uefachampionsleague/news/028a-1a1bf5c2d303-4a5106d81f09-1000--champions-league-performance-insights-setting-the-press), [The Football Analyst, attracting the pressure](https://the-footballanalyst.com/?p=8424)

### Bait the Press
- **id:** `bait-and-release`
- **phase / zone:** build-up v high press / deep centre
- **situation:** You have the ball facing forward with a little time. Their striker and 8 hover 8 m away without committing. Every forward lane is covered right now. Wait on the ball, or take a small touch at them, to make one of them jump, then pass into the lane he leaves.
- **setup:** me (-30, 6), on the ball, facing +x.
- **key teammates:** us 4 at (-36, -6), us 6 at (-24, -2), us 10 at (-8, 6) behind them 8. RB at (-26, 28).
- **key opponents:** `4231`, high. Them 10 and them 8 hold 8 m off. Them 8 jumps to you when you're closer than 6 m or at 2.5 s. When he jumps, them 6 has to cover two men.
- **good options:** (1) Hold, draw them 8, then a ground pass into us 10 behind him. (2) If them 10 jumps instead, pass to us 4, who now has a free lane forward.
- **traps:** Passing into us 10 at once, while them 8 still covers the lane. Holding so long that both of them arrive.
- **teaches:** Sometimes the pass only appears after you've made someone press you. Patience on the ball is a skill.
- **passes allowed:** 1-2. Return: optional (us 4 or us 10 can give back).
- **variants:** which presser bites; trigger distance (5 to 8 m); whether them 6 steps to the 10 (then RB is free).
- **sources:** [The Football Analyst, attracting the pressure](https://the-footballanalyst.com/?p=8424), [Spielverlagerung, Sassuolo's positional play](https://spielverlagerung.com/2020/05/02/sassuolos-positional-play-system/), [Soccer Tutor, De Zerbi bait-the-press](https://www.soccertutor.com/blogs/inside-football-coaching/de-zerbis-tactics-bait-the-press-build-up-play)

### The Back Foot
- **id:** `split-and-switch-back-foot`
- **phase / zone:** build-up v high press / deep centre, receiving between their two strikers
- **situation:** Our centre-back splits their two strikers with a pass into you. Their whole 4-4-2 has slid toward the ball side. If you open your body and take it on the back foot, you can switch to the far side in one action. Taking it on the front foot sends you back into the crowd.
- **setup:** me (-22, 3), facing the server. Service: us 4 at (-36, 8) plays a ground pass at 0.7 s.
- **key teammates:** LB at (-18, -30) and LW at (-2, -28), both free on the far side. Us 9 at (4, 0).
- **key opponents:** `442`, high, shifted 7 m toward +z. Them 6 at (-12, 6) presses from 1.0 s on your ball-side shoulder. Them 8 at (-12, -4) is a step from the switch lane.
- **good options:** (1) First touch across the body, then a lofted or driven pass to LW. (2) First-time ground pass to LB.
- **traps:** A pass to the ball side, into their overload. Taking two touches, which lets them 8 cut the switch.
- **teaches:** The body shape you receive with sets up the next pass. Receive on the back foot to play away from the press.
- **passes allowed:** 1. Return: no.
- **variants:** how far the block has shifted (5 to 9 m); them 6's press angle (from behind or from the side); LB or LW as the free man.
- **sources:** [FIFA receiving on the half-turn](https://fifatrainingcentre.com/en/practice/talent-coach-programme/build-and-progress/passing-circuit-midfielders-receiving-on-the-half-turn.php), [FIFA game situations for central midfielders (diagonal split passes)](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/position-specific-training/game-situations-developing-central-midfielders.php)

---
## B. Progressing through a mid block

The opponent drops off to a block with its front line around halfway (`block: mid`). It doesn't press the centre-backs, but it closes the spaces between its lines. The 8's job is to receive inside or around the block and move it forward.

### The Pocket
- **id:** `pocket-cb-steps-or-not`
- **phase / zone:** v mid block / central pocket between their midfield and back four
- **situation:** You've found the pocket behind their midfield line, and the centre-back drills a pass into you. As it travels, one of their centre-backs either steps out to you or stays. A shoulder check before the ball arrives tells you which, and that decides the answer.
- **setup:** me (12, 8), facing the server (-x). Service: us 4 at (-12, 6) plays a firm ground pass at 0.9 s.
- **key teammates:** us 9 at (22, 0), ready to spin into a vacated gap from 1.6 s. RW at (18, 28). Us 10 at (10, -10).
- **key opponents:** `442`, mid. Midfield line at x = 4, back line at x = 22. At random, them 4 (their right-sided CB, nearest you) steps out at 1.2 s to meet you, or holds. Them 6 tracks you from in front, 2 s behind.
- **good options:** If the CB steps: (1) first-time ground pass round the corner into the 9's run through the hole he left. If he holds: (1) turn on the half-turn and play into RW, or slip the 9 if he has spun.
- **traps:** Turning blind into a stepping CB (tackled). Playing back toward the server when you had time to turn.
- **teaches:** Scan before you receive. The defender's choice tells you whether to turn or play round the corner.
- **passes allowed:** 1-2. Return: no.
- **variants:** CB steps or holds; whether the 9 or RW makes the run; how fast them 6 recovers.
- **sources:** [UEFA, finding space between the lines](https://www.uefa.com/uefachampionsleague/news/029f-1f1f7f9745be-b4346e769d91-1000--champions-league-performance-insights-finding-space-between), [FourFourTwo, between the lines](https://www.fourfourtwo.com/features/football-tactics-between-the-lines), [FIFA game situations for central midfielders (mid-block behaviour)](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/position-specific-training/game-situations-developing-central-midfielders.php)

### Drift Wide
- **id:** `inverted-8-drifts-wide`
- **phase / zone:** v mid block / wide right, middle third
- **situation:** The middle is jammed. You drift out to the touchline while the winger comes inside into the half-space, so the two of you have swapped places. You receive from the right-back, and their left-back has a problem: come out to you, or stay with the winger who has gone inside.
- **setup:** me (2, 27), arriving from (0, 14), facing the server. Service: RB at (-14, 28) plays a ground pass at 1.2 s.
- **key teammates:** RW has rotated in to (10, 16) and checks toward the ball from 1.5 s. Us 9 at (20, 2) peels into the channel between their left-back and left CB from 2.0 s.
- **key opponents:** `442`, mid. At random at 1.3 s, them 3 (their left-back) either jumps to you or holds on RW. Them 11 tracks you from the inside after 1.8 s.
- **good options:** If the full-back jumps: (1) through ball into the 9's channel run behind him; (2) pass inside to RW. If he holds: (1) carry forward, then a ground pass inside to RW, who is now free between the lines.
- **traps:** The pass straight back to RB when you had a forward pass. Holding too long, so their winger arrives and the touchline traps you.
- **teaches:** Moving from inside to outside the block makes a defender choose. Punish whichever choice he makes.
- **passes allowed:** 1-2. Return: optional (RW can give back).
- **variants:** the full-back's choice; the 9's run or a RW run in behind; start of the winger's track (1.4 to 2.2 s).
- **sources:** [FIFA movement to receive (in to out)](https://www.fifatrainingcentre.com/en/game/performance-analysis/football-language-analysis/movement-to-receive.php), [FIFA game situations for central midfielders (midfielders drifting wide)](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/position-specific-training/game-situations-developing-central-midfielders.php)

### The Diagonal Split
- **id:** `diagonal-split-pass`
- **phase / zone:** v mid block / right half-space to left half-space
- **situation:** You're in the right half-space, facing forward with a yard of time. The straight ball into the 9 is covered. A diagonal ground pass, between their left-centre midfielder and their left winger, finds the 10 in the opposite half-space and takes out their whole midfield line.
- **setup:** me (-2, 13), on the ball, facing +x.
- **key teammates:** us 10 at (12, -12) in the gap between their right winger and their 8. Us 9 at (20, 0) is marked tight. RW at (12, 28).
- **key opponents:** `4231`, mid. Them 6 screens the 9 lane. Them 8 and them 7 (their winger on the far side) stand 12 m apart; the gap closes from 2.5 s as the block shifts. Them 9 presses you lazily from 1.5 s.
- **good options:** (1) Diagonal ground pass into the 10 before 2.5 s. (2) Pass to RW, wide and safe.
- **traps:** The vertical pass into the 9, which them 6 is screening. A late diagonal after the gap closes (intercepted).
- **teaches:** A diagonal ball breaks lines and changes the angle in one pass. Play it before the block shifts.
- **passes allowed:** 1. Return: no.
- **variants:** gap closing time (1.8 to 3 s); the 10's depth; their 9's press angle.
- **sources:** [Spielverlagerung, half-space](https://spielverlagerung.com/glossary/pitch-zones/half-space/), [Spielverlagerung, rest attack (diagonal over vertical)](https://spielverlagerung.com/2022/06/16/tactical-theory-rest-attack%ef%bf%bc/), [FIFA game situations for central midfielders](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/position-specific-training/game-situations-developing-central-midfielders.php)

### The Ghost
- **id:** `blindside-third-man-run`
- **phase / zone:** v mid block / central pocket, arriving from deep
- **situation:** This time you're the third man. The 6 plays into the 9, who has dropped. Your marker is watching the ball. Run off his blind side, past their midfield line, and the 9 sets it into your stride. Run too early and your marker sees you and tracks you. Run too late and the lay-off goes to grass.
- **setup:** me (-4, 10), facing +x, off the ball. Service in two steps: us 6 at (-14, 0) plays to us 9 at (10, 2) at 0.8 s, and the 9 lays a first-time ground pass toward where you are at 2.0 s.
- **key teammates:** us 9 drops from (22, 0) to (10, 2) by 0.8 s. RW at (20, 28) is ready to run behind their full-back from 2.4 s. Us 10 at (14, -12).
- **key opponents:** `442`, mid. Them 8 (your marker) watches the ball and only tracks you if you start your run before 1.0 s. Them 4 follows our 9.
- **good options:** (1) Arrive at (14, 9) on the lay-off and play a first-time through ball into RW. (2) Take a touch and shoot from 30 m if nobody closes (low percentage).
- **traps:** Starting your run while the ball is still with the 6 (your marker follows). Ignoring RW and running into their CB.
- **teaches:** The third man is the one nobody tracks. Time the run on the blind side.
- **passes allowed:** 1-2. Return: no.
- **variants:** marker awareness (tracks if you leave before 0.6 to 1.2 s); whether RW or the 10 makes the run in behind; how long the 9 holds before the lay-off.
- **sources:** [Coaches' Voice, third-man runs](https://learning.coachesvoice.com/?p=53456), [FIFA third-player combinations (Scholes as the ghost)](https://www.fifatrainingcentre.com/en/game/game-analysis/in-possession/third-player-combinations.php)

### Let It Run
- **id:** `the-dummy`
- **phase / zone:** v mid block / central, middle third
- **situation:** The right-back drives a pass infield toward you. Their 8 is tight behind you, waiting to nip in. The 10, a few metres behind you, is completely free. Don't touch it. Let the ball run through to the 10, spin off your marker while he watches it go, and take the return.
- **setup:** me (8, 12), facing the server. Service: RB at (0, 28) plays a ground pass aimed between you and the 10 at 0.8 s.
- **key teammates:** us 10 at (14, 6), facing forward and unmarked. He plays the ball into your run when you get away from your marker (scripted return toward (20, 12)). Us 9 at (26, 0).
- **key opponents:** `442`, mid. Them 8 is tight behind you (pressFrom 0.6) and goes for the ball if you touch it. Them 6 is 8 m from the 10 and closes from 1.5 s.
- **good options:** (1) Step away and let it run, spin, take the 10's return, then a through ball for the 9 or a shot. (2) Let it run and offer the 10 support.
- **traps:** Controlling it: you're tackled from behind. A first-time flick back to RB: no gain.
- **teaches:** Sometimes the best touch is none at all. The dummy turns your marker into a spectator.
- **passes allowed:** 1-2. Return: yes (us 10).
- **variants:** the marker's distance; whether them 6 closes the 10 (then the 10 plays first time to the 9 and you're not involved); the pass angle.
- **sources:** [FIFA third-player combinations](https://www.fifatrainingcentre.com/en/game/game-analysis/in-possession/third-player-combinations.php), [TFA intelligent movements of midfielders (deception, De Bruyne slowing his pace)](https://totalfootballanalysis.com/article/tactical-theory-the-intelligent-movements-of-elite-midfielders-tactical-analysis-tactics)
- **engine note:** needs "let the ball run": a way to not auto-control a pass aimed at you. See the blocked-ideas list.

### Nothing On
- **id:** `nothing-on-recycle`
- **phase / zone:** v mid block / right half-space, middle third
- **situation:** You receive in the half-space and nothing forward is on. The 9 is marked, the winger has two men on him, and the 10 is in a cover shadow. The right answer is the boring one: play back to the 6 and offer again, so the ball can go round to the free far side.
- **setup:** me (4, 12), facing the server. Service: us 6 at (-8, 2) plays a ground pass at 0.7 s.
- **key teammates:** us 6 returns to (-8, 2) and is open. Us 5 at (-20, -10). LB on the far side at (-2, -30), free.
- **key opponents:** `442`, mid, compact and shifted toward the ball (+6 m). RW is doubled by their full-back and winger. Them 4 is tight on the 9. Them 8 presses you from 1.5 s from your blind side.
- **good options:** (1) Back to us 6 within 1.5 s, then offer again. (2) A lofted switch to LB if you're facing that way (harder, riskier).
- **traps:** Forcing a ball into the 9 (cut out). Turning into their 8. Taking more than two touches.
- **teaches:** Recycling isn't failure. When nothing's on, keep the ball and move the block.
- **passes allowed:** 1-3. Return: yes (us 6 gives it back after the block has shifted, for a second go).
- **variants:** which forward option is "almost" on (the bait); the presser's speed; the far-side free man (LB or LW).
- **sources:** [TFA, breaking a low block (backward passes to draw the press, circulation)](https://totalfootballanalysis.com/article/tactical-theory-successfully-break-low-block-tactical-analysis-tactics), [FIFA receiving on the half-turn (pass back when tightly marked)](https://fifatrainingcentre.com/en/practice/talent-coach-programme/build-and-progress/passing-circuit-midfielders-receiving-on-the-half-turn.php)

### Two Against One
- **id:** `2v1-with-the-overlap`
- **phase / zone:** v mid block / wide right, middle third
- **situation:** You're on the ball in the wide channel facing their left-back, and the right-back is overlapping round you. It's two against one on the flank. If the full-back comes to you, release the overlap. If he drops off to cover it, he has given you the inside lane.
- **setup:** me (10, 20), on the ball, facing +x.
- **key teammates:** RB runs from (-2, 28) to (26, 31) starting at 0.8 s. RW has moved inside to (22, 12). Us 9 at (28, 2).
- **key opponents:** `442`, mid. Them 3 (their left-back) starts at (20, 24). At random at 1.5 s he steps to you or drops toward the overlap. Their winger on that side chases RB late, 2 m behind.
- **good options:** If he steps: (1) a ground pass into RB's path, timed so the ball meets him beyond the full-back. If he drops: (1) carry inside and play into RW in the half-space.
- **traps:** Passing before the full-back commits (he simply turns and covers). Passing too late, when RB has to check his run and the chasing winger catches up.
- **teaches:** In a 2v1 the defender decides for you. Wait for him to commit, then play the other man.
- **passes allowed:** 1-2. Return: optional.
- **variants:** the full-back's choice; RB's run start (0.5 to 1.2 s); whether their winger tracks the overlap.
- **sources:** [FIFA wall passes in tight spaces (engage the defender, then release)](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/create-and-finish/1v1plus-2-small-sided-game-wall-passes-in-tight-spaces.php), [TFA, breaking a low block (wide overloads)](https://totalfootballanalysis.com/article/tactical-theory-successfully-break-low-block-tactical-analysis-tactics)

### Give and Go
- **id:** `one-two-round-the-six`
- **phase / zone:** v mid block / central, middle third
- **situation:** You're on the ball centrally and their 6 is stepping out to you. Our 9 has dropped in front of their centre-backs, back to goal. Play it into him, sprint past the 6 as he watches the pass, and the 9 returns it first time into the space behind.
- **setup:** me (0, 6), on the ball, facing +x.
- **key teammates:** us 9 at (14, 2) plays a first-time return into your run, ahead of you toward (18, 8), when you're past their 6. RW at (20, 28). Us 10 at (16, -10).
- **key opponents:** `442`, mid. Them 6 steps to you from (8, 4) at 0.5 s. Them 4 is tight on our 9 and may follow him (random).
- **good options:** (1) Pass into the 9 as their 6 commits, then go, take the return, and play a through ball for RW or shoot from about 25 m. (2) If their 6 doesn't step, pass into the 9 and support, without running past.
- **traps:** Passing to the 9 before the 6 commits (no space created). Not moving after the pass (there's no return to take).
- **teaches:** The wall pass works when a defender commits. Pass and move in one action.
- **passes allowed:** 2-3. Return: yes (us 9).
- **variants:** when their 6 steps; whether their CB follows the 9 (then the return is under pressure); which forward option is open after the return.
- **sources:** [FIFA wall passes in tight spaces](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/create-and-finish/1v1plus-2-small-sided-game-wall-passes-in-tight-spaces.php)

### Feet or Behind
- **id:** `feet-or-behind`
- **phase / zone:** v mid block with a high line / central, middle third
- **situation:** Their block sits on halfway but their back line is high, with 30 m of grass behind it. The 9 checks short for the ball to feet while the right winger bends a run behind their left-back. The ball into the 9's feet is what they want. The chip into the winger's run is what they fear.
- **setup:** me (-6, 8), on the ball, facing +x.
- **key teammates:** us 9 checks from (16, 0) to (8, 0) at 0.5 s. RW starts at (12, 26) and runs on a diagonal, straight for the space at (34, 16), from 1.2 s.
- **key opponents:** `442`, mid, back line at x = 14. Them 4 follows our 9 tightly. Their keeper is at x = 40. Their left-back turns late (reaction 0.5 s).
- **good options:** (1) A lofted through ball into RW's run, landing at about (32, 18), between their back line and the keeper. (2) The 9, only if his marker hasn't followed (random).
- **traps:** The ball into the 9 while them 4 is touching tight (intercepted, or he's turned over). A ground through ball (their CB cuts it out). Playing it before RW's run has started (too far ahead of him; the keeper collects).
- **teaches:** A straight pass for a diagonal run beats a high line. Read whether the 9's marker followed.
- **passes allowed:** 1. Return: no.
- **variants:** line height (x = 10 to 18); keeper position; whether the marker follows the 9.
- **sources:** [FIFA balls in behind the defence](https://fifatrainingcentre.com/en/game/game-insights/balls-in-behind-the-defence.php), [Coaches' Voice, the No.8 role (Modric moving the ball over or around centre-backs)](https://learning.coachesvoice.com/cv/number-8-football-tactics-henderson-kroos-modric-iniesta/)

---
## C. Settled possession against a low block

The opponent sits deep (`block: low`, often `541`), with the back line near x = 38 and the midfield line near x = 28. There is no space behind them. The 8 creates through angle, tempo, half-space deliveries and timed runs into the box.

### The Underlap
- **id:** `underlap-and-cutback`
- **phase / zone:** v low block / right half-space into the box
- **situation:** The winger is holding the touchline and pinning their left-back. You give it to him and run the inside channel between full-back and centre-back. That's the underlap. He returns it into your run, and you're at the edge of the six-yard box with a cut-back to make.
- **setup:** me (26, 14), on the ball, facing +x.
- **key teammates:** RW at (32, 28) plays a first-time ground pass into your run when you pass x = 36 inside his full-back (a scripted return toward (44, 15)). Us 9 attacks the near post (47, 4) from 2.0 s. Us 10 arrives at the penalty spot (41, 0) at 3.0 s. LW at the back post (46, -10).
- **key opponents:** `541`, low. Their left wing-back is tight on RW. Their right-sided CB of three is slow to follow your run (reacts 0.6 s late). Their midfield five track runners poorly.
- **good options:** (1) Pass to RW, run, take the return, then a first-time cut-back to the 10 at the spot. (2) The cut-back to LW at the back post if their CBs drop onto the 10.
- **traps:** The cut-back to the 9 at the near post, who is marked. A shot from the tight angle. Running before the pass (no space to receive the return in).
- **teaches:** Pin the full-back with the winger and attack the gap inside him. The best final pass goes backwards, toward the penalty spot.
- **passes allowed:** 2-3. Return: yes (RW).
- **variants:** CB reaction time; which arriving runner is free; whether their winger tracks your run.
- **sources:** [Sky Sports, De Bruyne and the half-space](https://www.skysports.com/football/news/11679/11806750/kevin-de-bruyne-and-the-half-space-manchester-city-s-key-weapon), [ESPN, the pullback](https://africa.espn.com/football/insider/story/_/id/40141000/how-pullback-followed-messi-barcelona-changed-premier-league), [Analytics FC, cutback metrics](https://analyticsfc.co.uk/blog/2021/04/28/developing-new-metrics-cutbacks/)
- **vs existing `edge`:** in `edge` you are the receiver of the cut-back. Here you make the run and the cut-back.

### The De Bruyne Zone
- **id:** `half-space-whipped-ball`
- **phase / zone:** v low block / right half-space, 25-30 m out
- **situation:** You receive in the right half-space, facing goal, with a moment of time. Their back line is still dropping. A whipped, low, driven ball into the space between their keeper and the defenders, with runners attacking it, is worth more than another sideways pass.
- **setup:** me (28, 16), facing the server, receiving on the half-turn. Service: RB at (18, 26) plays a ground pass at 0.6 s.
- **key teammates:** us 9 sprints from (38, 4) to (48, 2) from 1.0 s. LW runs from (36, -20) to the back post (48, -6) from 1.2 s. Us 10 holds at the edge (34, -2).
- **key opponents:** `541`, low. Back line retreating from x = 38 to x = 44 between 0 and 2 s. Their keeper at (51, 0) comes for crosses within 6 m. Their left wing-back closes you from 1.4 s.
- **good options:** (1) A lofted, low and driven pass early (by about 1.8 s) into the gap at about (47, 2) for the 9, or toward the back post for LW. (2) The 10 at the edge if their wing-back blocks the cross lane.
- **traps:** Waiting until the line has settled (the ball is cleared or claimed). A floated ball near the keeper. A square pass inside to the 10, who is screened.
- **teaches:** Deliver from the half-space while the defence is still moving. Put the ball where keeper and defenders can't both reach it.
- **passes allowed:** 1. Return: no.
- **variants:** retreat speed of their line; keeper starting depth; which runner gets the better start.
- **sources:** [Sky Sports, De Bruyne and the half-space](https://www.skysports.com/football/news/11679/11806750/kevin-de-bruyne-and-the-half-space-manchester-city-s-key-weapon), [Spielverlagerung, half-space](https://spielverlagerung.com/glossary/pitch-zones/half-space/)
- **engine note:** a lofted ball "low and driven" needs a pass-height control; with only ground or lofted, use a lofted pass with a flat trajectory (see the blocked list).

### Before They Shift
- **id:** `one-touch-circulation`
- **phase / zone:** v low block / centre, 25 m out
- **situation:** The block has slid over to the right where the attack has been. The winger lays it back to you. If you play it first time to the left 8 in the far half-space, he's free for half a second before their block arrives. Take a touch and the shift is complete.
- **setup:** me (24, 8), facing the server. Service: RW at (32, 22) plays a ground pass at 0.6 s.
- **key teammates:** left 8 (us 10 in the engine's numbering) at (26, -14), facing goal. LB pushed to (32, -30).
- **key opponents:** `541`, low, shifted 8 m toward +z. They start shifting back toward the ball at 0.8 s and are fully across by 2.0 s. Their midfielder nearest you closes from 1.0 s.
- **good options:** (1) First-time ground pass to the left 8, who shoots or goes on with it. (2) First-time pass to LB if the left 8 is covered (random).
- **traps:** A controlling touch, after which the left 8 is closed down. A forced ball through the middle of the block.
- **teaches:** Against a low block, tempo is the weapon. The ball moves faster than the block can shift, but only first time.
- **passes allowed:** 1. Return: no.
- **variants:** shift speed (complete in 1.5 to 2.5 s); which far-side man is free; the angle of RW's lay-off.
- **sources:** [TFA, breaking a low block (circulation forces horizontal shifting)](https://totalfootballanalysis.com/article/tactical-theory-successfully-break-low-block-tactical-analysis-tactics), [FIFA switch of play ("move your opponent, not the ball")](https://fifatrainingcentre.com/en/game/game-analysis/in-possession/switch-of-play.php)

### Round the Screen
- **id:** `edge-wall-pass-shot`
- **phase / zone:** v low block / edge of the box, central
- **situation:** You're 30 m out facing goal, and their screening midfielder is in your shooting lane. The 9 has his back to goal on the edge of the area. Play it into him, run round the screen, and his first-time return gives you a shot from 18 m.
- **setup:** me (30, 4), on the ball, facing +x.
- **key teammates:** us 9 at (37, 1) with his back to goal returns a first-time pass toward (40, 6) if you've run past their screener. Us 10 at (32, -12). RW wide at (36, 28).
- **key opponents:** `541`, low. Their central screener at (33, 3) steps to you at 0.6 s. Their middle CB is tight on our 9. The other two CBs stay in the box.
- **good options:** (1) Into the 9, go round the screener, take the return, shoot first time low. (2) If the return is blocked, lay it wide to RW.
- **traps:** Shooting from 30 m through the screener (blocked). A pass into the 9 before the screener steps (nothing gained). Taking a touch after the return (the CBs close).
- **teaches:** A wall pass turns a blocked 30-metre shot into a clean 18-metre one.
- **passes allowed:** 1-2, plus a shot. Return: yes (us 9).
- **variants:** when the screener steps; whether their CB lets the 9 turn; return weight.
- **sources:** [FIFA wall passes in tight spaces](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/create-and-finish/1v1plus-2-small-sided-game-wall-passes-in-tight-spaces.php)

### Up, Back, Through
- **id:** `up-back-through-final-third`
- **phase / zone:** v low block / centre to right channel, final third
- **situation:** You play into the 9, who drops and drags his centre-back with him. He sets it back to you, facing forward, and the space his marker left is now open for the right winger's diagonal run. Up, back, through.
- **setup:** me (24, 8), on the ball, facing +x.
- **key teammates:** us 9 drops from (38, 2) to (32, 4) at 0.3 s and returns your pass first time back to about (26, 8). RW starts at (36, 24) and runs a diagonal into the gap at (44, 10) from 1.8 s.
- **key opponents:** `442`, low. Them 4 follows our 9 out of the line. Their left-back is caught between RW and the overlapping RB at (30, 30). Their 6 closes you from 1.2 s.
- **good options:** (1) Into the 9, take the set, then a through ball into RW's diagonal through the gap the CB left. (2) If the CB didn't follow the 9, take the set and switch to the RB overlap.
- **traps:** A through ball on your first touch, before the 9 has dragged anyone (no gap). Shooting from 28 m with their 6 closing.
- **teaches:** Pull a defender out with a vertical pass, then play into the space he left.
- **passes allowed:** 2. Return: yes (us 9).
- **variants:** whether the CB follows; RW's or the 10's run; their 6's closing speed.
- **sources:** [TFA, up-back-through](https://totalfootballanalysis.com/article/coaching-up-back-through-tactical-analysis-tactics), [TFA, breaking a low block (between-the-lines occupation)](https://totalfootballanalysis.com/article/tactical-theory-successfully-break-low-block-tactical-analysis-tactics)

### Pull the Full-back
- **id:** `pull-the-full-back`
- **phase / zone:** v low block / wide right, corner of the box
- **situation:** You've drifted to the right edge of the box and received. Their left-back comes out to stop you. The moment he leaves the line, there's a gap between him and his centre-back, and the winger runs into it from the outside.
- **setup:** me (30, 23), facing the server. Service: RB at (20, 30) plays a ground pass at 0.7 s.
- **key teammates:** RW starts at (38, 30) and runs inside into the gap toward (46, 16) from 1.3 s. Us 9 at the near post (46, 4). Us 10 at the edge (32, 2).
- **key opponents:** `442`, low. Their left-back jumps out to you at 0.9 s. Their left CB is slow to cover the channel (reacts 0.4 to 0.8 s). Their left winger tracks RB.
- **good options:** (1) Ground through ball into RW's run in the gap; he cuts back or shoots. (2) If the full-back holds, the 10 at the edge.
- **traps:** A cross over everybody from a standing start (headers aren't ours to win here). Holding the ball until the full-back is on you.
- **teaches:** A defender stepping out of the line is the gap. Play into the space he came from.
- **passes allowed:** 1-2. Return: optional (RW cuts back to you at the edge).
- **variants:** the full-back steps or holds; the CB's cover time; RW or the 9 as the runner.
- **sources:** [TFA, breaking a low block (drawing the full-back out)](https://totalfootballanalysis.com/article/tactical-theory-successfully-break-low-block-tactical-analysis-tactics), [FIFA balls in behind the defence (opening-up runs)](https://fifatrainingcentre.com/en/game/game-insights/balls-in-behind-the-defence.php)

### Pick Your Cut-back
- **id:** `byline-choose-the-cutback`
- **phase / zone:** v low block / right byline, inside the box
- **situation:** The winger's pass has put you through on the right, and you're driving at the byline. Three runners are arriving: the 9 at the near post, the 10 at the penalty spot, and the left 8 at the edge. Their defenders are running back toward their own goal, so the ball across the face is hard to defend. Pick the right one.
- **setup:** me (42, 20), moving toward (49, 15) at 6 m/s, on the ball, facing roughly +x and inward.
- **key teammates:** us 9 to the near post (48, 4) from 0 s. Us 10 to the penalty spot (41, 1) from 0.6 s. The left 8 to the edge (34, -3) from 1.0 s.
- **key opponents:** `541`, low. Their CBs retreat toward goal. One CB always marks the near post. At random, their screening midfielder drops onto the spot runner or onto the edge runner.
- **good options:** (1) A ground cut-back to whichever of the spot or the edge is free, played toward the Golden Zone. (2) A shot only if the keeper over-commits to the near post.
- **traps:** The near-post ball (marked). Holding until you're on the byline and have no angle back. A lofted cross (their CBs are facing the ball).
- **teaches:** The pull-back against the defence's momentum is the most dangerous pass in football. Pick the runner who is free, not the closest.
- **passes allowed:** 1. Return: no.
- **variants:** which runner is free; your speed; the keeper's starting position.
- **sources:** [ESPN, the pullback](https://africa.espn.com/football/insider/story/_/id/40141000/how-pullback-followed-messi-barcelona-changed-premier-league), [Analytics FC, cutback metrics](https://analyticsfc.co.uk/blog/2021/04/28/developing-new-metrics-cutbacks/)

### Punish the Deep Block
- **id:** `long-shot-vs-deep-block`
- **phase / zone:** v low block / central, 22-25 m out
- **situation:** Their block has dropped so deep that nobody steps out to the edge of the box. The ball is laid back to you 23 m out, central, with a clear sight of goal. Every pass ahead is into a crowd. The shot is the right answer here, as long as nobody is coming out to block it.
- **setup:** me (28, 2), facing the server, arriving onto the ball. Service: us 10 at (34, 10) lays a ground pass back at 0.5 s.
- **key teammates:** us 9 inside the box at (44, 0) for rebounds. RW wide at (38, 28).
- **key opponents:** `541`, low. Back five at x = 43. The midfield four is at x = 36 and doesn't step (most of the time). At random, one midfielder steps out to block at 0.8 s.
- **good options:** If nobody steps: (1) a first-time or one-touch shot, low, toward the far corner. If one steps: (1) a pass out wide to RW, or slide the ball to the side and shoot round him.
- **traps:** A forced through ball into the crowd. Shooting through a blocker who is already set.
- **teaches:** A deep block concedes the edge of the box. Shoot when they let you, and pass when they come out.
- **passes allowed:** 1 or a shot. Return: no.
- **variants:** whether the blocker steps; the lay-off angle (open body or across the body); the keeper's position.
- **sources:** [Coaches' Voice, the No.8 role (distance shooting)](https://learning.coachesvoice.com/cv/number-8-football-tactics-henderson-kroos-modric-iniesta/), [TFA, breaking a low block](https://totalfootballanalysis.com/article/tactical-theory-successfully-break-low-block-tactical-analysis-tactics)

### Back-Post Chip
- **id:** `back-post-chip`
- **phase / zone:** v low block / right half-space to the far post
- **situation:** Their back line is so narrow that their right-back has tucked in beside his centre-backs. Our left winger is standing behind him on the far side, unmarked. A chip over the top to the back post gives him a volley or a cushion-and-finish.
- **setup:** me (30, 14), facing the server. Service: us 6 at (20, 4) plays a ground pass at 0.7 s.
- **key teammates:** LW drifts from (36, -24) to (46, -14) from 0.5 s, behind their right-back's back. Us 9 is in the middle at (45, 0) to occupy the CBs.
- **key opponents:** `541`, low, very narrow (wing-backs at |z| = 12). Their right wing-back is ball-watching and turns late. Their nearest midfielder closes you at 1.2 s.
- **good options:** (1) A lofted pass to the back post at about (47, -13) for LW. (2) The 9's feet if his marker has turned to look at LW.
- **traps:** A ground ball across the box (blocked by the narrow line). A chip that's too deep, which the keeper takes.
- **teaches:** A narrow block leaves the far side empty. Go over the top of it, not through it.
- **passes allowed:** 1. Return: no.
- **variants:** narrowness (|z| 10 to 15); keeper depth; when the far-side defender turns.
- **sources:** [FIFA switch of play (the far side against a narrow, organised defence)](https://fifatrainingcentre.com/en/game/game-analysis/in-possession/switch-of-play.php), [Coaches' Voice, switches of play](https://learning.coachesvoice.com/cv/switches-of-play-football-tactics-explained/)

---
## D. Transition after winning the ball

We've just won the ball. Their shape is still the shape they had for attacking, with full-backs high and midfield open. The 8's first or second pass decides whether this becomes a chance.

### Diagonal First
- **id:** `regain-diagonal-first-pass`
- **phase / zone:** transition, our regain / central, middle third
- **situation:** Our 6 has nicked it and the ball breaks to you facing forward. The 9 is straight ahead with a centre-back touching him. The left winger stayed high on the far side and is already running into the space their right-back has left. Go diagonal, not straight.
- **setup:** me (-10, 4), facing +x, on the ball, moving at 3 m/s.
- **key teammates:** LW at (8, -26) runs from 0.3 s into the space behind their right-back, toward (26, -20). Us 9 at (10, 0) is marked. RW at (6, 26) is level with his full-back.
- **key opponents:** `4231`, transitioning. Their right-back is caught high at (4, -22) and turning. Their CB is tight on the 9. Their 10 counter-presses you from 0.8 s.
- **good options:** (1) A diagonal ball into LW's run, lofted if their CB is in the lane, otherwise a ground through ball. (2) Into RW's feet, which is safe progression.
- **traps:** The vertical pass into the 9 (his CB steps in front). Carrying the ball until the counter-press arrives.
- **teaches:** After a regain, a diagonal forward pass beats a vertical one. The space is where their full-back used to be.
- **passes allowed:** 1-2. Return: optional (LW can cut back to you if you follow).
- **variants:** which winger stayed high; their full-back's recovery speed; counter-press timing.
- **sources:** [Spielverlagerung, rest attack (diagonal over vertical after a regain)](https://spielverlagerung.com/2022/06/16/tactical-theory-rest-attack%ef%bf%bc/), [FIFA, the counter-attack](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php)

### Three on Two
- **id:** `3v2-commit-then-pass`
- **phase / zone:** transition / central, attacking half
- **situation:** You're carrying it over halfway: you, the 9 and the right winger against their two centre-backs, with their 6 chasing behind. Run at them until one commits, then give it to the man he left. Too early and nobody commits. Too late and their 6 catches you.
- **setup:** me (2, 2), on the ball, facing +x, moving at 6 m/s.
- **key teammates:** us 9 runs from (6, -8) to (30, -6) from 0 s. RW runs from (4, 24) to (30, 14) from 0 s.
- **key opponents:** `442`, back line broken. Them 4 at (20, 6) and them 5 at (20, -6) backpedal. The CB nearer the ball steps to you when you're within 12 m. Them 6 chases from (-6, 0) at 7 m/s.
- **good options:** (1) Carry until a CB commits, then pass to the runner on his side (ground through ball). (2) If neither commits by 20 m out, shoot from about 20 m or slip the 9.
- **traps:** Passing on the first touch with both CBs still set (they cover both runners). Carrying into the CB's tackle.
- **teaches:** In an overload, the carrier's job is to fix a defender. The pass comes after he commits.
- **passes allowed:** 1-2, plus a shot. Return: yes (whichever runner receives can square it back to you).
- **variants:** which CB commits; their 6's chase speed; whether RW's run is offside (that needs offside; see the blocked list).
- **sources:** [FIFA, the counter-attack](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php)
- **vs existing `counter`:** that type is about the first forward pass. This one is about carrying to fix a defender.

### Wait for the Run
- **id:** `counter-hold-for-the-runner`
- **phase / zone:** transition / central, middle third
- **situation:** You're on the counter, but the 9 has drifted beyond their last defender and the through ball isn't on yet. Hold it, carry it, wait for him to come back level, and play it as he goes again.
- **setup:** me (6, 8), on the ball, facing +x, moving at 4 m/s.
- **key teammates:** us 9 at (28, 0) is beyond their line. He drifts back to (22, 0) by 1.5 s, then sprints in behind from 2.0 s. RW at (14, 26) is held up by his full-back.
- **key opponents:** `442`, back line recovering at x = 22. Their 8 chases you from behind from 1.0 s and arrives at about 3.5 s.
- **good options:** (1) Through ball between 2.0 and 3.0 s into the 9's run. (2) If their 8 is about to arrive, the safe pass wide to RW.
- **traps:** Playing it before 1.5 s, when the 9 is beyond the line (in the engine: the ball goes behind a man who's flat-footed and the keeper collects). Waiting past 3.5 s and getting tackled from behind.
- **teaches:** A counter has a rhythm. Delay a beat and give the runner time to reset.
- **passes allowed:** 1. Return: no.
- **variants:** the 9's reset timing; the chaser's speed; the line height.
- **sources:** [FIFA balls in behind the defence (passer-runner synchronisation, staying onside)](https://fifatrainingcentre.com/en/game/game-insights/balls-in-behind-the-defence.php)
- **engine note:** this becomes a much sharper lesson with real offside (see the blocked list).

### High Regain
- **id:** `high-regain-instant-decision`
- **phase / zone:** transition, regain in their half / edge of the D
- **situation:** Our 9 has harried their centre-back into a bad pass and it pops to you 25 m out. Their defence is in pieces for about two seconds. Shoot now, or slip the winger who's already running behind? Either way, decide in one touch.
- **setup:** me (28, 6), receiving a loose ball. Service: a "loose" ball from (31, 3) rolling to you at 0.3 s (a scripted ground pass from them 4, standing in for the miscontrol).
- **key teammates:** RW runs from (34, 22) to (46, 10) from 0.2 s. Us 9 at (36, -4), recovering from his press.
- **key opponents:** `4231`, disorganised. Them 5 at (40, -2). Them 6 recovers toward you from (22, 2) at 0.6 s. Their keeper at (51, 0).
- **good options:** (1) A first-time through ball for RW if their CB is drawn to you. (2) A first-time shot if the lane to goal is clear.
- **traps:** A controlling touch, after which their 6 blocks. A square pass to the 9, who is still off balance.
- **teaches:** A high turnover is worth the most in the first two seconds. Act first time.
- **passes allowed:** 1 or a shot. Return: no.
- **variants:** whether the CB steps to you; RW's run angle; their 6's recovery.
- **sources:** [FIFA, the counter-attack](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php), [FIFA passing the press](https://fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/passing-the-press.php)

### Over the Turning Line
- **id:** `deep-regain-long-ball`
- **phase / zone:** transition, deep regain / our half, right half-space
- **situation:** Their attack broke down and you pick up the loose ball in our half. Their back four was pushed up to halfway and is turning now. The right winger is already sprinting. A lofted ball into the space behind their left-back, weighted so their keeper can't come and claim it, puts him through.
- **setup:** me (-26, 10), on the ball, facing +x.
- **key teammates:** RW runs from (-4, 26) to (30, 18) from 0 s at 8 m/s. Us 9 runs from (-2, 0) to (26, 0) from 0.4 s.
- **key opponents:** `433`, back line turning at x = -2. Their keeper at (36, 0) sweeps for balls landing beyond x = 30. Their 8 closes you from 1.0 s.
- **good options:** (1) A lofted pass to land at about (22, 20), ahead of RW, short of the keeper. (2) A lofted pass toward the 9's run, if their CB is caught square.
- **traps:** An overhit ball that the keeper sweeps up. A short pass into midfield, where their counter-press wins it back.
- **teaches:** Against a turning back line, the weight of the long pass matters as much as its direction.
- **passes allowed:** 1. Return: no.
- **variants:** keeper position (x 30 to 40); runner speed; whether their full-back turns fast or slow.
- **sources:** [FIFA balls in behind the defence (the gap between the back line and the keeper)](https://fifatrainingcentre.com/en/game/game-insights/balls-in-behind-the-defence.php), [FIFA, the counter-attack](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php)

### Change the Point
- **id:** `counter-switch-far-side`
- **phase / zone:** transition / right half-space to the far side, attacking half
- **situation:** The counter has gone up the right and their recovering players have all sprinted to that side. The winger lays it back to you. The left winger is alone 40 m away. One pass across and it's a 1v1 with grass behind.
- **setup:** me (10, 10), facing the server. Service: RW at (22, 26) plays a ground pass back at 0.5 s.
- **key teammates:** LW at (24, -24), unmarked, runs toward (36, -20) from 0.8 s. Us 9 at (30, 6) occupies two CBs.
- **key opponents:** `442`, recovering. Six of them are on the ball side (|z| > 0). Their right-back is caught at (20, -6) and needs 2.5 s to get across.
- **good options:** (1) A first-time or one-touch lofted switch to LW. (2) A ground pass to the 9 if his CB has gone to cover the far side.
- **traps:** Playing back into RW (they're waiting for it). Taking two touches while their right-back gets across.
- **teaches:** In transition, the far side empties first. Switch before they rebalance.
- **passes allowed:** 1-2. Return: optional (LW can square back).
- **variants:** their right-back's recovery time; whether the switch is lofted or a ground pass inside first; the angle of RW's lay-off.
- **sources:** [Coaches' Voice, switches of play](https://learning.coachesvoice.com/cv/switches-of-play-football-tactics-explained/), [FIFA switch of play (against a disorganised defence)](https://fifatrainingcentre.com/en/game/game-analysis/in-possession/switch-of-play.php)
- **vs existing `switch`:** that one is a settled switch from the full-back. This one is a quick switch in transition, through the 8.

### The Door Is Shut
- **id:** `counter-not-on-keep-it`
- **phase / zone:** transition that has died / central, middle third
- **situation:** We won it, but they recovered fast: five men behind the ball and only our 9 ahead. The counter is gone. The right decision is to slow it down: back to the 6 or across to the full-back, and set up the attack instead of giving the ball away.
- **setup:** me (0, 6), on the ball, facing +x.
- **key teammates:** us 6 at (-10, 0), open. RB at (-6, 28). Us 9 at (20, 0), isolated against two.
- **key opponents:** `442`, recovered into a compact mid block by 0.5 s. Them 8 closes you from 1.0 s. Their CBs flat at x = 22.
- **good options:** (1) Pass to us 6 or RB and retain. (2) A short pass to a teammate in support, then reposition.
- **traps:** A hopeful through ball to the 9 against two CBs. A dribble into their midfield four.
- **teaches:** Not every regain is a counter. Recognise when the door is shut, and keep the ball.
- **passes allowed:** 1-2. Return: yes (the 6 can return it).
- **variants:** how many recover (4 to 6); whether a winger is free after all (a counter is still on); press timing.
- **sources:** [FIFA, the counter-attack ("exploit space in behind, or use nearby attackers to continue possession")](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php)

### The Keeper's Throw
- **id:** `keeper-quick-throw`
- **phase / zone:** transition from our keeper / deep right
- **situation:** Our keeper has caught their cross and rolls it to you straight away. Half their team is still in our box. You turn on the ball and there's a 2v2 on halfway: our 9 and right winger against their last two defenders.
- **setup:** me (-36, 14), facing the keeper. Service: our keeper at (-48, 4) rolls a ground pass at 0.5 s.
- **key teammates:** us 9 at (-4, 0) and RW at (-6, 24). Both start running at 0.8 s.
- **key opponents:** `4231` that has just attacked. Two CBs at (0, -6) and (0, 6). Everyone else is in our half, and their nearest player is at (-34, 4), 2 m away. He tracks back toward you from 0.7 s.
- **good options:** (1) Turn and play a lofted ball into RW's run behind their CB (or the 9's run, whichever CB steps up). (2) A ground pass into the 9 to hold up, if both their CBs drop.
- **traps:** A slow first touch toward your own goal (their nearest man pounces). A short pass to a centre-back, which kills the transition.
- **teaches:** The keeper's quick release is a counter-attack. Turn fast and go early.
- **passes allowed:** 1. Return: no.
- **variants:** their CBs' depth; which of our forwards is better placed; how close their nearest player is.
- **sources:** [FIFA, the counter-attack](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php), [Spielverlagerung, rest attack](https://spielverlagerung.com/2022/06/16/tactical-theory-rest-attack%ef%bf%bc/)

---

## E. Escaping the counter-press

Here we've got the ball back, or just received it, and they are swarming to win it straight back. The first pass out of the pressure decides everything.

### First Pass Backwards
- **id:** `escape-first-pass-back`
- **phase / zone:** counter-press escape / central, middle third
- **situation:** The ball breaks to you facing your own goal and three of them are closing from in front. You can't see forward, but our 6 can. A first-time pass back to him, the man with a full view of the pitch, takes the whole press out.
- **setup:** me (6, 4), facing -x. Service: a loose ball from us 10 at (10, 2) rolling to you at 0.3 s.
- **key teammates:** us 6 at (-6, -2), facing forward and free. RB at (-4, 28) and LB at (-4, -28) for his next pass.
- **key opponents:** `4231`, counter-pressing. Them 6, them 10 and their nearest winger converge on you from 0.4 s and arrive by about 1.2 s.
- **good options:** (1) A first-time ground pass back to us 6. (2) A first-time pass sideways to RB, if their winger is coming from the left.
- **traps:** Turning (three men arrive). A blind first-time pass forward.
- **teaches:** Out of a counter-press, the first pass is often short and backwards, to the player who can see.
- **passes allowed:** 1-2. Return: optional (the 6 can set you again once the press is beaten).
- **variants:** the press direction; the presser arrival time; whether the 6 or a CB is the free man.
- **sources:** [FIFA passing the press](https://fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/passing-the-press.php)

### Lay It and Go
- **id:** `escape-wall-pass-runout`
- **phase / zone:** counter-press escape / right half-space, middle third
- **situation:** You've just won a loose ball and two of them are closing. The 10 is 8 m away, side-on. Play it into him and sprint out between the two pressers. His first-time return puts you facing an open midfield.
- **setup:** me (-2, 12), on the ball, facing +x.
- **key teammates:** us 10 at (4, 6) plays a first-time return into the space at (10, 14) if you've moved past the pressers. RW at (16, 28). Us 9 at (20, 0).
- **key opponents:** `442`, counter-pressing. Them 8 from (6, 14) and them 11 from (2, 22) close from 0.3 s. Them 6 is 10 m away and slow to react.
- **good options:** (1) Into the 10, run out, take the return, then a pass to RW or into the 9. (2) Into the 10 and let him turn, if the pressers follow you.
- **traps:** Holding the ball (two men arrive). Passing into the 10 and standing still.
- **teaches:** The wall pass is the quickest way out of a two-man trap. Pass and run through the gap they leave.
- **passes allowed:** 2. Return: yes (us 10).
- **variants:** the pressers' angles; whether them 6 closes the 10; return timing.
- **sources:** [FIFA wall passes in tight spaces](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/create-and-finish/1v1plus-2-small-sided-game-wall-passes-in-tight-spaces.php), [FIFA passing the press (play between the pressers)](https://fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/passing-the-press.php)

### Drive and Release
- **id:** `escape-drive-commit-release`
- **phase / zone:** counter-press escape / central, our half
- **situation:** Only one of them is pressing you. If you carry straight at him, a second presser has to come off his man to help. That man is now free. Release it to him the moment the second presser commits.
- **setup:** me (-14, 2), on the ball, facing +x.
- **key teammates:** us 10 at (2, -8), marked by them 8 (zonally). RW at (6, 26). Us 6 at (-20, -4).
- **key opponents:** `442`, counter-pressing. Them 9 presses you from 0.3 s. Them 8 leaves the 10 to double up when you carry within 8 m of him.
- **good options:** (1) Carry 5-6 m, draw them 8, then a ground pass to the 10, now free. (2) If them 8 doesn't come, keep carrying and play to RW.
- **traps:** Passing to the 10 straight away, while them 8 still marks him. Carrying too far, into the double team.
- **teaches:** A driving carry pulls a second defender. Give it to the man he left.
- **passes allowed:** 1-2. Return: optional.
- **variants:** the trigger distance for them 8; their 9's press speed; a free man on the left or on the right.
- **sources:** [FIFA passing the press ("a decisive driving dribble")](https://fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/passing-the-press.php), [The Football Analyst, attracting the pressure](https://the-footballanalyst.com/?p=8424)

### Shield and Wait
- **id:** `escape-shield-for-support`
- **phase / zone:** counter-press escape / wide right, middle third
- **situation:** You win the ball near the touchline with one man on your back. Nobody is in a support position yet: the right-back is still running up and the 6 is 15 m away. Shield it, move away from the presser for a second, and pass when the support angle is there.
- **setup:** me (4, 26), on the ball, facing -z (toward the touchline, inward-ish).
- **key teammates:** RB runs from (-12, 30) to (-2, 30) from 0.2 s and arrives at 1.4 s. Us 6 moves from (-6, 8) to (0, 14) from 0.4 s and arrives at 1.6 s.
- **key opponents:** `4231`. Their winger is tight on you (pressFrom 0). Their full-back closes from (14, 28) from 1.0 s to make it 2v1.
- **good options:** (1) Shield, then pass to us 6 after he arrives (an inside pass gets you away from the touchline). (2) A short pass back to RB.
- **traps:** A pass at 0 s (nobody there; it goes out or is intercepted). Waiting past 2.2 s (the full-back arrives).
- **teaches:** Sometimes the right first pass is a second away. Keep the ball until a teammate gives you an angle.
- **passes allowed:** 1-2. Return: optional.
- **variants:** support arrival time; the second presser's timing; which teammate arrives first.
- **sources:** [FIFA passing the press (composure, survive the pressure, a short pass)](https://fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/passing-the-press.php), [Breaking The Lines, pressing traps (the touchline as an extra defender)](https://breakingthelines.com/@btl/pressing-traps-explained-how-winning-possession-in-high-risk-zones-turns-matches)

### Out the Back Door
- **id:** `escape-long-switch`
- **phase / zone:** counter-press escape / deep right
- **situation:** We've won it back on the right of our own half and their counter-press has flooded that side. Every short option is covered. Our left-back is standing alone on the far touchline. A lofted pass first time, or after one touch, gets the ball out of the press and into 40 m of space.
- **setup:** me (-20, 18), receiving a loose ball. Service: RB at (-24, 26) pokes it to you (ground) at 0.3 s.
- **key teammates:** LB at (-14, -30), unmarked. LW at (4, -28). Us 6 at (-24, 6) is marked.
- **key opponents:** `433`, counter-pressing, overloaded to the right. Their 8 and winger close you from 0.5 s. The far side is empty except their winger at (0, -18).
- **good options:** (1) A lofted switch to LB. (2) A lofted pass to LW if their winger has tucked in.
- **traps:** A short pass to us 6 (marked, and their 9 is waiting). Trying to play out locally.
- **teaches:** If the press overloads one side, leave that side. The switch is the escape.
- **passes allowed:** 1. Return: no.
- **variants:** where their far winger stands; the pressers' timing; LB or LW as the target.
- **sources:** [FIFA playing out centrally (switches against the press)](https://www.fifatrainingcentre.com/en/practice/elite-sessions/in-possession/playing-out-centrally.php), [Coaches' Voice, switches of play](https://learning.coachesvoice.com/cv/switches-of-play-football-tactics-explained/)

---
## F. Final-third creation

These play against a mid-to-high line in their half: there's space behind, or a defender who has to make a choice. The problems are about timing, runner selection and the right type of final pass.

### Read the Line
- **id:** `read-the-line`
- **phase / zone:** final third v a set back four / central, 30 m out
- **situation:** Two runners are going. The 9 bends a diagonal run between their left centre-back and left-back, and the 10 is already standing beyond their last man. Play the man who is onside, at the moment his run starts.
- **setup:** me (16, 8), on the ball, facing +x.
- **key teammates:** us 9 starts at (28, 0) and runs a diagonal toward (40, 12) from 1.0 s. Us 10 at (31, -8) is already 1 m beyond their line (offside) and drifts back onside at 2.5 s.
- **key opponents:** `442`, mid, back line at x = 30, stepping up 2 m at 1.5 s. Their 6 closes you from 1.2 s.
- **good options:** (1) A ground through ball into the 9's diagonal channel run between 1.0 and 1.6 s, before the line steps. (2) If you miss that window, recycle or wait for the 10 to come back onside.
- **traps:** The ball to the 10 while he's offside. A ball to the 9 after the line has stepped up (he's now offside or caught). A lofted pass (the keeper is at x = 44 and claims it).
- **teaches:** Through balls are about timing against the line, not just the gap.
- **passes allowed:** 1. Return: no.
- **variants:** which runner is offside; when the line steps up; the 9's run angle.
- **sources:** [FIFA balls in behind the defence (straight pass, diagonal run; staying onside)](https://fifatrainingcentre.com/en/game/game-insights/balls-in-behind-the-defence.php)
- **engine note:** needs an offside check at the moment of the pass (see the blocked list).

### Far-Side Blindside
- **id:** `far-side-blindside-run`
- **phase / zone:** final third / right half-space to the far channel
- **situation:** All their defenders are watching you on the right. The left winger starts a straight run from wide, on the blind side of their right-back, who is facing the ball. A diagonal through ball from you meets that straight run in behind.
- **setup:** me (20, 14), facing the server. Service: RB at (10, 28) plays a ground pass at 0.6 s.
- **key teammates:** LW starts at (28, -26) and runs straight toward (44, -18) from 1.0 s. Us 9 at (32, 2) holds both CBs.
- **key opponents:** `442`, mid. Line at x = 32, shifted 6 m toward +z. Their right-back faces the ball and reacts to LW 0.6 s late. Their 8 closes you from 1.4 s.
- **good options:** (1) A lofted or driven diagonal into LW's path at about (42, -18). (2) The 9's feet if his CB follows LW.
- **traps:** A ball to the near side, where the block is. Playing it before LW starts his run (their right-back sees it coming).
- **teaches:** A diagonal pass for a straight run on the blind side beats a defender who is watching the ball.
- **passes allowed:** 1. Return: no.
- **variants:** their right-back's reaction; when LW starts; the shift size.
- **sources:** [FIFA balls in behind the defence (diagonal pass, straight run; body facing the ball)](https://fifatrainingcentre.com/en/game/game-insights/balls-in-behind-the-defence.php), [UEFA, finding space between the lines](https://www.uefa.com/uefachampionsleague/news/029f-1f1f7f9745be-b4346e769d91-1000--champions-league-performance-insights-finding-space-between)

### Set It for the Shooter
- **id:** `back-to-goal-layoff-for-shot`
- **phase / zone:** final third / edge of the box, back to goal
- **situation:** The winger fires a pass into you at the edge of the box with your back to goal and a centre-back on your shoulder. You can't turn. The 10 is arriving behind you, facing goal. A one-touch lay-off into his path gives him a shot.
- **setup:** me (33, 4), facing the server (-x and outward). Service: RW at (28, 24) plays a firm ground pass at 0.7 s.
- **key teammates:** us 10 runs from (20, -4) to (28, 0) from 0.4 s and shoots first time if your lay-off reaches him. Us 9 at (42, -4).
- **key opponents:** `442`, mid. Them 4 is tight on your back (pressFrom 0.5). Their 6 is 3 m behind the 10 and closing.
- **good options:** (1) A first-time ground lay-off into the 10's stride. (2) If their 6 gets to the 10, lay it back to RW.
- **traps:** Turning (tackled). A heavy touch. A lay-off behind the 10's run (he has to stop and their 6 blocks).
- **teaches:** With your back to goal at the edge, your job is the set, not the shot.
- **passes allowed:** 1. Return: optional (the 10 can return it if blocked).
- **variants:** server side; the closing speed of their 6; whether them 4 is tight or 2 m off (if 2 m off, you can turn and shoot).
- **sources:** [FIFA third-player combinations (the bounce pass)](https://www.fifatrainingcentre.com/en/game/game-analysis/in-possession/third-player-combinations.php), [TFA, up-back-through](https://totalfootballanalysis.com/article/coaching-up-back-through-tactical-analysis-tactics)

### Feed the One-v-One
- **id:** `feed-the-isolated-winger`
- **phase / zone:** final third / right half-space to wide right
- **situation:** Our right winger is one against one with their left-back, and the left-back has no cover: their nearest midfielder has been dragged inside. Get the ball to the winger's feet quickly, before the cover arrives. A combination here only lets them recover.
- **setup:** me (18, 12), facing the server. Service: us 6 at (6, 2) plays a ground pass at 0.6 s.
- **key teammates:** RW at (26, 28), isolated 1v1. He takes on his man and crosses or cuts in. Us 9 at (34, 0).
- **key opponents:** `442`, mid. Their left-back at (30, 26). Their left winger, the cover, is at (16, 4), tucked in, and recovers wide from 1.5 s. Their 8 closes you from 1.2 s.
- **good options:** (1) A first-time or one-touch ground pass to RW's feet before 1.5 s. (2) If the cover is already there, keep it and recycle.
- **traps:** A one-two with the 10 (slow; the cover arrives). A through ball behind the full-back while he's deep (he wins the race).
- **teaches:** An isolated winger is an advantage only while he's isolated. Get it to him fast.
- **passes allowed:** 1. Return: optional (RW can cut back).
- **variants:** when the cover recovers; the full-back's depth; RW's feet or the run.
- **sources:** [FIFA switch of play (forcing 1v1 situations)](https://fifatrainingcentre.com/en/game/game-analysis/in-possession/switch-of-play.php), [TFA, breaking a low block (wide overloads)](https://totalfootballanalysis.com/article/tactical-theory-successfully-break-low-block-tactical-analysis-tactics)

### Short and Long
- **id:** `opposite-movements-short-long`
- **phase / zone:** final third / central, 30 m out
- **situation:** The 9 checks short and the 10 runs long past him. Their centre-back has to choose: follow the 9 (the 10 is free in behind), or hold (the 9 is free to turn). One look before the ball arrives tells you which.
- **setup:** me (14, 4), facing the server. Service: us 5 at (0, -10) plays a ground pass at 0.6 s.
- **key teammates:** us 9 checks from (32, 0) to (24, 0) from 0.6 s. Us 10 runs from (26, -6) to (40, -2) from 1.0 s.
- **key opponents:** `4231`, mid, line at x = 32. At random, them 4 follows our 9 or holds. Their 6 closes you from 1.4 s.
- **good options:** If he follows: (1) a through ball for the 10. If he holds: (1) a ground pass into the 9's feet, who turns.
- **traps:** The 9's feet when the CB followed (he's under pressure and loses it). A through ball when the CB held (he cuts it out).
- **teaches:** Two opposite movements put one defender in a no-win spot. Read him and play the other man.
- **passes allowed:** 1-2. Return: optional (the 9 can lay it back).
- **variants:** the CB's choice; who goes short and who goes long; when their 6 closes.
- **sources:** [FIFA balls in behind the defence (dropping off, runs in behind)](https://fifatrainingcentre.com/en/game/game-insights/balls-in-behind-the-defence.php), [FIFA movement to receive](https://www.fifatrainingcentre.com/en/game/performance-analysis/football-language-analysis/movement-to-receive.php)
- **vs `pocket-cb-steps-or-not`:** there, you are in the pocket and the CB is stepping to you. Here, you are the passer reading the CB's reaction to two other players.

### Drive and Slip
- **id:** `drive-the-gap-slip-the-nine`
- **phase / zone:** final third / central pocket
- **situation:** You've got the ball and the space between their lines is open in front of you. Carry it in. Sooner or later a centre-back has to step out to stop you, and when he does, the 9 runs into the space he has left.
- **setup:** me (8, 4), on the ball, facing +x.
- **key teammates:** us 9 at (30, 2) starts his run in behind when a CB steps (scripted to react 0.3 s after the step). RW at (24, 26).
- **key opponents:** `442`, mid. Midfield line beaten (x = 6). Back line at x = 30. Them 4 steps to you when you're within 10 m. Their 6 chases from behind at 6.5 m/s.
- **good options:** (1) Carry until the CB steps, then a ground through ball into the 9's run through the gap. (2) If nobody steps by 22 m out, shoot.
- **traps:** Passing before anyone steps (no gap). Carrying into the CB.
- **teaches:** Carry the ball into space until someone has to leave his post. Then use the post he left.
- **passes allowed:** 1, or a shot. Return: no.
- **variants:** the step trigger distance; whether the 9 or RW runs; the chaser's speed.
- **sources:** [TFA intelligent movements of midfielders (Iniesta: check in, split the defenders on the dribble)](https://totalfootballanalysis.com/article/tactical-theory-the-intelligent-movements-of-elite-midfielders-tactical-analysis-tactics), [FIFA game situations for central midfielders (purposeful carrying)](https://www.fifatrainingcentre.com/en/practice/talent-coach-programme/position-specific-training/game-situations-developing-central-midfielders.php)

### First Time or Never
- **id:** `first-time-through-ball`
- **phase / zone:** final third / right half-space, under pressure from behind
- **situation:** The 6 plays it into you as their midfielder closes from behind. The 9 is already running and the window lasts one touch. A first-time through ball puts him in. Take a touch, and either the run is offside or you're closed down.
- **setup:** me (18, 12), facing the server. Service: us 6 at (4, 4) plays a ground pass at 0.6 s.
- **key teammates:** us 9 runs from (30, 4) to (44, 8) from 0.9 s.
- **key opponents:** `442`, mid, line at x = 30. Their 8 closes you from behind from 0.7 s and arrives at about 1.6 s. Their keeper at x = 46.
- **good options:** (1) A first-time through ball into the 9 (open body: aim before the ball arrives, using the "click before a pass reaches you" input). (2) If you mistime it, recycle to the 6.
- **traps:** Controlling first (the run dies and their 8 is on you).
- **teaches:** Some passes only exist first time. Look before the ball arrives so your first touch can be the pass.
- **passes allowed:** 1. Return: no.
- **variants:** the presser's arrival; the run start; the pass angle (the 9 on the left or the right of you).
- **sources:** [FIFA third-player combinations (speed and minimal touches)](https://www.fifatrainingcentre.com/en/game/game-analysis/in-possession/third-player-combinations.php), [FIFA receiving on the half-turn (scan before receiving)](https://fifatrainingcentre.com/en/practice/talent-coach-programme/build-and-progress/passing-circuit-midfielders-receiving-on-the-half-turn.php)

---

## G. Restarts and second balls

You never take the set piece. You receive from it, or pick up what comes out of it.

### Second Wave
- **id:** `corner-second-ball-edge`
- **phase / zone:** set-piece second ball / edge of the box
- **situation:** Our corner is headed out and the ball rolls to you on the edge of the D. Their defenders are sprinting out to push the line up, and they are leaving our centre-backs standing offside behind them. You can shoot if the lane is clear. Or you can recycle to the corner-taker, who is moving back onside on the wing to cross again.
- **setup:** me (32, 6). Service: a loose ball from their CB's clearance at (42, 2) rolling to you (ground) at 0.4 s.
- **key teammates:** RW, the corner-taker, moves from (52, 33) to (40, 28) from 0.2 s. Us 4 and us 5 at (46, ±4) jog back out. Us 10 at (30, -12).
- **key opponents:** `442`, set-piece shape: eight in the box stepping up to x = 38 by 1.5 s. One of them closes you from 0.6 s.
- **good options:** (1) A first-time shot if the closer is still more than 4 m away. (2) A pass wide to RW to re-deliver (the corner second wave). (3) Us 10 on the far side.
- **traps:** A pass back into the box to our centre-backs (offside once the line steps up). A controlling touch, which lets the closer block.
- **teaches:** Most corner goals come from the second ball. Shoot or recycle quickly, and don't play to the men they've just left offside.
- **passes allowed:** 1 or a shot. Return: optional (RW).
- **variants:** where the clearance lands; closer timing; whether their line steps up.
- **sources:** [TFA, second-wave corners](https://totalfootballanalysis.com/set-piece-analysis/second-wave-corners-set-piece-analysis-tactics)

### The Short Corner
- **id:** `short-corner-receiver`
- **phase / zone:** set piece / right corner of the box
- **situation:** The winger takes the corner short to you. Two of their players rush out of the box to close you down. That leaves the box short, and it gives the winger a return ball with a better angle.
- **setup:** me (46, 28), facing the corner. Service: RW at (52, 33) plays a ground pass at 0.8 s.
- **key teammates:** RW steps infield to (46, 32) after passing and takes a return if you play it. Us 9 at the near post (48, 4). Us 4 at the penalty spot (41, 0). Us 10 at the edge (34, 4).
- **key opponents:** `541`, set-piece shape. Two of them rush out from (44, 18) at 0.9 s. Their line holds at x = 46.
- **good options:** (1) If both rush you, a one-two back to RW, who has the angle for a cut-back. (2) If only one comes, a ground pass to the 10 at the edge, who shoots. (3) A lofted ball to the far post if their line has stepped.
- **traps:** A slow cross into a set zonal line. Dribbling into the two closers.
- **teaches:** A short corner changes the angle and pulls defenders out of the box. Use whoever they leave.
- **passes allowed:** 1-2. Return: yes (RW).
- **variants:** how many rush out; whether their line steps up; the 10's position.
- **sources:** [TFA, second-wave corners (the taker re-delivers; cut-backs)](https://totalfootballanalysis.com/set-piece-analysis/second-wave-corners-set-piece-analysis-tactics)

### Throw-in Under Pressure
- **id:** `throw-in-back-to-thrower`
- **phase / zone:** set piece (throw-in) / wide right, middle third
- **situation:** The right-back throws it to you. Their full-back and winger squeeze you against the touchline. Nobody is marking the thrower once he's thrown it. Give it straight back to him and he has time to play forward.
- **setup:** me (8, 29), facing the thrower. Service: RB at (4, 34) throws to your feet (scripted lofted ball with a short flight) at 0.7 s.
- **key teammates:** RB steps onto the pitch to (2, 30) after the throw, unmarked. Us 6 at (-4, 14).
- **key opponents:** `442`. Their winger is tight on you from behind, and their full-back closes from (16, 26) from 0.8 s. Their 8 cuts the inside lane to the 6.
- **good options:** (1) A first-time pass back to RB. (2) A ground pass inside to us 6 only if their 8 isn't in the lane.
- **traps:** Turning down the line into the full-back. A pass inside to the 6 that their 8 is baiting.
- **teaches:** At a throw-in the thrower is the free man. Use him.
- **passes allowed:** 1-2. Return: optional.
- **variants:** their 8's position; whether their winger marks the thrower (then turn); throw height.
- **sources:** [Breaking The Lines, pressing traps (touchline)](https://breakingthelines.com/@btl/pressing-traps-explained-how-winning-possession-in-high-risk-zones-turns-matches), [The Analyst, England's throw-in routines](https://theanalyst.com/articles/england-throw-in-routines-croatia/)

### Throw-in Decoys
- **id:** `throw-in-decoy-runs`
- **phase / zone:** set piece (throw-in) / wide right, attacking half
- **situation:** It's a throw-in in their half. The 9 comes short and pulls their 6 with him. The winger darts toward the byline and their centre-back follows. That leaves you free in the space they've emptied. The thrower finds you there, facing forward, and the right-back makes a run on the blind side of their full-back.
- **setup:** me (24, 22), facing the thrower. Service: RW, as the thrower at (22, 34), throws at 1.2 s.
- **key teammates:** us 9 comes short from (34, 6) to (26, 28) at 0.4 s, dragging their 6. Us 10 runs toward the byline (44, 28) at 0.4 s, dragging their CB. RB comes from (10, 30) and runs on the blind side of their full-back into (40, 22) from 1.4 s.
- **key opponents:** `442`, seven of them drawn toward the touchline. Their 6 follows the 9 and one CB follows the 10. Their left-back watches the ball.
- **good options:** (1) A first-time through ball into RB's blindside run. (2) A turn and a pass inside to the 9, now behind his marker.
- **traps:** Giving it back to the thrower (wastes the decoys). A cross from 25 m with nobody in the box.
- **teaches:** Decoy runs move defenders. The ball goes into the space they leave.
- **passes allowed:** 1-2. Return: optional.
- **variants:** which decoy drags whom; whether their full-back reads the blindside run; the throw timing.
- **sources:** [The Analyst, England's throw-in routines v Croatia](https://theanalyst.com/articles/england-throw-in-routines-croatia/)

### Quick Free Kick
- **id:** `quick-free-kick-forward`
- **phase / zone:** set piece (quick restart) / central, middle third
- **situation:** We win a free kick on halfway. The 6 taps it to you at once, while half their team is still complaining to the referee. For about two seconds there's a forward pass into the 10, who is unmarked between the lines. After that, they're set.
- **setup:** me (2, 6), facing the taker. Service: us 6 at (-2, 2) plays a short ground pass at 0.4 s.
- **key teammates:** us 10 at (18, -4), unmarked. Us 9 at (28, 2) runs in behind from 1.0 s.
- **key opponents:** `4231`. Everyone is standing still, and they recover to shape between 1.5 and 2.5 s (them 6 back to (12, -2) by 2.0 s).
- **good options:** (1) A ground pass into the 10 before 1.8 s. (2) A lofted pass into the 9 in behind if their CB is facing the ball.
- **traps:** Taking two touches (the shape closes). Playing it back to the 6 (the quick free kick was for nothing).
- **teaches:** A quick restart is worth something only if the next pass is forward and fast.
- **passes allowed:** 1. Return: no.
- **variants:** how fast they recover; the free man (10 or RW); the restart position.
- **sources:** [FIFA, the counter-attack (the first pass forward with pace and purpose)](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php)
- **note:** an inferred scenario; no source covers this exact case.

### The Knockdown
- **id:** `long-goal-kick-second-ball`
- **phase / zone:** set-piece second ball (our long goal kick) / central, middle third
- **situation:** Our keeper goes long to the 9, who wins the header. The knockdown drops to you, about 6 m from him. Their midfield is facing its own goal and running back. Play forward quickly, before they turn round.
- **setup:** me (6, 6). Service: a loose ball from the 9's knockdown at (12, 2) rolling to you at 0.4 s (a scripted ground pass from the 9).
- **key teammates:** RW runs from (16, 26) toward (32, 20) from 0.3 s. Us 10 at (14, -10). Us 9 recovers his feet and spins from 0.8 s.
- **key opponents:** `442`, mid, with their midfield caught facing backwards. Their 6 turns to you from 0.8 s. Their CB, who went up for the header, is out of the line until 1.6 s.
- **good options:** (1) A through ball into the 9's spin or RW's run through the gap their CB left. (2) A ground pass into the 10's feet.
- **traps:** A pass back to our CBs (wasting the territory the long ball won). Holding until their 6 is on you.
- **teaches:** The second ball is where long balls are won. Play forward before their midfield turns.
- **passes allowed:** 1-2. Return: optional.
- **variants:** where the knockdown lands; their CB's recovery; which runner is free.
- **sources:** [UEFA, setting the press (going longer against high pressure)](https://www.uefa.com/uefachampionsleague/news/028a-1a1bf5c2d303-4a5106d81f09-1000--champions-league-performance-insights-setting-the-press), [TFA, second-wave corners (second-ball principles)](https://totalfootballanalysis.com/set-piece-analysis/second-wave-corners-set-piece-analysis-tactics)
- **engine note:** the 9's header is part of the service only. The player never heads the ball.

---

## H. Game state: chasing a goal, protecting a lead

These need the season layer to pass in the score and the minute, so the referee can value risk differently. The same pass is right at 0-0 and wrong at 1-0 in the 89th minute.

### Ninetieth Minute
- **id:** `chasing-early-ball-in`
- **phase / zone:** chasing a goal (0-1, 88') / right half-space, middle third
- **situation:** We're a goal down with two minutes left. They've dropped into a 5-4-1 on the edge of their box. Recycling the ball is the patient answer, and it's the wrong one now. Get it into the box early, to the 9 and the centre-back who has gone up front, while their line is still settling.
- **setup:** me (10, 12), facing the server. Service: us 6 at (0, 0) plays a ground pass at 0.6 s.
- **key teammates:** us 9 at (38, -4) and us 4 (pushed up) at (38, 6) attack the space between the keeper and their line from 1.0 s. LW at (36, -24).
- **key opponents:** `541`, low, back line at x = 40. Nobody presses you until 2.0 s.
- **good options:** (1) A lofted ball into the box at about (46, 0) early, before 1.8 s. (2) A lofted switch to LW to cross from the far side.
- **traps:** A pass back to the 6 (time runs out, and the moment is scored as a loss in this game state). A short pass into the 5-4-1 wall.
- **teaches:** The game state changes the right answer. When chasing, risk is cheap.
- **passes allowed:** 1-2. Return: optional.
- **variants:** minutes left (the moment limit shrinks with it); whether our CB is up; their line height.
- **sources:** [The FA, how to coach game management](http://www.thefa.com/bootroom/resources/coaching/how-to-coach-game-management)
- **engine note:** teammates can't head the ball, so the lofted ball needs a "contest" outcome in the box: a chance or a clearance, rolled on position.

### Last Kick
- **id:** `chasing-last-kick-shoot`
- **phase / zone:** chasing a goal (0-1, 90+3') / edge of the box
- **situation:** It's the last kick of the game. The ball comes to you 22 m out with a defender closing. There's a pass to the winger, but by the time he does anything the whistle will have gone. Shoot.
- **setup:** me (30, 4), facing the server. Service: us 10 at (36, 12) lays a ground pass back at 0.4 s. The moment limit is 3.5 s and the HUD shows the stoppage-time clock.
- **key teammates:** RW at (40, 24), free. Us 9 in the box at (44, -2).
- **key opponents:** `541`, low. One of them closes you from 0.5 s and arrives at 1.6 s.
- **good options:** (1) A first-time or one-touch shot.
- **traps:** The pass to RW: correct at 60', but here the clock ends the moment before he can cross. Taking a touch into the closer.
- **teaches:** Know the clock. The last action has to be the one that can score.
- **passes allowed:** 0-1 (a shot is expected). Return: no.
- **variants:** time left (2.5 to 4 s); the closer's timing; the shooting angle.
- **sources:** [The FA, how to coach game management](http://www.thefa.com/bootroom/resources/coaching/how-to-coach-game-management)
- **note:** an inferred scenario; the FA page covers game management in general, not this exact case.

### Take It to the Corner
- **id:** `protecting-ball-into-the-corner`
- **phase / zone:** protecting a lead (1-0, 87') / right half-space, middle third
- **situation:** We're a goal up and they're pushing everyone forward. You win the ball with their whole team ahead of you. The pass that kills the game isn't a through ball. It's a lofted pass into the corner channel for the winger, who can shield it by the flag for 30 seconds.
- **setup:** me (0, 14), on the ball, facing +x.
- **key teammates:** RW runs from (14, 26) toward the corner (44, 30) from 0.3 s. Us 9 at (20, 0) is alone against two CBs.
- **key opponents:** `433`, committed forward. Their back line has only two players, at (16, ±6), plus a full-back recovering. Their 8 counter-presses you from 0.6 s.
- **good options:** (1) A lofted pass into the corner channel for RW. (2) Retain: back to us 6.
- **traps:** A through ball into the 9 against two CBs (loses the ball in central areas). A dribble at their counter-press.
- **teaches:** With a lead late on, take the ball where it's hardest to win back and furthest from your goal.
- **passes allowed:** 1. Return: no.
- **variants:** the score margin; how far their full-back has recovered; minutes left.
- **sources:** [The FA, how to coach game management](http://www.thefa.com/bootroom/resources/coaching/how-to-coach-game-management)
- **note:** the FA page supports late-game possession management in general. Taking the ball to the corner flag is standard practice, but none of the pages opened for this catalogue covers it directly.

### Keep It
- **id:** `protecting-keep-the-ball`
- **phase / zone:** protecting a lead (1-0, 85') / middle third, central and right
- **situation:** We're a goal up and they're pressing desperately, man-for-man. Your job isn't to create anything. Keep the ball for ten seconds: short passes, returns, and moving to give angles. Any forward pass is a bonus, and any turnover is a disaster.
- **setup:** me (-6, 8), facing the server. Service: us 5 at (-20, -6) plays a ground pass at 0.6 s.
- **key teammates:** us 6 at (-12, -2), RB at (-8, 28) and us 4 at (-22, 6). Each returns the ball to you if you move into a free angle (scripted return passes).
- **key opponents:** `4231`, high, man-oriented and aggressive (every pressFrom about 0.3 s). Their 10 is on you.
- **good options:** (1) Short, simple passes and move for the return. Three completed passes in 10 s is a win. (2) A forward pass only into a teammate who is clearly free.
- **traps:** A long hopeful ball (gives it back). A pass across the face of our box. Holding on and getting tackled.
- **teaches:** Possession is a way to defend. When you're winning late, the ball is safest with you.
- **passes allowed:** 3. Return: yes (every pass).
- **variants:** press intensity; which teammate is man-marked; the moment length (8 to 12 s).
- **sources:** [The FA, how to coach game management (maintain possession in the middle third to protect a lead)](http://www.thefa.com/bootroom/resources/coaching/how-to-coach-game-management)

### Their Keeper's Up
- **id:** `keeper-up-for-corner`
- **phase / zone:** protecting a lead or level (late) / deep, our half
- **situation:** It's their last-minute corner and their keeper has come up for it. The clearance falls to you on the edge of our box. Their goal is empty 80 m away and the keeper is sprinting back. Shoot from your own half, or play the 9 in to walk it into the net?
- **setup:** me (-34, 4), facing +x. Service: the clearance from us 4 at (-44, 2), a ground pass rolling to you at 0.3 s.
- **key teammates:** us 9 starts at (-4, 0) and sprints toward their goal from 0.4 s. Their last defender is at (-8, 4).
- **key opponents:** their keeper runs back from (-40, -6) at 7 m/s from 0.5 s. All their outfield players are in our half. One of them closes you from 0.8 s.
- **good options:** (1) A lofted pass into the 9's run, into the space beyond their last defender. (2) A long shot at the empty goal only if their keeper is still behind you (x < -20) when you strike.
- **traps:** A shot from 85 m after their keeper is already past halfway. A short pass out to a teammate in our half (wastes it).
- **teaches:** Even the wild moments have a right answer. Read where the keeper is before you go for glory.
- **passes allowed:** 1 or a shot. Return: no.
- **variants:** the keeper's start and speed; the 9's start; whether you're 1-0 up or 1-1.
- **sources:** [FIFA, the counter-attack](https://www.fifatrainingcentre.com/en/game/game-analysis/transition-to-attacking/the-counter-attack.php)
- **note:** a rare, spectacular moment. Draw it at most once a season.

### Not Across Your Own Box
- **id:** `protecting-no-square-in-own-box`
- **phase / zone:** protecting a lead (1-0, 89') / deep, our right half-space
- **situation:** You've picked the ball up on the corner of our box and their striker is closing. The left centre-back is free across the face of goal. It's the most tempting pass on the pitch and the worst one: an interception there is a goal. Go up the line into the channel, or play it back to the keeper's safe side.
- **setup:** me (-38, 18), facing the server. Service: RB at (-44, 28) plays a ground pass at 0.5 s.
- **key teammates:** us 5 at (-44, -10), free across the box. RW at (-14, 30) and us 9 at (-6, 4) for a ball up the line. Our keeper at (-50, 4).
- **key opponents:** `4231`, chasing. Their 9 closes you from 0.6 s. Their 10 lurks at (-36, 2), in the lane across the box.
- **good options:** (1) A lofted pass up the line toward RW or into the channel for the 9. (2) A ground pass back to RB if he's free.
- **traps:** The square pass across our box to us 5 (their 10 intercepts, a 1v1 with the keeper). A dribble out under pressure.
- **teaches:** Some passes are never worth the risk. Never square it across your own box.
- **passes allowed:** 1. Return: no.
- **variants:** where their 10 is lurking; the press arrival; whether RW is free for a ground pass.
- **sources:** [Breaking The Lines, pressing traps (the baited "safe pass")](https://breakingthelines.com/@btl/pressing-traps-explained-how-winning-possession-in-high-risk-zones-turns-matches), [The FA, how to coach game management](http://www.thefa.com/bootroom/resources/coaching/how-to-coach-game-management)

---
## Ideas the engine blocks or weakens

These are worth building engine support for. Each one is either missing from the catalogue or only half-served by it.

1. **No offside.** `read-the-line`, `counter-hold-for-the-runner`, `corner-second-ball-edge` and the RW variant of `3v2-commit-then-pass` all lean on it. The minimum fix is a referee check at the moment of the kick: the receiver is beyond the second-last defender and the ball, in their half. That would also make a whole family of trap moments possible (the runner who went too early).
2. **No "let it run".** A pass aimed at you is controlled automatically, so the dummy (`the-dummy`) can't be played, and neither can the Lukaku-style dummy on a cut-back across the six-yard box (cut for that reason). A "don't take it" input, or not auto-controlling while you're moving away from the ball, would unlock both.
3. **Only one-step services.** The data format gives one server and one pass. `third-man-off-the-nine` and `blindside-third-man-run` need a chain (CB to 9, then 9 to me). That can be written as script steps, but it would help to have a `service: [{from, to, at}]` list.
4. **No conditional services or returns.** `out-of-the-cover-shadow` (serve only if the lane is clear), `keeper-wall-pass-man-for-man` and `bounce-and-spin` (return only once you've moved off your marker) need conditions in the script ("if the lane from A to me is clear", "if me is more than 3 m from marker X"). The current timed `script` entries can express this in code, but the data schema can't.
5. **Teammates don't pass to each other on cue.** Wing-triangle third-man moves (8 into the winger, who bounces it into the full-back's overlap) were left out, because after the player's pass only the AI decides where it goes. A per-moment "on receive, X passes to Y" hook would allow them.
6. **No pass-height control.** The low, whipped ball between keeper and line (`half-space-whipped-ball`) and a disguised clipped ball both need something between "ground" and "lofted". A hold-length-to-height mapping on the lofted pass would cover it.
7. **No headers.** Crosses into the box (`chasing-early-ball-in`, back-post deliveries) can only end with a teammate's volley or chest-and-shoot. The game needs at least an abstract "aerial contest" roll for teammates. Classic 8 scenarios that were cut for this reason: knock-downs from your own header, and the far-post cross for a headed finish.
8. **No game state in the referee.** Group H only makes sense if the score and minute change how a moment is scored (a back pass is a loss when chasing, and possession is a win when protecting). That has to come from `MomentSpec` from the season layer.
9. **No feints or disguise.** Shaping to pass one way and playing the other (Modric's outside-of-the-foot pass, a no-look pass) isn't an input. These were cut.
10. **No shielding mechanics.** `escape-shield-for-support` relies on "moving with the ball" being enough to keep a single presser off. If the tackle model takes the ball from any player who is closed down, that moment will feel unfair. The tackle model may need a body-between-man-and-ball check.

---

## Summary table

| id | phase | zone | passes | difficulty |
|---|---|---|---|---|
| `third-man-off-the-nine` | build-up v high press | deep right half-space | 1-2 | 3 |
| `bounce-and-spin` | build-up v high press | deep centre | 2 (return) | 2 |
| `out-of-the-cover-shadow` | build-up v high press | deep right half-space | 1 | 2 |
| `drop-into-the-back-line` | build-up v high press | deep, between RCB and RB | 1-2 | 3 |
| `touchline-trap` | build-up v high press | deep wide right | 1-2 | 4 |
| `keeper-wall-pass-man-for-man` | build-up v man-for-man press | deep, edge of our box | 2 (return) | 4 |
| `bait-and-release` | build-up v high press | deep centre | 1-2 | 4 |
| `split-and-switch-back-foot` | build-up v high press | deep centre | 1 | 3 |
| `pocket-cb-steps-or-not` | v mid block | central pocket | 1-2 | 3 |
| `inverted-8-drifts-wide` | v mid block | wide right, middle third | 1-2 | 3 |
| `diagonal-split-pass` | v mid block | right to left half-space | 1 | 2 |
| `blindside-third-man-run` | v mid block | central pocket, from deep | 1-2 | 4 |
| `the-dummy` | v mid block | central, middle third | 1-2 (return) | 5 |
| `nothing-on-recycle` | v mid block | right half-space | 1-3 (return) | 2 |
| `2v1-with-the-overlap` | v mid block | wide right, middle third | 1-2 | 3 |
| `one-two-round-the-six` | v mid block | central, middle third | 2-3 (return) | 2 |
| `feet-or-behind` | v mid block, high line | central, middle third | 1 | 3 |
| `underlap-and-cutback` | v low block | right half-space into box | 2-3 (return) | 3 |
| `half-space-whipped-ball` | v low block | right half-space, 25-30 m | 1 | 4 |
| `one-touch-circulation` | v low block | centre, 25 m | 1 | 3 |
| `edge-wall-pass-shot` | v low block | edge of box, central | 1-2 + shot (return) | 3 |
| `up-back-through-final-third` | v low block | centre to right channel | 2 (return) | 3 |
| `pull-the-full-back` | v low block | wide right, box corner | 1-2 | 3 |
| `byline-choose-the-cutback` | v low block | right byline, in box | 1 | 3 |
| `long-shot-vs-deep-block` | v low block | central, 22-25 m | 1 or shot | 2 |
| `back-post-chip` | v low block | right half-space to far post | 1 | 3 |
| `regain-diagonal-first-pass` | transition | central, middle third | 1-2 | 2 |
| `3v2-commit-then-pass` | transition | central, attacking half | 1-2 + shot | 3 |
| `counter-hold-for-the-runner` | transition | central, middle third | 1 | 4 |
| `high-regain-instant-decision` | transition (high regain) | edge of the D | 1 or shot | 3 |
| `deep-regain-long-ball` | transition (deep regain) | our half, right half-space | 1 | 3 |
| `counter-switch-far-side` | transition | right half-space to far side | 1-2 | 2 |
| `counter-not-on-keep-it` | transition (dead) | central, middle third | 1-2 (return) | 2 |
| `keeper-quick-throw` | transition from keeper | deep right | 1 | 2 |
| `escape-first-pass-back` | counter-press escape | central, middle third | 1-2 | 1 |
| `escape-wall-pass-runout` | counter-press escape | right half-space | 2 (return) | 3 |
| `escape-drive-commit-release` | counter-press escape | central, our half | 1-2 | 3 |
| `escape-shield-for-support` | counter-press escape | wide right, middle third | 1-2 | 4 |
| `escape-long-switch` | counter-press escape | deep right | 1 | 2 |
| `read-the-line` | final third | central, 30 m | 1 | 5 |
| `far-side-blindside-run` | final third | right half-space to far channel | 1 | 4 |
| `back-to-goal-layoff-for-shot` | final third | edge of box, back to goal | 1 | 2 |
| `feed-the-isolated-winger` | final third | right half-space to wide | 1 | 2 |
| `opposite-movements-short-long` | final third | central, 30 m | 1-2 | 4 |
| `drive-the-gap-slip-the-nine` | final third | central pocket | 1 or shot | 3 |
| `first-time-through-ball` | final third | right half-space | 1 | 4 |
| `corner-second-ball-edge` | set-piece second ball | edge of box | 1 or shot | 3 |
| `short-corner-receiver` | set piece (corner) | right corner of box | 1-2 (return) | 3 |
| `throw-in-back-to-thrower` | set piece (throw-in) | wide right, middle third | 1-2 | 1 |
| `throw-in-decoy-runs` | set piece (throw-in) | wide right, attacking half | 1-2 | 3 |
| `quick-free-kick-forward` | set piece (quick restart) | central, middle third | 1 | 2 |
| `long-goal-kick-second-ball` | second ball (long goal kick) | central, middle third | 1-2 | 2 |
| `chasing-early-ball-in` | chasing a goal | right half-space, middle third | 1-2 | 3 |
| `chasing-last-kick-shoot` | chasing a goal | edge of box | 0-1 (shot) | 1 |
| `protecting-ball-into-the-corner` | protecting a lead | right half-space, middle third | 1 | 2 |
| `protecting-keep-the-ball` | protecting a lead | middle third | 3 (return) | 4 |
| `keeper-up-for-corner` | late game | deep, our half | 1 or shot | 3 |
| `protecting-no-square-in-own-box` | protecting a lead | deep, our right half-space | 1 | 2 |
