// The shapes of the data, shared by the page (src/) and the core (core/).
// Short field names come from history.json, which core/history.ts builds.

/** Red, green, blue, each from 0 to 1. */
export type Color = number[];
/** x, y */
export type Point = [number, number];
/** One point of a thread: x, y, when it appears (0 to 1), and how far from the trunk, which sets how much it sways. */
export type ThreadPoint = number[];
/** [index into paths, lines added, lines removed] */
export type FileChange = [path: number, added: number, removed: number];

/** history.json */
export interface RepoData {
  repo: string;
  main: string;
  now: number;
  authors: string[];
  files: string[];
  /** Branch names in the order they began. Missing when git no longer knows them. */
  homes?: string[];
  /** For each commit, the index of its branch in `homes`. */
  home: number[];
  /** How many small branches count as part of the one they joined, because there were too many to show. */
  folded?: number;
  refs: [name: string, commit: number][];
  /** hash, time, author, subject, parents, files changed, unused, line */
  c: [string, number, number, string, number[], number, number, number][];
  b: Line[];
  /** Two lines that changed the same files at the same time: line, line, files, how many. */
  x: [number, number, number[], number][];
  paths: string[];
  ch?: FileChange[][];
}

/** The repo once loaded, with ways to turn time into a place along the picture (0 to 1) and back. */
export interface Repo extends RepoData {
  S(time: number): number;
  T(place: number): number;
  at(line: number, time: number): number;
}

export interface Commit {
  /** short hash */ h: string;
  /** time, in seconds */ t: number;
  /** author */ a: number;
  /** subject */ s: string;
  /** parents */ par: number[];
  /** line it sits on */ b: number;
  /** branch it was made on */ g: number;
  /** when it appears, 0 to 1 */ at: number;
  /** id of the thread it lights up with */ id: number;
  x: number;
  y: number;
  /** distance from the trunk */ off: number;
  rgb: Color;
  /** files changed */ f?: FileChange[];
  add: number;
  del: number;
  /** lines changed; missing when they could not be counted */ lines?: number;
  pos: number;
  /** areas touched, most changed first */ areas: [name: string, weight: number][];
  area: number;
}

/** A line as history.json stores it. */
export type RawLine = Pick<Line, 'n' | 'pr' | 'p' | 'f' | 'm' | 'c' | 't0' | 't1' | 'o'>;
/** history.json as it is written, before the page works out where everything goes. */
export type RawHistory = Omit<RepoData, 'b' | 'homes' | 'ch'> & {
  b: RawLine[];
  homes: string[];
  ch: FileChange[][];
};

/** A line of history: line 0 is the main line, every other one left it at a fork. */
export interface Line {
  /** name */ n: string;
  /** pull request */ pr?: string;
  /** line it left */ p: number;
  /** commit it left from; null when it started from nothing, like the main line or an orphan branch */
  f: number | null;
  /** merges back into its parent */ m: number[];
  /** commits */ c: number[];
  /** start and end time */ t0: number;
  t1: number;
  /** 0 merged, 1 still open, 2 deleted but remembered by git */ o: 0 | 1 | 2;
  // worked out while loading: start, end, height, and shape
  s0: number;
  s1: number;
  r0: number;
  r1: number;
  h: number;
  depth: number;
  dir: number;
  skew: number;
  tight?: boolean;
  lead: number;
}

/** A named branch: all the commits made while it was checked out. */
export interface Branch {
  /** name */ n: string;
  i: number;
  /** commits */ c: number[];
  /** threads that light up with it */ ids: number[];
  /** colour now, which depends on the lens */ rgb: Color;
  /** its own colour */ base: Color;
  /** branch it grew from, or -1 */ from: number;
  kids: number[];
  /** true when its commits sit inside another branch's loop */ inner?: boolean;
}

/** A stretch of work by one branch on the main line. */
export interface Pod {
  /** branch */ g: number;
  /** commits */ c: number[];
  s0: number;
  s1: number;
  /** width */ w: number;
  id: number;
}

export interface People {
  names: string[];
  count: number[];
  top: number[];
  slot: number[];
}

