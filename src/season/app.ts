// Season controller: owns the season state, routes between programme screens, and hands the
// screen to the engine for each moment. State is saved after every moment so a refresh resumes.
import './season.css';
import type { EngineApi, MomentResult, MomentSpec } from '../shared/types';
import { emptyStats } from '../shared/types';
import { CATALOGUE } from '../shared/moments';
import { applyPlayerKit, CLUBS, clubById, PLAYER_CLUB_ID, PLAYER_KITS } from './clubs';
import { buildSchedule, fixtureFor, type Schedule } from './fixtures';
import { type CardStat, renderCard, shareOrSave } from './card';
import { newSeed } from './rng';
import { fmtDist, matchGrade, matchStats, seasonGrade, seasonStats } from './stats';
import { SETTLING_IN, finalScore, form, leagueTable, matchRating, planMatch, scoreBefore, simulateFixture } from './sim';
import { clearSeason, loadPrefs, loadSeason, savePrefs, saveSeason, type PlayedMatch, type SeasonState } from './store';
import { openControls } from '../shared/controls';
import {
  endView,
  fulltimeView,
  playerSeason,
  practiceView,
  prematchView,
  SEASON_LENGTH,
  tableView,
  titleView,
} from './views';

const DEFAULT_SURNAME = 'Kroos';

