import { type MomentResult, type MomentSpec, emptyStats } from '../shared/types';
import { type P, angDiff, clamp, dist, p } from './math';
import type { Moment } from './scenarios';
import { type Actor, HALF_L, type MatchEvent, threat } from './sim';

type Primary =
  | { kind: 'pass'; to: Actor; lines: number; gain: number; swing: number; through: boolean }
  | { kind: 'cutout'; by: Actor }
  | { kind: 'robbed'; by: Actor }
  | { kind: 'won'; from: Actor; how: 'tackle' | 'interception' }
  | { kind: 'teamWon' }
  | { kind: 'goal'; far: boolean }
  | { kind: 'saved' }
  | { kind: 'offside'; by: Actor }
  | { kind: 'blocked'; by: Actor }
  | { kind: 'wide'; speculative: boolean }
  | { kind: 'gaveAway' }
  | { kind: 'missedReceive'; by: Actor }
  | { kind: 'bypassed' }
  | { kind: 'kept' }
  | { kind: 'slow' }
  | { kind: 'idle' };

/** Watches a moment's events, decides when it is over, and turns what you did into a rating change. */
export class Referee {
  stats = emptyStats();
  delta = 0;
  endAt: number | null = null;
  teamGoal = false;
  conceded = false;
  private primary: Primary = { kind: 'idle' };
  private myPass: { from: P; long: boolean; through: boolean } | null = null;
  private receivedT: number | null = null;
  private tackledAt = -1;
  private passedTo: Actor | null = null;
  private followUp: 'none' | 'key' | 'assist' = 'none';
  private received = false;
  private served = false;
  /** The player's completed passes in this moment, against the moment's pass budget. */
  private chain = 0;
  private away = false;
  private oppPasses = 0;
  private lastShotXg = 0;
  private startedGoal = false;

  constructor(
    private mo: Moment,
    private spec: MomentSpec,
  ) {}

  private get m() {
    return this.mo.match;
  }

  private end(after: number) {
    const at = this.m.t + after;
    if (this.endAt === null || at < this.endAt) this.endAt = at;
  }

  /** Shoulder checks: head turned well away from the ball, then back, before you have it. */
  look(lookYaw: number) {
    const m = this.m;
    // Checks count before every pass that comes to him, not just the first.
    const incoming = m.ball.intended === m.me && !m.ball.owner;
    const counting = incoming || (this.mo.receiving ? !this.received : m.t < 3);
    if (!counting) return;
    const toBall = Math.atan2(-(m.ball.pos.x - m.me.pos.x), -(m.ball.pos.z - m.me.pos.z));
    const dev = Math.abs(angDiff(lookYaw, toBall));
    if (!this.away && dev > 1.3) {
      this.away = true;
      this.stats.scans++;
    } else if (this.away && dev < 0.7) this.away = false;
  }

