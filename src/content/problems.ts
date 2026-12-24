import "server-only";
import { seeded } from "./random";
import type { Json, Problem, PublicProblem } from "./types";

const all: Problem[] = [
  {
    number: 1,
    slug: "next-bus",
    title: "Next bus",
    level: "Easy",
    topic: "Search",
    brief: "Find the first bus that leaves after you reach the stop.",
    story: [
      "You reach a bus stop at minute `now`. The list `buses` holds the minutes when buses leave, from earliest to latest.",
      "Return the minute of the first bus you can catch. A bus that leaves at exactly `now` still counts. If you missed them all, return `-1`.",
    ],
    limits: ["Up to 20,000 buses", "Minutes are between 0 and 1,000,000"],
    hint: "The list is sorted. Can you skip half of it with one look?",
    fn: { js: "nextBus", py: "next_bus" },
    params: [
      { name: "buses", type: "number[]", note: "sorted departure minutes" },
      { name: "now", type: "number", note: "the minute you arrive" },
    ],
    returns: "number",
    samples: [
      { input: [[10, 25, 40, 70], 26], why: "The buses at 10 and 25 are gone, so you take the one at 40." },
      { input: [[10, 25, 40, 70], 25], why: "You arrive just in time for the bus at 25." },
      { input: [[10, 25], 90] },
    ],
    hidden: () => {
      const r = seeded(1);
      const big = r.list(20000, 0, 1e6).sort((a, b) => a - b);
      return [[[], 5], [[5], 5], [[5], 6], [[0, 0, 0], 0], [big, 0], [big, 500000], [big, 999999], [big, 1000001]];
    },
    solve: (buses: number[], now: number) => {
      let low = 0;
      let high = buses.length;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (buses[mid]! < now) low = mid + 1;
        else high = mid;
      }
      return buses[low] ?? -1;
    },
  },
  {
    number: 2,
    slug: "use-the-voucher",
    title: "Use the whole voucher",
    level: "Easy",
    topic: "Hash map",
    brief: "Pick two items that cost exactly as much as your voucher.",
    story: [
      "A shop gives no change on vouchers, so you want two different items whose prices add up to exactly `voucher`.",
      "Return their positions in `prices`, smaller position first. There is always exactly one such pair.",
    ],
    limits: ["2 to 20,000 items", "Prices are between 1 and 1,000,000,000"],
    hint: "While you look at one price, you already know which other price you need.",
    fn: { js: "useVoucher", py: "use_voucher" },
    params: [
      { name: "prices", type: "number[]", note: "price of each item" },
      { name: "voucher", type: "number", note: "amount to spend" },
    ],
    returns: "number[]",
    samples: [
      { input: [[120, 80, 45, 200], 125], why: "80 + 45 = 125, at positions 1 and 2." },
      { input: [[50, 50], 100], why: "Two items can have the same price." },
    ],
    hidden: () => {
      // Even prices everywhere and two odd ones, so only one pair can give this total.
      const long = Array.from({ length: 20000 }, (_, i) => (i + 1) * 4);
      long[17] = 3;
      long[19990] = 400003;
      return [[[1, 2], 3], [[3, 9, 4, 1], 5], [[5, 75, 25], 100], [[8, 1, 8, 20], 16], [long, 400006]];
    },
    solve: (prices: number[], voucher: number) => {
      const seen = new Map<number, number>();
      for (const [i, price] of prices.entries()) {
        const other = seen.get(voucher - price);
        if (other !== undefined) return [other, i];
        seen.set(price, i);
      }
      return [];
    },
  },
  {
    number: 3,
    slug: "broken-bracket",
    title: "First broken bracket",
    level: "Easy",
    topic: "Stack",
    brief: "Point at the exact bracket that breaks a line of code.",
    story: [
      "An editor should underline the first bracket that breaks a line of code. The line can contain `()`, `[]`, `{}` and any other characters.",
      "Return the position of the first closing bracket that doesn't match. If every closing bracket is fine but some are never closed, return the position of the first one left open. If nothing is wrong, return `-1`.",
    ],
    limits: ["Up to 50,000 characters"],
    hint: "Remember the position of each open bracket, not only its shape.",
    fn: { js: "brokenBracket", py: "broken_bracket" },
    params: [{ name: "line", type: "string", note: "one line of code" }],
    returns: "number",
    samples: [
      { input: ["if (a[0]) { go(); }"] },
      { input: ["call(a[1)]"], why: "The `)` at position 8 arrives while `[` is still open." },
      { input: ["f(g(1)"], why: "Nothing closes the `(` at position 1." },
    ],
    hidden: () => [
      [""], ["plain words"], [")"], ["("], ["([{}])"], ["([)]"], ["{{}"], ["(((" + "x".repeat(20)],
      ["(".repeat(20000) + ")".repeat(20000)], ["(".repeat(20000) + ")".repeat(19999)], ["()".repeat(20000) + "]"],
    ],
    solve: (line: string) => {
      const open: { shape: string; at: number }[] = [];
      const pair: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
      for (let i = 0; i < line.length; i++) {
        const c = line[i]!;
        if (c === "(" || c === "[" || c === "{") open.push({ shape: c, at: i });
        else if (pair[c]) {
          if (open.at(-1)?.shape !== pair[c]) return i;
          open.pop();
        }
      }
      return open[0]?.at ?? -1;
    },
  },
  {
    number: 4,
    slug: "fresh-playlist",
    title: "Fresh playlist",
    level: "Medium",
    topic: "Sliding window",
    brief: "Find the longest stretch of songs with no repeat.",
    story: [
      "A radio station keeps a list of the song numbers it played, in order. Listeners complain when a song repeats too soon.",
      "Return the length of the longest unbroken stretch where every song is different.",
    ],
    limits: ["Up to 50,000 songs"],
    hint: "When a song repeats, you don't need to start again from the beginning.",
    fn: { js: "freshStretch", py: "fresh_stretch" },
    params: [{ name: "songs", type: "number[]", note: "song numbers in the order they played" }],
    returns: "number",
    samples: [
      { input: [[7, 3, 9, 3, 5, 1]], why: "9, 3, 5, 1 has four different songs." },
      { input: [[4, 4, 4]] },
    ],
    hidden: () => {
      const r = seeded(4);
      return [[[]], [[1]], [[1, 2, 1, 3, 2]], [[2, 1, 1, 2]], [Array.from({ length: 50000 }, (_, i) => i)], [r.list(50000, 1, 3000)], [r.list(5000, 1, 9)]];
    },
    solve: (songs: number[]) => {
      const last = new Map<number, number>();
      let start = 0;
      let best = 0;
      for (const [i, song] of songs.entries()) {
        start = Math.max(start, (last.get(song) ?? -1) + 1);
        last.set(song, i);
        best = Math.max(best, i - start + 1);
      }
      return best;
    },
  },
  {
    number: 5,
    slug: "help-desk-hours",
    title: "Help desk hours",
    level: "Medium",
    topic: "Intervals",
    brief: "Turn overlapping shifts into clear opening hours.",
    story: [
      "Each shift is `[start, end]`. The help desk is open whenever at least one person is working.",
      "Return the opening hours as a list of `[start, end]`, earliest first. Shifts that overlap or touch become one block.",
    ],
    limits: ["Up to 10,000 shifts", "`start` is always smaller than `end`"],
    hint: "In which order would you read the shifts if you had to do this on paper?",
    fn: { js: "openHours", py: "open_hours" },
    params: [{ name: "shifts", type: "number[][]", note: "start and end of each shift" }],
    returns: "number[][]",
    samples: [
      { input: [[[9, 12], [11, 15], [18, 20]]], why: "The first two overlap, so they become 9 to 15." },
      { input: [[[13, 17], [9, 13]]], why: "They touch at 13, so there is no gap." },
    ],
    hidden: () => {
      const r = seeded(5);
      const many = Array.from({ length: 10000 }, () => {
        const start = r.int(0, 900000);
        return [start, start + r.int(1, 90)];
      });
      return [[[]], [[[1, 2]]], [[[1, 10], [2, 3], [4, 5]]], [[[5, 6], [1, 2], [3, 4]]], [[[1, 4], [1, 9], [9, 10]]], [many]];
    },
    solve: (shifts: number[][]) => {
      const out: number[][] = [];
      for (const [start, end] of [...shifts].sort((a, b) => a[0]! - b[0]!) as [number, number][]) {
        const last = out.at(-1);
        if (last && start <= last[1]!) last[1] = Math.max(last[1]!, end);
        else out.push([start, end]);
      }
      return out;
    },
  },
  {
    number: 6,
    slug: "request-limiter",
    title: "Request limiter",
    level: "Medium",
    topic: "Queue",
    brief: "Decide which API requests get through a rate limit.",
    story: [
      "An API allows at most `limit` accepted requests in any `windowMs` milliseconds. `times` holds the arrival time of each request, from earliest to latest.",
      "A request at time `t` is accepted when fewer than `limit` accepted requests arrived after `t - windowMs`. Refused requests don't count.",
      "Return a list with `true` for each accepted request and `false` for each refused one.",
    ],
    limits: ["Up to 50,000 requests", "`limit` is at least 1"],
    hint: "Which old requests can you forget for good?",
    fn: { js: "limitRequests", py: "limit_requests" },
    params: [
      { name: "times", type: "number[]", note: "sorted arrival times in ms" },
      { name: "limit", type: "number", note: "accepted requests per window" },
      { name: "windowMs", type: "number", note: "window length in ms" },
    ],
    returns: "boolean[]",
    samples: [
      { input: [[0, 100, 200, 1000, 1050], 2, 1000], why: "The third request is refused. By 1000, the request from time 0 no longer counts." },
      { input: [[5, 5, 5], 1, 10] },
    ],
    hidden: () => {
      const r = seeded(6);
      const busy = r.list(50000, 0, 200000).sort((a, b) => a - b);
      return [[[], 3, 10], [[1], 1, 1], [[1, 2, 3, 4], 1, 1], [[0, 0, 9, 10, 10], 2, 10], [busy, 20, 1000], [busy, 20000, 150000]];
    },
    solve: (times: number[], limit: number, windowMs: number) => {
      const accepted: number[] = [];
      let first = 0;
      return times.map((t) => {
        while (first < accepted.length && accepted[first]! <= t - windowMs) first++;
        if (accepted.length - first >= limit) return false;
        accepted.push(t);
        return true;
      });
    },
  },
  {
    number: 7,
    slug: "cache-hits",
    title: "Cache hits",
    level: "Medium",
    topic: "Design",
    brief: "Count how often a small cache already has the page.",
    story: [
      "A server keeps the `size` most recently used pages in memory. When a requested page is in memory, that is a hit. When it isn't, the server loads it and, if memory is full, drops the page that was used longest ago.",
      "Memory starts empty. Return the number of hits.",
    ],
    limits: ["Up to 50,000 requests", "`size` is between 1 and 5,000"],
    hint: "You need two things to be fast: finding a page, and finding the oldest one.",
    fn: { js: "cacheHits", py: "cache_hits" },
    params: [
      { name: "pages", type: "string[]", note: "requested pages in order" },
      { name: "size", type: "number", note: "pages that fit in memory" },
    ],
    returns: "number",
    samples: [
      { input: [["/home", "/cart", "/home", "/help", "/cart"], 2], why: "Only the second /home is a hit. Loading /help drops /cart." },
      { input: [["/a", "/a", "/a"], 1] },
    ],
    hidden: () => {
      const r = seeded(7);
      const visits = (n: number, kinds: number) => r.list(n, 1, kinds).map((x) => `/p${x}`);
      return [[[], 3], [["/x"], 1], [["/a", "/b", "/c", "/a"], 3], [["/a", "/b", "/c", "/a"], 2], [visits(50000, 6000), 5000], [visits(50000, 50), 10]];
    },
    solve: (pages: string[], size: number) => {
      const memory = new Set<string>();
      let hits = 0;
      for (const page of pages) {
        if (memory.delete(page)) hits++;
        else if (memory.size === size) memory.delete(memory.values().next().value!);
        memory.add(page);
      }
      return hits;
    },
  },
  {
    number: 8,
    slug: "after-the-rain",
    title: "After the rain",
    level: "Medium",
    topic: "Graph search",
    brief: "Count the puddles on a map and find the biggest one.",
    story: [
      "A map is a list of rows. `~` is water and `.` is dry ground. Water squares that share a side belong to the same puddle. Corners don't connect.",
      "Return `[count, biggest]`: the number of puddles and the number of squares in the biggest one. A dry map gives `[0, 0]`.",
    ],
    limits: ["Up to 200 rows and 200 columns", "All rows have the same length"],
    hint: "Once you step into a puddle, visit all of it and mark what you've seen.",
    fn: { js: "countPuddles", py: "count_puddles" },
    params: [{ name: "map", type: "string[]", note: "rows of the map" }],
    returns: "number[]",
    samples: [
      { input: [["~~..", ".~..", "...~"]], why: "One puddle of 3 squares and one of 1 square." },
      { input: [["~.", ".~"]], why: "They only meet at a corner, so these are two puddles." },
    ],
    hidden: () => {
      const r = seeded(8);
      const field = (rows: number, cols: number, wet: number) =>
        Array.from({ length: rows }, () => r.list(cols, 1, 100).map((x) => (x <= wet ? "~" : ".")).join(""));
      return [[[]], [["."]], [["~"]], [["~~~~"]], [field(12, 9, 45)], [field(200, 200, 55)], [Array(200).fill("~".repeat(200))]];
    },
    solve: (map: string[]) => {
      const seen = new Set<number>();
      const width = map[0]?.length ?? 0;
      let count = 0;
      let biggest = 0;
      for (let row = 0; row < map.length; row++) {
        for (let col = 0; col < width; col++) {
          if (map[row]![col] !== "~" || seen.has(row * width + col)) continue;
          count++;
          let size = 0;
          const todo: [number, number][] = [[row, col]];
          seen.add(row * width + col);
          while (todo.length) {
            const [y, x] = todo.pop()!;
            size++;
            for (const [ny, nx] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]] as [number, number][]) {
              if (map[ny]?.[nx] !== "~" || seen.has(ny * width + nx)) continue;
              seen.add(ny * width + nx);
              todo.push([ny, nx]);
            }
          }
          biggest = Math.max(biggest, size);
        }
      }
      return [count, biggest];
    },
  },
  {
    number: 9,
    slug: "deploy-order",
    title: "Deploy order",
    level: "Medium",
    topic: "Graph order",
    brief: "Start services so that nothing starts before what it needs.",
    story: [
      "There are `n` services, numbered from 0. Each pair `[a, b]` in `needs` means service `a` needs service `b` to be running first.",
      "Return an order that starts every service. When more than one service is ready, start the smallest number first. If services wait for each other in a circle, return an empty list.",
    ],
    limits: ["1 to 2,000 services", "Up to 10,000 pairs"],
    hint: "Count what each service is still waiting for.",
    fn: { js: "deployOrder", py: "deploy_order" },
    params: [
      { name: "n", type: "number", note: "how many services" },
      { name: "needs", type: "number[][]", note: "pairs of service and what it needs" },
    ],
    returns: "number[]",
    samples: [
      { input: [4, [[0, 2], [1, 2], [2, 3]]], why: "3 has no needs, then 2, then 0 and 1." },
      { input: [2, [[0, 1], [1, 0]]], why: "They wait for each other forever." },
    ],
    hidden: () => {
      const r = seeded(9);
      const pairs = Array.from({ length: 10000 }, () => {
        const a = r.int(0, 1998);
        return [a, r.int(a + 1, 1999)];
      });
      return [[1, []], [3, []], [3, [[0, 1], [1, 2], [2, 0]]], [5, [[1, 4], [0, 4], [2, 0]]], [3, [[0, 1], [0, 1]]], [2000, pairs], [2000, [...pairs, [1999, pairs[0]![0]!]]]];
    },
    solve: (n: number, needs: number[][]) => {
      const waiting = Array<number>(n).fill(0);
      const unlocks: number[][] = Array.from({ length: n }, () => []);
      for (const [a, b] of needs as [number, number][]) {
        waiting[a]!++;
        unlocks[b]!.push(a);
      }
      const done = Array<boolean>(n).fill(false);
      const order: number[] = [];
      while (order.length < n) {
        const next = waiting.findIndex((count, i) => count === 0 && !done[i]);
        if (next === -1) return [];
        done[next] = true;
        order.push(next);
        for (const other of unlocks[next]!) waiting[other]!--;
      }
      return order;
    },
  },
  {
    number: 10,
    slug: "vending-machine",
    title: "Vending machine",
    level: "Medium",
    topic: "Dynamic programming",
    brief: "Give change with as few coins as possible.",
    story: [
      "A vending machine has plenty of every coin in `coins`. It must return exactly `amount`.",
      "Return the smallest number of coins that does it, or `-1` when it can't be done.",
    ],
    limits: ["1 to 12 different coins", "`amount` is between 0 and 10,000"],
    hint: "Taking the biggest coin first can fail. Try coins 1, 3 and 4 with amount 6.",
    fn: { js: "fewestCoins", py: "fewest_coins" },
    params: [
      { name: "coins", type: "number[]", note: "coin values" },
      { name: "amount", type: "number", note: "change to return" },
    ],
    returns: "number",
    samples: [
      { input: [[1, 3, 4], 6], why: "3 + 3 uses two coins. 4 + 1 + 1 would use three." },
      { input: [[5, 10], 7] },
    ],
    hidden: () => [[[1], 0], [[2], 1], [[1, 2, 5, 10], 38], [[7, 11], 59], [[186, 419, 83, 408], 6249], [[1, 2, 5, 10, 20, 50], 10000], [[2, 4, 6], 9999]],
    solve: (coins: number[], amount: number) => {
      const best = Array<number>(amount + 1).fill(Infinity);
      best[0] = 0;
      for (let sum = 1; sum <= amount; sum++) {
        for (const coin of coins) if (coin <= sum) best[sum] = Math.min(best[sum]!, best[sum - coin]! + 1);
      }
      return Number.isFinite(best[amount]) ? best[amount]! : -1;
    },
  },
  {
    number: 11,
    slug: "stack-the-parcels",
    title: "Stack the parcels",
    level: "Hard",
    topic: "Dynamic programming",
    brief: "Build the tallest stack from parcels on a moving belt.",
    story: [
      "Parcels pass you on a belt in the order given by `weights`. You can put a parcel on the stack or let it go, and it never comes back.",
      "Each new parcel must be strictly lighter than the one below it. Return the most parcels you can stack.",
    ],
    limits: ["Up to 10,000 parcels", "Checking every pair of parcels is too slow"],
    hint: "For each stack height, which top parcel leaves you the most room?",
    fn: { js: "tallestStack", py: "tallest_stack" },
    params: [{ name: "weights", type: "number[]", note: "parcel weights in belt order" }],
    returns: "number",
    samples: [
      { input: [[9, 12, 7, 8, 3]], why: "For example 12, 8, 3." },
      { input: [[5, 5, 5]], why: "Equal weights can't go on top of each other." },
    ],
    hidden: () => {
      const r = seeded(11);
      return [[[]], [[1]], [[1, 2, 3, 4]], [[4, 3, 2, 1]], [[3, 10, 2, 9, 1, 8]], [r.list(10000, 1, 1e6)], [Array.from({ length: 10000 }, (_, i) => 10000 - i)]];
    },
    solve: (weights: number[]) => {
      // tops[h] is the heaviest possible top parcel of a stack with h + 1 parcels.
      const tops: number[] = [];
      for (const weight of weights) {
        let low = 0;
        let high = tops.length;
        while (low < high) {
          const mid = (low + high) >> 1;
          if (tops[mid]! > weight) low = mid + 1;
          else high = mid;
        }
        tops[low] = weight;
      }
      return tops.length;
    },
  },
  {
    number: 12,
    slug: "cheapest-delivery",
    title: "Cheapest delivery",
    level: "Hard",
    topic: "Shortest path",
    brief: "Send a package across cities for the lowest price.",
    story: [
      "There are `n` cities, numbered from 0. Each road `[from, to, price]` works in one direction only.",
      "Return the lowest total price to send a package from city 0 to city `n - 1`, or `-1` when no route exists.",
    ],
    limits: ["1 to 2,000 cities", "Up to 10,000 roads", "Prices are between 0 and 10,000"],
    hint: "Always continue from the cheapest city you haven't finished yet.",
    fn: { js: "cheapestDelivery", py: "cheapest_delivery" },
    params: [
      { name: "n", type: "number", note: "how many cities" },
      { name: "roads", type: "number[][]", note: "from, to and price of each road" },
    ],
    returns: "number",
    samples: [
      { input: [4, [[0, 1, 5], [0, 2, 2], [2, 1, 1], [1, 3, 4]]], why: "0, 2, 1, 3 costs 2 + 1 + 4 = 7." },
      { input: [3, [[1, 0, 4], [1, 2, 3]]], why: "No road leaves city 0." },
    ],
    hidden: () => {
      const r = seeded(12);
      const chain = Array.from({ length: 1999 }, (_, i) => [i, i + 1, r.int(1, 9999)]);
      const extra = Array.from({ length: 8000 }, () => [r.int(0, 1999), r.int(0, 1999), r.int(500, 10000)]);
      return [[1, []], [2, []], [2, [[0, 1, 0]]], [2, [[0, 1, 9], [0, 1, 3]]], [3, [[0, 1, 1], [1, 0, 1], [1, 2, 1]]], [2000, chain], [2000, [...chain, ...extra]]];
    },
    solve: (n: number, roads: number[][]) => {
      const out: [number, number][][] = Array.from({ length: n }, () => []);
      for (const [from, to, price] of roads as [number, number, number][]) out[from]!.push([to, price]);
      const cost = Array<number>(n).fill(Infinity);
      const done = Array<boolean>(n).fill(false);
      cost[0] = 0;
      for (;;) {
        let city = -1;
        for (let i = 0; i < n; i++) if (!done[i] && cost[i]! < (city === -1 ? Infinity : cost[city]!)) city = i;
        if (city === -1) return -1;
        if (city === n - 1) return cost[city]!;
        done[city] = true;
        for (const [to, price] of out[city]!) cost[to] = Math.min(cost[to]!, cost[city]! + price);
      }
    },
  },
];

/** A copy, so a solution that changes its input can't spoil the next test. */
const answer = (problem: Problem, input: Json[]) => problem.solve(...structuredClone(input));

export const problems = all;

export const findProblem = (slug: string) => all.find((p) => p.slug === slug);

/** Leaves out the solution and the hidden tests. */
export function toPublic(problem: Problem): PublicProblem {
  const { solve: _solve, hidden: _hidden, samples, ...rest } = problem;
  return { ...rest, samples: samples.map((s) => ({ ...s, expected: answer(problem, s.input) })) };
}

const cache = new Map<string, { input: Json[]; expected: Json }[]>();

/** Samples first, then the hidden tests. */
export function testsFor(problem: Problem) {
  let tests = cache.get(problem.slug);
  if (!tests) {
    tests = [...problem.samples.map((s) => s.input), ...problem.hidden()].map((input) => ({ input, expected: answer(problem, input) }));
    cache.set(problem.slug, tests);
  }
  return tests;
}