/** Points along something you can point at: x, y, distance from the trunk, when it appears. */
export interface Outline extends Array<number[]> {
  /** width */ w?: number;
  box?: [left: number, top: number, right: number, bottom: number];
}

/** Adds one thread: id, points, colours (one, or one per point), brightness. */
export type Strand = (id: number, points: ThreadPoint[], colors: Color[], glow: number) => void;
export interface Form {
  name: string;
  read: string;
  build(strand: Strand): void;
}
export interface Mesh {
  buf: ArrayBuffer;
  index: Uint32Array<ArrayBuffer>;
  points: Float32Array<ArrayBuffer>;
}

/** An entry in the right column. */
export interface Story {
  /** title */ t: string;
  /** description */ d: string;
  /** threads to light */ b?: number[];
  /** line to open */ k?: number;
  zoom?: number;
  go?: () => void;
}

export interface ClashPair {
  a: string;
  b: string;
  files: string[];
}
export interface MergeRequest {
  n: number;
  title: string;
  state: string;
  draft: boolean;
  src: string;
  dst: string;
  who: string;
  url: string | null;
}
export interface Host {
  on?: boolean;
  host?: string;
  plain?: boolean;
  error?: string;
  tests?: Record<string, { status: string; url: string | null }>;
  mrs?: MergeRequest[];
}
/** GET /api/state */
export interface Live {
  repo: string;
  version: number;
  more: number;
  branch: string;
  head: string;
  path: string;
  /** git's two status letters, then the path */
  dirty: [status: string, path: string][];
  unpushed: string[];
  remote: boolean;
  stashes: [hash: string, message: string][];
  heads: Record<string, string>;
  health: { safe: string[]; pairs?: ClashPair[] };
  notes: Record<string, string>;
  summaries: Record<string, string>;
  claude: boolean;
  host: Host;
}
/** GET /api/more: slower facts */
export interface Facts {
  version: number;
  /** by commit: lines still in use, lines added */
  alive?: Record<string, [alive: number, added: number]>;
  total: number;
  gone: number;
  heavy?: { path: string; size: number; c: string; here: boolean }[];
}
/** GET /api/compare */
export interface Comparison {
  left: number;
  right: number;
  /** path, lines added, lines removed; null for binary files */
  files: [path: string, added: number | null, removed: number | null][];
}
type Nothing = Record<string, never>;
/** Everything the page can ask for: core/answer.ts answers, except the last two, which belong to VS Code and the desktop app. */
export interface Questions {
  history: { args: Nothing; answer: RawHistory };
  state: { args: Nothing; answer: Live };
  /** Empty until the slower facts are ready. */
  more: { args: Nothing; answer: Facts | Nothing };
  compare: { args: { a: string; b: string }; answer: Comparison };
  /** `c` is a commit, two joined by `..`, or `work` for changes that are not committed; `f` is the file. */
  diff: { args: { c: string; f: string }; answer: { diff: string; cut: boolean } };
  note: { args: { c: string; text: string }; answer: { notes: Record<string, string> } };
  summary: { args: { name: string; tip: string }; answer: { text: string } };
  /** `tip` and `on` are the last commit and current branch as the page shows them. */
  branch: { args: { do: Action; name: string; tip: string; on: string }; answer: { done: string } };
  /** Shows a change in the editor. */
  open: { args: { c: string; f: string }; answer: Nothing };
  /** Saves a GitLab token. VS Code asks for it in its own box. */
  connect: { args: { token?: string }; answer: Nothing };
}
export type Lens = 'branch' | 'area' | 'life';
export type Action = 'switch' | 'merge' | 'delete' | 'restore';

/** Writes one label unless it would cover another; `force` writes it anyway. */
export type PutLabel = (
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  force?: boolean,
  serif?: boolean,
) => boolean;
/** Sets the glow around what is drawn next. */
export type Glow = (color: string, blur: number) => void;
/** Threads or commits to mark, and the colour to mark them with. */
export interface Marks {
  list: number[];
  rgb: Color;
}