  event(e: MatchEvent) {
    const m = this.m;
    const me = m.me;
    switch (e.type) {
      case 'kick': {
        if (e.by !== me) {
          if (m.ball.intended === me) this.served = true;
          if (this.passedTo && e.by === this.passedTo && e.kind === 'shot' && this.followUp === 'none') {
            this.followUp = 'key';
            this.stats.xa += xg(e.by.pos);
          }
          return;
        }
        if (this.receivedT !== null) {
          const held = m.t - this.receivedT;
          this.stats.timeOnBall += held;
          if (held < 0.12 && e.kind !== 'shot') this.stats.firstTimePasses++;
          this.receivedT = null;
        }
        if (e.kind === 'shot') {
          this.stats.shots++;
          this.lastShotXg = xg(me.pos);
          this.stats.xg += this.lastShotXg;
          this.end(3);
        } else {
          this.stats.passes++;
          const long = e.kind === 'lofted' || (m.ball.meet ? dist(me.pos, m.ball.meet) > 30 : false);
          if (long) this.stats.longPasses++;
          if (e.through) this.stats.throughBalls++;
          this.myPass = { from: { ...me.pos }, long, through: e.through };
        }
        return;
      }
      case 'control': {
        const by = e.by;
        if (by === me) {
          if (!this.received) this.received = true;
          // Back on the ball in a sequence: the move is alive again, so any provisional end is off.
          if (this.chain > 0 && this.chain < this.mo.passes && this.primary.kind === 'pass') {
            this.endAt = null;
            m.feedMe = false;
          }
          // His own pass back at his feet (off a defender, or a ball nobody took): it never reached anyone,
          // so a later loss is him being robbed, not that pass cut out.
          this.myPass = null;
          this.stats.touches++;
          this.stats.receptions++;
          this.receivedT = m.t;
          // Taking it off an opponent (not via your own tackle) is an interception.
          if (e.from && e.from.team === 1 && this.tackledAt !== m.t) {
            this.stats.interceptions++;
            if (this.mo.kind === 'press') this.win(e.from, 'interception');
          }
          return;
        }
        if (this.stats.shots && e.from === me && by.team === 1 && !by.isGK && this.primary.kind === 'idle') {
          this.delta -= 0.05;
          this.primary = { kind: 'blocked', by };
          this.end(1.0);
          return;
        }
        // A pass meant for you was taken by them.
        if (this.served && !this.received && e.from && e.from.team === 0 && by.team === 1 && this.primary.kind === 'idle') {
          this.primary = { kind: 'missedReceive', by };
          this.delta -= 0.2;
          this.end(1.2);
          return;
        }
        if (this.myPass && e.from === me) {
          const pass = this.myPass;
          const from = pass.from;
          this.myPass = null;
          if (by.team === 0) {
            this.stats.passesCompleted++;
            if (by.pos.x - from.x >= 10 || (by.pos.x > 17.5 && from.x <= 17.5)) this.stats.progressivePasses++;
            if (pass.long) this.stats.longPassesCompleted++;
            if (pass.through) this.stats.throughBallsCompleted++;
            const gain = threat(by.pos) - threat(from);
            const lines = m.actors.filter((a) => a.team === 1 && !a.isGK && a.pos.x > Math.min(from.x, by.pos.x) && a.pos.x < Math.max(from.x, by.pos.x)).length;
            const forward = by.pos.x - from.x > 3;
            this.delta += 0.05 + 3 * Math.max(0, gain) + (forward && lines >= 3 ? 0.15 : 0);
            this.primary = { kind: 'pass', to: by, lines: forward ? lines : 0, gain, swing: Math.abs(by.pos.z - from.z), through: pass.through };
            this.passedTo = by;
            this.chain++;
            // A through ball sends someone in on goal: that run is the move, not a return pass.
            if (this.chain < this.mo.passes && !pass.through) {
              // Passes left: teammates look to give it back. If it never comes, the move plays out.
              m.feedMe = true;
              this.end(7);
            } else {
              // His part is done: watch the move carry on for a few seconds; a shot from it still counts.
              m.feedMe = false;
              this.end(pass.through || by.pos.x > 20 ? 5 : 3.5);
            }
          } else {
            this.stats.turnovers++;
            this.delta -= from.x < 0 ? 0.5 : 0.35;
            this.primary = { kind: 'cutout', by };
            this.rollCounter(from);
            this.end(1.3);
          }
          return;
        }
        // After his pass the move belongs to his teammates: losing it there isn't on him.
        if (this.chain > 0 && by.team === 1 && e.from && e.from.team === 0 && e.from !== me) {
          m.feedMe = false;
          this.end(1.2);
          return;
        }
        if (this.mo.kind === 'press' && by.team === 0 && e.from && e.from.team === 1 && this.primary.kind === 'idle') {
          const close = dist(me.pos, e.from.pos) < 7;
          this.delta += close ? 0.2 : 0.05;
          this.primary = { kind: 'teamWon' };
          this.end(1.0);
          return;
        }
        if (this.mo.kind === 'press' && by.team === 1 && e.from && e.from.team === 1 && e.from !== by) {
          this.oppPasses++;
          if (this.primary.kind === 'idle' && (by.pos.x < me.pos.x - 6 || this.oppPasses >= 3)) {
            this.delta -= 0.25;
            this.primary = { kind: 'bypassed' };
            this.end(1.0);
          }
        }
        return;
      }
      case 'tackle': {
        if (e.by === me) {
          this.stats.tackles++;
          this.tackledAt = m.t;
          this.win(e.victim, 'tackle');
        } else if (e.victim === me) {
          this.stats.timesTackled++;
          this.receivedT = null;
          this.stats.turnovers++;
          this.delta -= 0.45;
          this.primary = { kind: 'robbed', by: e.by };
          this.rollCounter(me.pos);
          this.end(1.3);
        }
        return;
      }
      case 'goal': {
        if (e.team === 0) {
          this.teamGoal = true;
          if (e.scorer === me) {
            this.stats.goals++;
            this.stats.shotsOnTarget++;
            this.delta += 1.1;
            this.primary = { kind: 'goal', far: this.lastShotXg < 0.08 };
          } else if (this.passedTo && e.scorer === this.passedTo) {
            this.stats.assists++;
            this.followUp = 'assist';
          } else if (this.chain > 0) {
            // Not the final ball, but the move he started ended in a goal.
            this.delta += 0.3;
            this.startedGoal = true;
          }
        } else {
          this.conceded = true;
          this.delta -= 0.3;
        }
        // A goal sets its own beat (net, celebration, graphic) even if the shot asked for less.
        this.endAt = this.m.t + 3.2;
        return;
      }
      case 'save': {
        if (e.shooter === me) {
          this.stats.shotsOnTarget++;
          this.delta += 0.15 + this.lastShotXg * 0.3;
          this.primary = { kind: 'saved' };
        }
        this.end(1.4);
        return;
      }
      case 'offside': {
        if (e.passer === me) {
          this.stats.turnovers++;
          this.delta -= 0.2;
          this.myPass = null;
          this.primary = { kind: 'offside', by: e.by };
        }
        this.end(1.4);
        return;
      }
      case 'out': {
        if (e.last === me) {
          if (this.stats.shots && this.primary.kind !== 'goal') {
            const spec = this.lastShotXg < 0.05;
            this.delta -= spec ? 0.15 : 0.05;
            this.primary = { kind: 'wide', speculative: spec };
          } else if (this.primary.kind === 'idle' || this.myPass) {
            this.stats.turnovers++;
            this.delta -= 0.25;
            this.primary = { kind: 'gaveAway' };
          }
        }
        this.end(1.0);
        return;
      }
    }
  }

