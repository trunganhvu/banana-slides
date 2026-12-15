import { normalizeText } from '../motion/resolver.js';
import type {
  RecommendedDiagramMode,
  VisualEngineCode,
  VisualSpreadKind,
  VisualTopicRouteResult,
} from '../types/knowledge.js';

/**
 * Deterministic Bilingual (EN + VI) 2-Engine Visual Topic Router adapted from Visualize v4.
 *
 * Maps any slide/deck topic to:
 *   - Engine A ("3D Physical CAD Studio") for physical machines, engines, fluid/thermal/optical
 *     devices, hardware, appliances, semiconductors, watches, batteries, vehicles, instruments,
 *     astronomy, and biological/anatomical structures.
 *   - Engine C ("2D Tactile Conceptual Studio") for algorithms, data structures, protocols,
 *     distributed systems, software architecture, ML/transformers, circuits/logic, math, and finance.
 *
 * Includes explicit bilingual homograph disambiguation (lock, transformer, replication, bridge,
 * differential, engine) so ambiguous words route cleanly to the right studio engine.
 */

interface EngineMeta {
  engine: VisualEngineCode;
  name: string;
  tagline: string;
  recommendedMotionPreset: 'studio-clay' | 'tactile-diagram';
  recommendedPrimitives: readonly string[];
}

export const VISUAL_ENGINES: Readonly<Record<VisualEngineCode, EngineMeta>> = Object.freeze({
  A: Object.freeze({
    engine: 'A',
    name: '3D Physical CAD Studio',
    tagline:
      'KeyShot-grade matte-clay 3D CAD cutaways with Color Lock materials, studio lighting, cutaway/explode controls, and volumetric flow ribbons for physical machines, hardware, vehicles, instruments, astronomy, and organs.',
    recommendedMotionPreset: 'studio-clay',
    recommendedPrimitives: Object.freeze([
      'cutaway-cylinder',
      'blade-ring',
      'gear',
      'shaft',
      'spring',
      'pipe',
      'flow-ribbon',
      'box',
      'cylinder',
      'cone',
      'torus',
      'sphere',
    ]),
  }),
  C: Object.freeze({
    engine: 'C',
    name: '2D Tactile Conceptual Studio',
    tagline:
      'Braun/Rams tactile instrument diagrams (switchboard strips, milled sliding tracks, ceramic stage nodes, A* obstacle-avoiding pipes, S-curve Bezier arcs) and 2.5D system-tier architectures for algorithms, protocols, ML, math, and finance.',
    recommendedMotionPreset: 'tactile-diagram',
    recommendedPrimitives: Object.freeze([
      'strip',
      'track',
      'stageNode',
      'flowPipe',
      'arcLink',
    ]),
  }),
});

interface SignalRule {
  label: string;
  /** Matched against accent-stripped, lowercased prompt text. */
  re: RegExp;
  /** Optional raw lowercased accented pattern for Vietnamese homograph precision. */
  rawRe?: RegExp;
  weight: number;
  spreadHint?: VisualSpreadKind;
  diagramModeHint?: RecommendedDiagramMode;
}