export function startSeasonApp(root: HTMLElement, engine: EngineApi): void {
  root.classList.add('pg-root');
  let state: SeasonState | null = loadSeason();
  let schedule: Schedule | null = state ? buildSchedule(state.seed) : null;
  let actions: Record<string, () => void> = {};
  let busy = false;

  const prefs = loadPrefs();
  const playerClub = clubById(PLAYER_CLUB_ID);
  function dress(kit: number): void {
    prefs.kit = PLAYER_KITS[kit] ? kit : 0;
    applyPlayerKit(prefs.kit);
    root.style.setProperty('--club', playerClub.color);
    root.style.setProperty('--club-ink', inkOn(playerClub.color));
  }
  dress(prefs.kit);

  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!el || !root.contains(el)) return;
    actions[el.dataset.act ?? '']?.();
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    const formEl = e.target as HTMLFormElement;
    if (formEl.dataset.form !== 'new') return;
    const raw = String(new FormData(formEl).get('surname') ?? '').trim().replace(/\s+/g, ' ');
    newSeason(raw.slice(0, 18) || DEFAULT_SURNAME);
  });

  function render(html: string, acts: Record<string, () => void>): void {
    actions = { menu: () => title(false), controls: () => void openControls(), ...acts };
    root.innerHTML = html;
    root.classList.remove('hide');
    root.scrollTop = 0;
    engine.showIdle();
    root.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }

  function save(): void {
    if (state) saveSeason(state);
  }

  // ---- Screens ----

  function title(asking: boolean): void {
    render(
      titleView({
        save: state
          ? { surname: state.surname, club: clubById(state.clubId), matchday: state.matchday, done: state.matchday > SEASON_LENGTH }
          : null,
        defaultSurname: state?.surname ?? DEFAULT_SURNAME,
        clubName: playerClub.name,
        asking,
        kit: prefs.kit,
      }),
      {
        continue: resume,
        practice: () => practice(null),
        new: () => title(true),
        'cancel-new': () => title(false),
        ...Object.fromEntries(
          PLAYER_KITS.map((_, i) => [
            `kit-${i}`,
            () => {
              // Keep a half-typed name across the re-render.
              const typed = root.querySelector<HTMLInputElement>('#pg-surname')?.value;
              dress(i);
              savePrefs(prefs);
              title(asking);
              const input = root.querySelector<HTMLInputElement>('#pg-surname');
              if (input && typed !== undefined) input.value = typed;
              root.querySelector<HTMLElement>(`[data-act="kit-${i}"]`)?.focus({ preventScroll: true });
            },
          ]),
        ),
      },
    );
    if (asking) root.querySelector<HTMLInputElement>('#pg-surname')?.select();
  }

  function resume(): void {
    if (!state) return title(false);
    switch (state.phase) {
      case 'fulltime':
        return fulltime();
      case 'table':
        return table();
      case 'end':
        return seasonEnd();
      default:
        return prematch(null);
    }
  }

  function newSeason(surname: string): void {
    clearSeason();
    const seed = newSeed();
    state = {
      v: 1,
      seed,
      surname,
      shirt: 8,
      clubId: PLAYER_CLUB_ID,
      matchday: 1,
      phase: 'prematch',
      results: [],
      played: [],
      live: null,
    };
    schedule = buildSchedule(seed);
    save();
    prematch(null);
  }

  function prematch(error: string | null): void {
    const s = state!;
    const fx = fixtureFor(schedule!, s.matchday, s.clubId);
    const oppId = fx.home === s.clubId ? fx.away : fx.home;
    const rows = leagueTable(s.results);
    const positions = new Map(rows.map((r, i) => [r.clubId, { ...r, pos: i + 1 }]));
    const live = s.live
      ? {
          played: s.live.results.length,
          total: s.live.plan.moments.length,
          score: scoreBefore(s.live.plan, s.live.results, Math.min(s.live.results.length, s.live.plan.moments.length - 1)),
        }
      : null;
    render(
      prematchView({
        matchday: s.matchday,
        home: clubById(fx.home),
        away: clubById(fx.away),
        playerClub: clubById(s.clubId),
        opponent: clubById(oppId),
        positions,
        started: s.results.length > 0,
        opponentForm: form(s.results, oppId),
        ownForm: form(s.results, s.clubId),
        live,
        difficulty: planFor(s).difficulty,
        settlingIn: s.matchday <= SETTLING_IN ? SETTLING_IN : 0,
        error,
        dev: import.meta.env.DEV,
      }),
      {
        kickoff: () => void playMatch(),
        table,
        skip: devSkip,
      },
    );
  }

  // ---- Practice: random moments back to back against easy opponents until the player quits ----

  let pace = 1;

  function practice(session: MomentResult[] | null): void {
    render(practiceView({ session, pace }), {
      'practice-go': () => void practiceSession(),
      'pace-normal': () => {
        pace = 1;
        practice(session);
      },
      'pace-slow': () => {
        pace = 0.7;
        practice(session);
      },
    });
  }

  async function practiceSession(): Promise<void> {
    if (busy) return;
    busy = true;
    const playable = CATALOGUE.filter((d) => d.kind !== 'press');
    const played: MomentResult[] = [];
    // A shuffled bag, so nothing repeats until everything has come up once.
    let bag: typeof playable = [];
    root.classList.add('hide');
    try {
      for (;;) {
        if (!bag.length) bag = shuffle(playable);
        const def = bag.pop()!;
        // Game-state moments get the scoreline and late minute they're about.
        const [sf, sa] = def.state === 'chasing' ? [0, 1] : def.state === 'leading' ? [1, 0] : def.state === 'level' ? [1, 1] : [0, 0];
        const r = await engine.playMoment({
          kind: def.kind,
          momentId: def.id,
          minute: def.state ? 86 + Math.floor(Math.random() * 5) : 10 + Math.floor(Math.random() * 70),
          seed: newSeed(),
          club: playerClub,
          opponent: practiceOpponent(),
          home: true,
          scoreFor: sf,
          scoreAgainst: sa,
          difficulty: 0.08,
          matchday: 0,
          note: `Practice · ${played.length + 1}${pace < 1 ? ' · slower pace' : ''}`,
          pace,
          playerName: state?.surname ?? DEFAULT_SURNAME,
          quitLabel: 'End practice',
        });
        if (!r) break;
        played.push(r);
      }
    } catch (err) {
      console.error(err);
    }
    busy = false;
    practice(played);
  }

  /** A random side from the bottom five, so practice kits vary but opponents stay soft. */
  function practiceOpponent() {
    const weakest = CLUBS.filter((c) => c.id !== playerClub.id)
      .slice()
      .sort((a, b) => a.strength - b.strength)
      .slice(0, 5);
    return weakest[Math.floor(Math.random() * weakest.length)];
  }

  function planFor(s: SeasonState) {
    return s.live?.plan ?? planMatch(s.seed, s.matchday, s.clubId, fixtureFor(schedule!, s.matchday, s.clubId));
  }

  function specFor(s: SeasonState, i: number): MomentSpec {
    const { plan, results } = s.live!;
    const m = plan.moments[i];
    const [scoreFor, scoreAgainst] = scoreBefore(plan, results, i);
    // A game-state moment whose scoreline didn't come about is swapped for an ordinary one.
    const def = m.momentId ? CATALOGUE.find((d) => d.id === m.momentId) : undefined;
    const fits = !def?.state || (def.state === 'chasing' ? scoreFor < scoreAgainst : def.state === 'leading' ? scoreFor > scoreAgainst : scoreFor === scoreAgainst);
    const ordinary = CATALOGUE.filter((d) => d.kind !== 'press' && !d.state);
    const swap = fits ? null : ordinary[m.seed % ordinary.length];
    return {
      kind: swap?.kind ?? m.kind,
      momentId: swap?.id ?? m.momentId,
      minute: m.minute,
      seed: m.seed,
      club: clubById(s.clubId),
      opponent: clubById(plan.opponentId),
      home: plan.home,
      scoreFor,
      scoreAgainst,
      difficulty: plan.difficulty,
      matchday: plan.matchday,
      note: plan.matchday <= SETTLING_IN ? 'Settling in · easier' : undefined,
      playerName: s.surname,
    };
  }

  function startLive(s: SeasonState): void {
    if (s.live) return;
    s.live = { plan: planFor(s), results: [] };
    s.phase = 'live';
    save();
  }

  async function playMatch(): Promise<void> {
    if (busy || !state) return;
    busy = true;
    const s = state;
    startLive(s);
    root.classList.add('hide');
    try {
      while (s.live!.results.length < s.live!.plan.moments.length) {
        const r = await engine.playMoment(specFor(s, s.live!.results.length));
        // Quit from the pause menu: the match stays live and resumes at this moment.
        if (!r) {
          busy = false;
          return prematch(null);
        }
        s.live!.results.push(r);
        save();
      }
    } catch (err) {
      console.error(err);
      busy = false;
      prematch('The moment could not be played. Your progress up to the last moment is saved.');
      return;
    }
    busy = false;
    finishMatch(s);
    fulltime();
  }

  function devSkip(): void {
    if (busy || !state) return;
    const s = state;
    startLive(s);
    const { plan, results } = s.live!;
    for (let i = results.length; i < plan.moments.length; i++) {
      const m = plan.moments[i];
      const r: MomentResult = {
        kind: m.kind,
        minute: m.minute,
        outcome: 'neutral',
        summary: 'Simulated (dev skip)',
        ratingDelta: 0,
        stats: emptyStats(),
        teamGoal: false,
        conceded: false,
      };
      results.push(r);
    }
    finishMatch(s);
    fulltime();
  }

  function finishMatch(s: SeasonState): void {
    const { plan, results } = s.live!;
    const { gf, ga, baseFor, baseAgainst } = finalScore(plan, results);
    const md = plan.matchday;
    const played: PlayedMatch = {
      matchday: md,
      opponentId: plan.opponentId,
      home: plan.home,
      gf,
      ga,
      baseFor,
      baseAgainst,
      rating: matchRating(results, gf, ga),
      moments: results,
    };
    const round = schedule![md - 1].map((f, i) =>
      f.home === s.clubId
        ? { ...f, hg: gf, ag: ga }
        : f.away === s.clubId
          ? { ...f, hg: ga, ag: gf }
          : simulateFixture(s.seed, md, i, f),
    );
    s.results.push(...round);
    s.played.push(played);
    s.matchday = md + 1;
    s.live = null;
    s.phase = 'fulltime';
    save();
  }

  function fulltime(): void {
    const s = state!;
    const match = s.played[s.played.length - 1];
    if (!match) return prematch(null);
    const view = fulltimeView({
      match,
      prior: s.played.slice(0, -1),
      playerClub: clubById(s.clubId),
      surname: s.surname,
      last: match.matchday === SEASON_LENGTH,
      canReplay: (id) => engine.hasReplay(id),
    });
    render(view, {
      ...Object.fromEntries(match.moments.map((r, i) => [`replay-${i}`, () => void watch(r.replayId, fulltime)])),
      'to-table': () => {
        s.phase = 'table';
        save();
        table();
      },
      'share-card': () => {
        const club = clubById(s.clubId);
        const opp = clubById(match.opponentId);
        const [home, away] = match.home ? [club, opp] : [opp, club];
        const g = matchGrade(match.rating);
        const st = matchStats(match);
        void shareCardOf(
          {
            kind: 'match',
            club,
            matchday: match.matchday,
            home,
            away,
            homeGoals: match.home ? match.gf : match.ga,
            awayGoals: match.home ? match.ga : match.gf,
            result: match.gf > match.ga ? 'WIN' : match.gf < match.ga ? 'DEFEAT' : 'DRAW',
            player: s.surname,
            rating: match.rating,
            grade: g.letter,
            verdict: g.verdict,
            stats: headline(st),
          },
          `half-turn-md${match.matchday}.png`,
        );
      },
    });
  }

  /** The numbers a share card leads with. */
  function headline(st: ReturnType<typeof matchStats>): CardStat[] {
    return [
      { label: 'Passes', value: `${st.passesCompleted}/${st.passes}` },
      { label: 'Key passes', value: String(st.keyPasses) },
      { label: st.goals ? 'Goals' : 'Assists', value: String(st.goals || st.assists) },
      { label: 'Carried', value: fmtDist(st.distanceCarried) },
    ];
  }

  async function shareCardOf(card: Parameters<typeof renderCard>[0], name: string): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      await shareOrSave(await renderCard(card), name, card.kind === 'match' ? 'Your result card' : 'Your season card');
    } catch (err) {
      console.error(err);
    }
    busy = false;
  }

  /** Bird's-eye replay of a moment, then back to the screen it was opened from. */
  async function watch(id: number | undefined, back: () => void): Promise<void> {
    if (busy || id === undefined) return;
    busy = true;
    const y = root.scrollTop;
    root.classList.add('hide');
    await engine.replay(id);
    busy = false;
    back();
    root.scrollTop = y;
  }

  function table(): void {
    const s = state!;
    const over = s.matchday > SEASON_LENGTH;
    render(
      tableView({
        rows: leagueTable(s.results),
        playerClubId: s.clubId,
        surname: s.surname,
        afterMatchday: s.matchday - 1,
        season: playerSeason(s.played),
        nextLabel: over ? 'Season review' : s.live ? 'Back to the match' : `Matchday ${s.matchday}`,
      }),
      {
        next: () => {
          if (over) {
            s.phase = 'end';
            save();
            return seasonEnd();
          }
          if (s.phase === 'table') s.phase = 'prematch';
          save();
          prematch(null);
        },
      },
    );
  }

  function seasonEnd(): void {
    const s = state!;
    const rows = leagueTable(s.results);
    render(
      endView({
        position: rows.findIndex((r) => r.clubId === s.clubId) + 1,
        rows,
        playerClub: clubById(s.clubId),
        surname: s.surname,
        played: s.played,
        season: playerSeason(s.played),
      }),
      {
        new: () => title(true),
        'final-table': table,
        'share-season': () => {
          const season = playerSeason(s.played);
          const avg = season.avg ?? 6;
          const g = seasonGrade(avg);
          const st = seasonStats(s.played);
          void shareCardOf(
            {
              kind: 'season',
              position: rows.findIndex((r) => r.clubId === s.clubId) + 1,
              club: clubById(s.clubId),
              player: s.surname,
              average: avg,
              grade: g.letter,
              verdict: g.verdict,
              apps: season.apps,
              stats: [
                { label: 'Goals', value: String(st.goals) },
                { label: 'Assists', value: String(st.assists) },
                { label: 'Key passes', value: String(st.keyPasses) },
                { label: 'Pass %', value: st.passes ? `${Math.round((100 * st.passesCompleted) / st.passes)}%` : '—' },
              ],
            },
            'half-turn-season.png',
          );
        },
      },
    );
  }

  title(false);
}

// Text colour for the accent button: whichever of near-white or near-black reads better.
function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.18 ? '#15181d' : '#ffffff';
}

function shuffle<T>(xs: readonly T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