  private win(from: Actor, how: 'tackle' | 'interception') {
    if (this.primary.kind === 'won') return;
    this.delta += how === 'tackle' ? 0.4 : 0.45;
    this.primary = { kind: 'won', from, how };
    this.end(1.4);
  }

  /** A turnover can turn into a goal against; deeper and against better sides, more often. */
  private rollCounter(at: P) {
    const base = at.x < -20 ? 0.3 : at.x < 10 ? 0.12 : 0.04;
    if (this.m.rng.next() < base * (0.6 + this.spec.difficulty * 0.6)) {
      this.conceded = true;
      this.delta -= 0.3;
    }
  }

  /** Movement stats, called every simulation step. */
  track(dt: number) {
    const me = this.m.me;
    const sp = Math.hypot(me.vel.x, me.vel.z);
    const d = sp * dt;
    this.stats.distanceCovered += d;
    if (this.m.ball.owner === me) this.stats.distanceCarried += d;
    if (sp > 6.2) this.stats.sprintDistance += d;
    this.stats.topSpeed = Math.max(this.stats.topSpeed, sp);
  }

  /** Called every frame; returns true once the moment should stop. */
  tick() {
    const m = this.m;
    if (m.over && this.endAt === null) this.end(1.0);
    if (this.endAt === null && m.t >= this.mo.limit) {
      if (m.ball.owner === m.me) {
        this.delta -= 0.1;
        this.primary = { kind: 'slow' };
      } else if (this.mo.kind === 'press' && this.primary.kind === 'idle') {
        this.delta -= 0.05;
        this.primary = { kind: 'kept' };
      }
      this.endAt = m.t;
    }
    // Never cut a moment off while a pass to the player is still travelling.
    if (this.endAt !== null && m.t >= this.endAt && m.ball.intended === m.me && !m.ball.owner && !m.over && Math.hypot(m.ball.vel.x, m.ball.vel.z) > 0.5) this.endAt = m.t + 0.25;
    return this.endAt !== null && m.t >= this.endAt;
  }