const SIGNAL_RULES: Record<VisualEngineCode, readonly SignalRule[]> = {
  A: [
    // English physical machines, fluid/thermal/optical devices, hardware, instruments, organs
    { label: 'jet engine', re: /\bjet engines?\b/, weight: 6, spreadHint: 'axial-cutaway' },
    { label: 'turbofan', re: /\bturbofans?\b/, weight: 6, spreadHint: 'axial-cutaway' },
    { label: 'venturi atomizer', re: /\bventuri\b|\batomizers?\b|\bperfume (bottle|spray|atomizer)\b/, weight: 6, spreadHint: 'cutaway-vessel' },
    { label: 'bernoulli', re: /\bbernoulli\b/, weight: 5, spreadHint: 'cutaway-vessel' },
    { label: 'lithium-ion battery', re: /\b(lithium[- ]ion|li[- ]ion|solid[- ]state) batter(y|ies)\b/, weight: 6, spreadHint: 'cutaway-vessel' },
    { label: 'battery', re: /\bbatter(y|ies)\b|\bfuel cells?\b|\bgalvanic cells?\b|\belectrolysis\b/, weight: 5, spreadHint: 'cutaway-vessel' },
    { label: 'heat pump & refrigeration', re: /\bheat pumps?\b|\bheat exchangers?\b|\brefrigeration( cycle)?\b|\brefrigerators?\b|\bair conditioners?\b/, weight: 6, spreadHint: 'axial-cutaway' },
    { label: 'nuclear reactor', re: /\b(nuclear|fission|fusion|tokamak)\s+reactors?\b|\bnuclear (fission|fusion)\b/, weight: 6, spreadHint: 'cutaway-vessel' },
    {
      label: 'electrical transformer',
      re: /\b(electrical|power|power[- ]grid|step[- ]up|step[- ]down|high[- ]voltage|isolation|distribution)\s+transformers?\b|\btransformers?\s+(steps?\s+(up|down)|voltage|windings?|coils?|cores?)\b/,
      weight: 6,
      spreadHint: 'exploded-stack',
    },
    { label: 'acoustic transducer', re: /\bloudspeakers?\b|\bspeaker drivers?\b|\bmicrophones?\b|\bsubwoofers?\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'acoustic instrument', re: /\b(grand )?pianos?\b|\bviolins?\b|\bguitars?\b|\bdouble[- ]escapement\b|\bpiano action\b/, weight: 6, spreadHint: 'linked-train' },
    { label: 'astronomy & planetary', re: /\bblack holes?\b|\bevent horizons?\b|\bgravitational lensing\b|\baccretion disks?\b|\borbital mechanics?\b|\bsolar system\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'medical implant', re: /\bneuralink\b|\bbrain implants?\b|\bcochlear implants?\b|\bpacemakers?\b|\bstents?\b|\bprostheti(c|cs)\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'hard drive', re: /\bhard (disk )?drives?\b|\bhdds?\b|\bmagnetic disks?\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'optoelectronics', re: /\blasers?\b|\boleds?\b|\blcds?\b|\blight[- ]emitting diodes?\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'solar & semiconductor', re: /\bp-?n junctions?\b|\bsolar (cells?|panels?)\b|\bphotovoltaics?\b|\bsemiconductors?\b|\btransistors?\b|\bmosfets?\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'locomotive & lift', re: /\b(steam )?locomotives?\b|\belevators?\b|\bescalators?\b/, weight: 6, spreadHint: 'linked-train' },
    { label: 'instruments & sensors', re: /\bgyroscopes?\b|\baccelerometers?\b|\bbarometers?\b|\bthermometers?\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'thermal engines', re: /\bstirling( engines?)?\b|\bdiesel( engines?)?\b|\bwankel( engines?)?\b|\brotary engines?\b|\binternal combustion\b|\b(four|two)[- ]stroke\b/, weight: 6, spreadHint: 'axial-cutaway' },
    { label: 'automotive hardware', re: /\bbrake calipers?\b|\bdisc brakes?\b|\bcarburetors?\b|\bfuel injectors?\b|\bshock absorbers?\b/, weight: 6, spreadHint: 'linked-train' },
    { label: 'molecular biology', re: /\bdna(\s+replication)?\b|\bcrispr\b|\bribosomes?\b|\benzymes?\b|\bcell membranes?\b|\bmitochondri(a|on)\b|\bsynapses?\b|\bneurons?\b/, weight: 6, spreadHint: 'cutaway-vessel' },
    { label: 'human heart', re: /\b(human )?heart( valves?| chambers?)?\b/, weight: 6, spreadHint: 'cutaway-vessel' },
    { label: 'automatic watch', re: /\b(automatic|mechanical|swiss) watch(es)?\b|\bclockwork\b|\bescapements?\b|\btourbillons?\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'car suspension', re: /\b(car |vehicle |double[- ]wishbone |macpherson )?suspension\b/, weight: 6, spreadHint: 'linked-train' },
    { label: 'airfoil lift', re: /\bairfoils?\b|\bwing lift\b|\baerodynamic lift\b/, weight: 6, spreadHint: 'axial-cutaway' },
    { label: 'camera lens assembly', re: /\bcamera lens(es| assembly)?\b|\blens assembly\b|\bshutter\b|\baperture\b|\bmicroscopes?\b|\btelescopes?\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'syringe & piston', re: /\bsyringes?\b|\bplungers?\b|\bpistons?\b|\bnozzles?\b/, weight: 5, spreadHint: 'cutaway-vessel' },
    { label: 'bicycle derailleur', re: /\b(bicycle |rear )?derailleurs?\b/, weight: 6, spreadHint: 'linked-train' },
    { label: 'car differential', re: /\b(car |open |limited[- ]slip )?differentials?\b(?! equations?)/, weight: 6, spreadHint: 'linked-train' },
    { label: 'pin tumbler lock', re: /\bpin[- ]tumbler\b/, weight: 6, spreadHint: 'axial-cutaway' },
    { label: 'physical lock', re: /\b(door |pad)?(?<!mutex |spin |read |write |dead|rw|distributed |optimistic |pessimistic |row |table |database |advisory )locks?\b(?!-free)/, weight: 3, spreadHint: 'axial-cutaway' },
    { label: 'planetary gear', re: /\bplanetary gears?\b|\bgear(box|s|train)?\b/, weight: 5, spreadHint: 'linked-train' },
    { label: 'wind & rocket turbine', re: /\bwind turbines?\b|\brocket engines?\b|\bsteam engines?\b|\belectric motors?\b|\bbrushless motors?\b|\bturbines?\b/, weight: 5, spreadHint: 'axial-cutaway' },
    { label: '3d cutaway', re: /\b3d\b|\bcutaway\b|\bexploded view\b|\bcad\b/, weight: 4, spreadHint: 'axial-cutaway' },
    {
      label: 'engine',
      re: /\b(?<!matching |search |query |inference |rendering |game |rule |workflow |policy )engines?\b/,
      weight: 3,
      spreadHint: 'axial-cutaway',
    },
    { label: 'robotics & hardware', re: /\brobot(ic)? arms?\b|\bactuators?\b|\bservos?\b|\bdrone\b|\bball bearings?\b|\bcompressors?\b|\bimpellers?\b|\brotors?\b|\bclutch(es)?\b/, weight: 4, spreadHint: 'linked-train' },
    { label: 'anatomy', re: /\banatomy\b|\borgans?\b|\blungs?\b|\bkidneys?\b|\bnephrons?\b|\bcochlea\b|\bsarcomeres?\b|\bskeleton\b/, weight: 5, spreadHint: 'cutaway-vessel' },
    {
      label: 'physical bridge & structure',
      re: /\bsuspension bridge\b|\bcathedrals?\b|\bdomes?\b|\btruss\b|\b(?<!wheatstone |diode |h-)bridges?\b(?!\s*rectifiers?)/,
      weight: 3,
      spreadHint: 'axial-cutaway',
    },
    { label: 'fluid & thermal', re: /\baerodynamics?\b|\bthermodynamics?\b|\blaminar flow\b|\bturbulent flow\b|\belectrochemistry\b|\banode\b|\bcathode\b/, weight: 3, spreadHint: 'cutaway-vessel' },

    // Vietnamese physical machines, hardware, biology, optics, mechanisms (accent-stripped + accented homograph disambiguation)
    { label: 'vi:dong co phan luc', re: /\bdong co (phan luc|tuabin|dot trong|dien|ten lua|hoi nuoc|diesel|4 ky|2 ky)\b/, weight: 6, spreadHint: 'axial-cutaway' },
    { label: 'vi:tuabin', re: /\btuabin( gio| khi| nuoc)?\b|\bcanh quat\b/, weight: 5, spreadHint: 'axial-cutaway' },
    { label: 'vi:o khoa bi', re: /\b(o khoa|khoa bi|khoa cua|khoa co)\b/, weight: 6, spreadHint: 'axial-cutaway' },
    { label: 'vi:may bien ap', re: /\bmay bien ap\b|\bbien ap dien\b|\bcuon day dien\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'vi:bo vi sai', re: /\bbo vi sai\b|\bvi sai (o to|xe hoi)\b|\bhop so\b|\bbanh rang\b/, weight: 6, spreadHint: 'linked-train' },
    { label: 'vi:dong ho co', re: /\bdong ho co\b|\bbo thoat\b|\bday cot\b/, weight: 6, spreadHint: 'exploded-stack' },
    { label: 'vi:pin lithium', re: /\bpin (lithium|li-?ion|the ran|nhien lieu|mat troi)\b|\bac quy\b/, weight: 6, spreadHint: 'cutaway-vessel' },
    { label: 'vi:sinh hoc & giai phau', re: /\bnhan doi dna\b|\btim nguoi\b|\bvan tim\b|\bgiai phau\b|\bphoi\b|\bte bao\b|\bty the\b/, weight: 6, spreadHint: 'cutaway-vessel' },
    { label: 'vi:cau treo & ket cau', re: /\bcau treo\b|\bcau day vang\b|\bket cau thep\b|\bmat cat 3d\b|\bmo hinh 3d\b|\bcat bo\b/, weight: 5, spreadHint: 'axial-cutaway' },
    { label: 'vi:bom & van co khi', re: /\bbom (nhiet|ly tam|thuy luc|chan khong)?\b|\bbinh xit\b|\bxi lanh\b|\bxy lanh\b|\bpiston\b|\bdieu hoa\b|\btu lanh\b|\bong kinh may anh\b/, weight: 5, spreadHint: 'cutaway-vessel' },
    { label: 'vi:phanh & thuy luc', re: /\bphanh (dia|thuy luc|tang trong|abs)\b|\bthang dia\b|\bhe thong thuy luc\b|\bvan thuy luc\b|\bmay nen( khi)?\b|\btruyen dong\b/, weight: 6, spreadHint: 'linked-train' },
    { label: 'vi:luoi dien & truyen tai', re: /\btruyen tai dien\b|\bdien cao ap\b|\bluoi dien\b|\btram bien ap\b|\bmay phat dien\b/, weight: 6, spreadHint: 'exploded-stack' },
  ],
  C: [
    // English CS, algorithms, data structures, protocols, distributed systems, ML, logic/circuits, math, finance
    { label: 'lru cache', re: /\b(lru|lfu) caches?\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'bloom filter', re: /\bbloom filters?\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'tree data structure', re: /\bb\+?-?trees?\b|\bred[- ]black trees?\b|\bavl trees?\b|\blsm[- ]trees?\b|\bmerkle trees?\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'hash table', re: /\bhash (tables?|maps?)\b|\bconsistent hashing\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'tcp handshake', re: /\btcp (handshake|congestion|flow|window)?\b|\bthree[- ]way handshake\b|\btls handshake\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'raft consensus', re: /\braft( consensus)?\b|\bpaxos\b|\bbyzantine fault\b|\btwo[- ]phase commit\b|\b2pc\b/, weight: 6, spreadHint: 'system-tiers', diagramModeHint: 'isometric' },
    {
      label: 'transformer self-attention',
      re: /\btransformer\s+(self[- ]?attention|architecture|model|block|layer|decoder|encoder)\b|\bself[- ]?attention\b|\bmulti[- ]?head attention\b/,
      weight: 6,
      spreadHint: 'concept-plate',
      diagramModeHint: 'tactile',
    },
    { label: 'neural network & ml', re: /\bgradient descent\b|\bbackpropagation\b|\bneural networks?\b|\bdiffusion models?\b|\bllms?\b|\bkv cache\b|\brag pipeline\b|\bsoftmax\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'multi-agent & microservices', re: /\bmulti[- ]agent\b|\bmicroservices?\b|\borchestrat(or|ion)\b|\bcontrol plane\b|\bservice mesh\b|\bcloud architecture\b/, weight: 6, spreadHint: 'system-tiers', diagramModeHint: 'isometric' },
    { label: 'data pipeline', re: /\bmap[- ]?reduce\b|\bspark\b|\bdata pipeline\b|\bevent sourcing\b|\bmessage queues?\b|\bkafka\b/, weight: 6, spreadHint: 'system-tiers', diagramModeHint: 'isometric' },
    { label: 'order book & finance', re: /\border books?\b|\bmatching engines?\b|\bmarket makers?\b|\bclearing house\b|\bdouble[- ]entry\b|\bliquidity pools?\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'circuit logic', re: /\b(rc|rl|rlc|lc) circuits?\b|\bcircuit logic\b|\blogic gates?\b|\bflip[- ]flops?\b|\bboolean logic\b|\bop[- ]amps?\b|\bwheatstone bridge\b|\b(bridge|full[- ]wave|half[- ]wave)\s+rectifiers?\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'state machine', re: /\b(finite )?state machines?\b|\bautomata\b|\bturing machines?\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'economics', re: /\bsupply[- ]and[- ]demand\b|\bsupply[- ]demand\b|\bprice elasticity\b|\bphillips curve\b|\beconomics?\b|\bmicroeconomics?\b|\bmacroeconomics?\b/, weight: 5, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'distributed systems', re: /\bdistributed systems?\b|\bvector clocks?\b|\bcrdts?\b|\bgossip protocol\b/, weight: 5, spreadHint: 'system-tiers', diagramModeHint: 'isometric' },
    { label: 'networking protocol', re: /\b(dns|http\/?[23]?|quic|bgp|grpc|oauth|jwt|websocket)s?\b/, weight: 5, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'database internals', re: /\b(mvcc|write[- ]ahead log|query planner|database index|sql joins?|sharding)\b/, weight: 5, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    {
      label: 'data replication',
      re: /\b(database|raft|paxos|leader|log|state[- ]machine|multi[- ]region|async|sync)\s+replication\b/,
      weight: 6,
      spreadHint: 'system-tiers',
      diagramModeHint: 'isometric',
    },
    { label: 'concurrency & locks', re: /\bmutex(es)?\b|\b(mutex|distributed|optimistic|pessimistic|spin|row|table|advisory)\s+locks?\b|\block[- ]free\b|\bdeadlocks?\b|\bevent loop\b|\bgarbage collection\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'rate limiter', re: /\brate limiters?\b|\btoken bucket\b|\bload balancers?\b|\bcircuit breakers?\b|\bexponential backoff\b|\bretr(y|ies)\b/, weight: 5, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'math & proof', re: /\b(math(ematical)? )?proofs?\b|\btheorems?\b|\bdifferential equations?\b|\blinear algebra\b|\bbayes'? theorem\b|\bfourier transform\b/, weight: 5, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'algorithms', re: /\b(quicksort|mergesort|heapsort|dijkstra|a\*|dynamic programming|topological sort|binary search|algorithms?|data structures?)\b/, weight: 5, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'software & protocols', re: /\bcach(e|es|ing)\b|\bprotocols?\b|\bhandshakes?\b|\bconsensus\b|\bdatabases?\b|\bencryption\b|\bblockchain\b|\bcompilers?\b|\bsoftware architecture\b|\bsystem architecture\b/, weight: 4, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },

    // Vietnamese CS, algorithms, distributed systems, ML, finance, math, homograph disambiguation
    { label: 'vi:bo nho dem', re: /\bbo nho dem\b|\bcache lru\b|\bbo loc bloom\b|\bbang bam\b|\bcay nhi phan\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'vi:giao thuc mang', re: /\bgiao thuc (tcp|http|tls|mang|quorum|raft)\b|\bbat tay ba buoc\b|\bdinh tuyen goi tin\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'vi:kien truc he thong', re: /\b(kien truc|mo hinh) (he thong|phan mem|microservice|da tac tu|multi-?agent|dam may|transformer)\b|\bhe thong phan tan\b|\bdong thuan raft\b/, weight: 6, spreadHint: 'system-tiers', diagramModeHint: 'isometric' },
    { label: 'vi:khoa dong bo', re: /\bkhoa (dong bo|mutex|phan tan|lac quan|bi quan|tuyen trinh|giao dich)\b|\bdeadlock\b|\btac nghen tien trinh\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'vi:sao chep du lieu', re: /\bsao chep (du lieu|log|co so du lieu|ban sao)\b|\bco so du lieu\b|\bchi muc sql\b/, weight: 6, spreadHint: 'system-tiers', diagramModeHint: 'isometric' },
    { label: 'vi:phuong trinh vi phan', re: /\bphuong trinh vi phan\b|\btoan hoc\b|\bchung minh\b|\bxac suat\b|\bdai so tuyen tinh\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'vi:mach chinh luu cau', re: /\bmach chinh luu cau\b|\bcau wheatstone\b|\bmach logic\b|\bcong logic\b|\bmach dien tu\b/, weight: 6, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'vi:tri tue nhan tao & thuat toan', re: /\bthuat toan\b|\bcau truc du lieu\b|\bmang no-?ron\b|\bhoc may\b|\btu chu y\b|\bchuoi du lieu\b|\bcan bang tai\b|\bdong co tim kiem\b|\bcong cu tim kiem\b/, weight: 5, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
    { label: 'vi:kinh te & tai chinh', re: /\bcung cau\b|\bkinh te hoc\b|\bso lenh\b|\bthanh toan bu tru\b|\bquy trinh nghiep vu\b/, weight: 5, spreadHint: 'concept-plate', diagramModeHint: 'tactile' },
  ],
};

const OVERRIDE_ALIASES: Record<string, VisualEngineCode> = {
  A: 'A',
  '3D': 'A',
  PHYSICAL: 'A',
  CAD: 'A',
  C: 'C',
  '2D': 'C',
  CONCEPTUAL: 'C',
  TACTILE: 'C',
};

function normalizeOverride(raw?: string): VisualEngineCode | null {
  if (!raw || !raw.trim()) return null;
  const code = raw.trim().toUpperCase();
  if (code in OVERRIDE_ALIASES) {
    return OVERRIDE_ALIASES[code]!;
  }
  if (code === 'B') {
    throw new RangeError(
      `Invalid engine override "${raw}". Engine B has been retired — Visualize v4 uses the 2-Engine architecture: "A" ("3d", "physical") for 3D Physical CAD, or "C" ("2d", "conceptual") for 2D Tactile Conceptual.`,
    );
  }
  throw new RangeError(
    `Invalid engine override "${raw}". Expected "A" ("3d", "physical") or "C" ("2d", "conceptual").`,
  );
}

function defaultSpreadFor(engine: VisualEngineCode): VisualSpreadKind {
  return engine === 'A' ? 'axial-cutaway' : 'concept-plate';
}

function defaultDiagramModeFor(
  engine: VisualEngineCode,
  spread: VisualSpreadKind,
): RecommendedDiagramMode {
  if (engine === 'A') return '3d';
  return spread === 'system-tiers' ? 'isometric' : 'tactile';
}

/**
 * Deterministically routes any English or Vietnamese topic prompt to:
 * - Engine A (3D Physical CAD Studio) -> `mode: "3d"` + `studio-clay` preset
 * - Engine C (2D Tactile Conceptual Studio) -> `mode: "tactile"` or `"isometric"` + `tactile-diagram` preset
 */
export function routeVisualTopic(
  prompt: string,
  options: { engine?: string } = {},
): VisualTopicRouteResult {
  const override = normalizeOverride(options.engine);
  if (override) {
    const meta = VISUAL_ENGINES[override];
    const spread = defaultSpreadFor(override);
    return {
      engine: meta.engine,
      name: meta.name,
      tagline: meta.tagline,
      recommendedDiagramMode: defaultDiagramModeFor(override, spread),
      recommendedSpread: spread,
      recommendedMotionPreset: meta.recommendedMotionPreset,
      reason: `Manual override (--engine ${options.engine} -> ${override}) selected ${meta.name}.`,
      confidence: 1,
      ambiguous: false,
      matchedSignals: [`override:${override}`],
      recommendedPrimitives: [...meta.recommendedPrimitives],
    };
  }

  const rawLower = String(prompt ?? '').trim().toLowerCase();
  const norm = normalizeText(rawLower);

  const scores: Record<VisualEngineCode, number> = { A: 0, C: 0 };
  const matches: Record<VisualEngineCode, Array<SignalRule>> = { A: [], C: [] };

  if (norm.length > 0) {
    for (const code of ['A', 'C'] as const) {
      for (const rule of SIGNAL_RULES[code]) {
        const hit = rule.re.test(norm) || (rule.rawRe ? rule.rawRe.test(rawLower) : false);
        if (hit) {
          scores[code] += rule.weight;
          matches[code].push(rule);
        }
      }
    }
  }

  const ranked = (['A', 'C'] as const)
    .map((code) => ({
      code,
      score: scores[code],
      maxWeight: matches[code].reduce((m, r) => Math.max(m, r.weight), 0),
      order: code === 'C' ? 1 : 0,
    }))
    .sort((x, y) => y.score - x.score || y.maxWeight - x.maxWeight || y.order - x.order);

  const winner = ranked[0]!;
  const runnerUp = ranked[1]!;

  if (winner.score === 0) {
    const meta = VISUAL_ENGINES.C;
    return {
      engine: 'C',
      name: meta.name,
      tagline: meta.tagline,
      recommendedDiagramMode: 'tactile',
      recommendedSpread: 'concept-plate',
      recommendedMotionPreset: meta.recommendedMotionPreset,
      reason:
        'No physical CAD signals detected; defaulting to Engine C (2D Tactile Conceptual Studio) for clean conceptual diagrams.',
      confidence: 0.35,
      ambiguous: true,
      matchedSignals: [],
      recommendedPrimitives: [...meta.recommendedPrimitives],
    };
  }

  const sortedWinnerMatches = matches[winner.code]
    .slice()
    .sort((a, b) => b.weight - a.weight || a.label.localeCompare(b.label));
  const uniqueSignals = [...new Set(sortedWinnerMatches.map((m) => m.label))];

  const topWithSpread = sortedWinnerMatches.find((m) => m.spreadHint);
  const spread = topWithSpread?.spreadHint ?? defaultSpreadFor(winner.code);
  const topWithMode = sortedWinnerMatches.find((m) => m.diagramModeHint);
  const recommendedDiagramMode =
    winner.code === 'A'
      ? '3d'
      : topWithMode?.diagramModeHint ?? defaultDiagramModeFor('C', spread);

  const margin = winner.score - runnerUp.score;
  const total = winner.score + runnerUp.score;
  const rawConfidence =
    margin === 0
      ? Math.min(0.55, 0.45 + Math.min(0.1, (winner.score / 12) * 0.1))
      : 0.58 +
        Math.min(0.24, (winner.score / 12) * 0.24) +
        Math.min(0.17, (margin / Math.max(1, total)) * 0.17);
  const confidence = Number(Math.max(0.45, Math.min(0.99, rawConfidence)).toFixed(2));

  const meta = VISUAL_ENGINES[winner.code];
  const cited = uniqueSignals.slice(0, 3).join(', ');
  return {
    engine: meta.engine,
    name: meta.name,
    tagline: meta.tagline,
    recommendedDiagramMode,
    recommendedSpread: spread,
    recommendedMotionPreset: meta.recommendedMotionPreset,
    reason: `Matched ${meta.name} signals (${cited}) with score ${winner.score} vs runner-up ${runnerUp.code} (${runnerUp.score}).`,
    confidence,
    ambiguous: confidence < 0.6,
    matchedSignals: uniqueSignals,
    recommendedPrimitives: [...meta.recommendedPrimitives],
  };
}