  result(): MomentResult {
    if (this.receivedT !== null) {
      this.stats.timeOnBall += this.m.t - this.receivedT;
      this.receivedT = null;
    }
    const st = this.stats;
    st.xg = Math.round(st.xg * 100) / 100;
    st.xa = Math.round(st.xa * 100) / 100;
    st.distanceCovered = Math.round(st.distanceCovered);
    st.distanceCarried = Math.round(st.distanceCarried);
    st.sprintDistance = Math.round(st.sprintDistance);
    st.topSpeed = Math.round(st.topSpeed * 10) / 10;
    st.timeOnBall = Math.round(st.timeOnBall * 100) / 100;
    let delta = this.delta;
    if (this.mo.receiving || this.mo.kind === 'counter') delta += 0.04 * Math.min(this.stats.scans, 3);
    if (this.followUp === 'assist') delta += 0.8;
    else if (this.followUp === 'key') {
      this.stats.keyPasses++;
      delta += 0.25;
    }
    if (this.followUp !== 'none') this.stats.keyPasses = Math.max(this.stats.keyPasses, 1);
    delta = Math.round(clamp(delta, -1.2, 1.8) * 10) / 10;
    const outcome = delta >= 0.15 ? 'success' : delta <= -0.15 ? 'fail' : 'neutral';
    let summary = this.summary();
    if (this.conceded) summary += ', and they scored from it';
    return {
      kind: this.mo.kind,
      minute: this.spec.minute,
      outcome,
      summary,
      ratingDelta: delta,
      stats: this.stats,
      teamGoal: this.teamGoal,
      conceded: this.conceded,
    };
  }

  private summary(): string {
    const s = this.summaryCore();
    if (this.startedGoal) return `${this.chain > 1 ? `${this.chain}-pass move` : 'Started the move'}: it ended in a goal`;
    return this.chain > 1 && this.primary.kind === 'pass' ? `${this.chain}-pass move: ${s.charAt(0).toLowerCase()}${s.slice(1)}` : s;
  }

  private summaryCore(): string {
    const pr = this.primary;
    switch (pr.kind) {
      case 'pass': {
        const who = pr.to.label;
        let s: string;
        if (this.followUp === 'assist') return `Assist: found ${who}, who scored`;
        if (pr.through) s = `Through ball to ${who}`;
        else if (pr.lines >= 3) s = `Line-breaking pass to ${who}`;
        else if (pr.swing > 25) s = `Switched play to ${who}`;
        else if (pr.gain > 0.02) s = `Progressive pass to ${who}`;
        else if (pr.gain < -0.005) s = `Recycled it to ${who}`;
        else s = `Kept it simple with ${who}`;
        if (this.followUp === 'key') s += ', who got a shot away';
        return s;
      }
      case 'cutout':
        return `Pass cut out by ${pr.by.label}`;
      case 'robbed':
        return `Robbed by ${pr.by.label}`;
      case 'won':
        return pr.how === 'tackle' ? `Won it back from ${pr.from.label}` : `Read it and stepped in front of ${pr.from.label}`;
      case 'teamWon':
        return 'Your press forced the turnover';
      case 'goal':
        return pr.far ? 'Scored from distance' : 'Scored';
      case 'saved':
        return 'Shot saved by their keeper';
      case 'offside':
        return `Offside: ${pr.by.label} had gone too early`;
      case 'blocked':
        return `Shot blocked by ${pr.by.label}`;
      case 'wide':
        return pr.speculative ? 'Speculative shot, nowhere near' : 'Shot off target';
      case 'gaveAway':
        return 'Gave it away out of play';
      case 'missedReceive':
        return `The ball into you was cut out by ${pr.by.label}`;
      case 'bypassed':
        return 'They played through your press';
      case 'kept':
        return 'They kept the ball';
      case 'slow':
        return 'Took too long on the ball';
      case 'idle':
        return this.teamGoal ? 'Your side scored' : 'Nothing came of it';
    }
  }
}

/** Expected goals from a shot position: distance and the angle the goal mouth subtends. */
export function xg(at: P) {
  const gx = HALF_L;
  const a1 = Math.atan2(3.66 - at.z, gx - at.x);
  const a2 = Math.atan2(-3.66 - at.z, gx - at.x);
  const angle = Math.abs(a1 - a2);
  const d = dist(at, p(gx, 0));
  return clamp(1.1 * angle * Math.exp(-d / 14), 0.01, 0.8);
}
