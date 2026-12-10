import { getElementInfo, isAnionElement, normalizeElementSymbol } from './elements';
import { wrap01 } from './geometry';
import type { CrystalStructure, ElementSymbol, Site } from './types';

interface AffineAxis {
  cx: number;
  cy: number;
  cz: number;
  t: number;
}

type SymOp = [AffineAxis, AffineAxis, AffineAxis];

/** Strip CIF ESD uncertainty parentheses: "5.3962(4)" -> 5.3962 */
function parseCifFloat(token: string | undefined, fallback = Number.NaN): number {
  if (!token) return fallback;
  const cleaned = token.trim().replace(/\([^)]*\)/g, '');
  if (!cleaned || cleaned === '.' || cleaned === '?') return fallback;
  const v = Number(cleaned);
  return Number.isFinite(v) ? v : fallback;
}

/** Tokenize CIF content handling comments, quotes, and multiline ;...; strings. */
function tokenizeCif(text: string): string[] {
  const tokens: string[] = [];
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    // Multiline semicolon text field
    if (line.startsWith(';')) {
      const buf: string[] = [line.slice(1)];
      i++;
      while (i < lines.length && !lines[i].startsWith(';')) {
        buf.push(lines[i]);
        i++;
      }
      tokens.push(buf.join('\n').trim());
      i++;
      continue;
    }

    let j = 0;
    const len = line.length;
    while (j < len) {
      const ch = line[j];
      if (ch === ' ' || ch === '\t') {
        j++;
        continue;
      }
      if (ch === '#') {
        break; // comment to end of line
      }
      if (ch === "'" || ch === '"') {
        const quote = ch;
        j++;
        const start = j;
        while (j < len) {
          if (
            line[j] === quote &&
            (j + 1 >= len || line[j + 1] === ' ' || line[j + 1] === '\t')
          ) {
            break;
          }
          j++;
        }
        tokens.push(line.slice(start, j));
        j++;
        continue;
      }
      const start = j;
      while (j < len && line[j] !== ' ' && line[j] !== '\t' && line[j] !== '#') {
        j++;
      }
      tokens.push(line.slice(start, j));
    }
    i++;
  }

  return tokens;
}

/** Parse one linear symmetry expression like "-x+1/2", "y-x", "2/3+z", "-0.25-y". */
function parseSymAxis(expr: string): AffineAxis | null {
  const s = expr.replace(/\s+/g, '').toLowerCase();
  if (!s) return null;

  let cx = 0;
  let cy = 0;
  let cz = 0;
  let t = 0;

  // Split into signed terms using regex
  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms) return null;

  for (const term of terms) {
    const mVar = term.match(/^([+-]?)(\d*(?:\.\d+)?)?\*?([xyz])$/);
    if (mVar) {
      const sign = mVar[1] === '-' ? -1 : 1;
      const coeff = mVar[2] ? Number(mVar[2]) : 1;
      const val = sign * coeff;
      if (mVar[3] === 'x') cx += val;
      else if (mVar[3] === 'y') cy += val;
      else if (mVar[3] === 'z') cz += val;
      continue;
    }

    const mFrac = term.match(/^([+-]?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (mFrac) {
      const num = Number(mFrac[1]);
      const den = Number(mFrac[2]);
      if (den !== 0) t += num / den;
      continue;
    }

    const mNum = Number(term);
    if (Number.isFinite(mNum)) {
      t += mNum;
      continue;
    }

    return null;
  }

  return { cx, cy, cz, t };
}

function parseSymOp(opStr: string): SymOp | null {
  const parts = opStr.split(',');
  if (parts.length !== 3) return null;
  const a0 = parseSymAxis(parts[0]);
  const a1 = parseSymAxis(parts[1]);
  const a2 = parseSymAxis(parts[2]);
  if (!a0 || !a1 || !a2) return null;
  return [a0, a1, a2];
}

function applySymOp(
  op: SymOp,
  f: [number, number, number],
): [number, number, number] {
  const [x, y, z] = f;
  return [
    wrap01(op[0].cx * x + op[0].cy * y + op[0].cz * z + op[0].t),
    wrap01(op[1].cx * x + op[1].cy * y + op[1].cz * z + op[1].t),
    wrap01(op[2].cx * x + op[2].cy * y + op[2].cz * z + op[2].t),
  ];
}

function formatSubscriptFormula(counts: Map<string, number>, z: number): {
  pretty: string;
  plain: string;
} {
  const subs: Record<string, string> = {
    '0': '₀',
    '1': '₁',
    '2': '₂',
    '3': '₃',
    '4': '₄',
    '5': '₅',
    '6': '₆',
    '7': '₇',
    '8': '₈',
    '9': '₉',
    '.': '.',
  };
  const toSub = (n: string) =>
    n
      .split('')
      .map((ch) => subs[ch] ?? ch)
      .join('');

  // Order cations first (by atomic number ascending), anions last (O at very end)
  const entries = Array.from(counts.entries()).sort(([ea], [eb]) => {
    const aAn = isAnionElement(ea) ? 1 : 0;
    const bAn = isAnionElement(eb) ? 1 : 0;
    if (aAn !== bAn) return aAn - bAn;
    if (ea === 'O') return 1;
    if (eb === 'O') return -1;
    return getElementInfo(ea).z - getElementInfo(eb).z;
  });

  // Compute GCD if integer counts
  let divisor = z > 0 ? z : 1;
  if (divisor === 1) {
    const ints = entries.map(([, c]) => Math.round(c));
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = ints.reduce((acc, v) => gcd(acc, v), ints[0] ?? 1);
    if (g > 1) divisor = g;
  }

  let pretty = '';
  let plain = '';
  for (const [el, rawCount] of entries) {
    const val = rawCount / divisor;
    const rounded = Math.abs(val - Math.round(val)) < 0.03 ? Math.round(val) : Number(val.toFixed(2));
    const numStr = rounded === 1 ? '' : String(rounded);
    pretty += el + (numStr ? toSub(numStr) : '');
    plain += el + numStr;
  }
  return { pretty: pretty || 'Custom', plain: plain || 'Custom' };
}

/**
 * Parse a standard crystallographic .cif file into a CrystalStructure
 * with full symmetry expansion and automatic polyhedra detection.
 */
export function parseCif(cifText: string, fileName = 'custom.cif'): CrystalStructure {
  const tokens = tokenizeCif(cifText);
  if (tokens.length === 0) {
    throw new Error('Empty CIF file.');
  }

  const tags = new Map<string, string>();
  const loops: { headers: string[]; rows: string[][] }[] = [];

  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    const lower = tok.toLowerCase();

    if (lower.startsWith('data_')) {
      if (!tags.has('_data_name')) {
        tags.set('_data_name', tok.slice(5));
      }
      i++;
      continue;
    }

    if (lower === 'loop_') {
      i++;
      const headers: string[] = [];
      while (i < tokens.length && tokens[i].startsWith('_')) {
        headers.push(tokens[i].toLowerCase());
        i++;
      }
      const cols = headers.length;
      const rows: string[][] = [];
      if (cols > 0) {
        while (
          i < tokens.length &&
          !tokens[i].startsWith('_') &&
          tokens[i].toLowerCase() !== 'loop_' &&
          !tokens[i].toLowerCase().startsWith('data_')
        ) {
          const row: string[] = [];
          for (let c = 0; c < cols && i < tokens.length; c++) {
            row.push(tokens[i]);
            i++;
          }
          if (row.length === cols) rows.push(row);
        }
        loops.push({ headers, rows });
      }
      continue;
    }

    if (tok.startsWith('_')) {
      const key = lower;
      const val = i + 1 < tokens.length ? tokens[i + 1] : '';
      if (!val.startsWith('_') && val.toLowerCase() !== 'loop_') {
        tags.set(key, val);
        i += 2;
      } else {
        i++;
      }
      continue;
    }

    i++;
  }

  const a = parseCifFloat(tags.get('_cell_length_a'));
  const b = parseCifFloat(tags.get('_cell_length_b'));
  const c = parseCifFloat(tags.get('_cell_length_c'));
  const alpha = parseCifFloat(tags.get('_cell_angle_alpha'), 90);
  const beta = parseCifFloat(tags.get('_cell_angle_beta'), 90);
  const gamma = parseCifFloat(tags.get('_cell_angle_gamma'), 90);

  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c) || a <= 0 || b <= 0 || c <= 0) {
    throw new Error('Missing or invalid _cell_length_a/b/c parameters in CIF.');
  }

  // Extract symmetry operations if present
  const symOps: SymOp[] = [];
  for (const loop of loops) {
    const idx = loop.headers.findIndex(
      (h) =>
        h === '_space_group_symop_operation_xyz' ||
        h === '_symmetry_equiv_pos_as_xyz',
    );
    if (idx >= 0) {
      for (const row of loop.rows) {
        const parsed = parseSymOp(row[idx]);
        if (parsed) symOps.push(parsed);
      }
    }
  }
  if (symOps.length === 0) {
    // Identity fallback (P1 or already-expanded CIF)
    symOps.push([
      { cx: 1, cy: 0, cz: 0, t: 0 },
      { cx: 0, cy: 1, cz: 0, t: 0 },
      { cx: 0, cy: 0, cz: 1, t: 0 },
    ]);
  }

  // Extract asymmetric atom sites
  const asymSites: Site[] = [];
  for (const loop of loops) {
    const ix = loop.headers.indexOf('_atom_site_fract_x');
    const iy = loop.headers.indexOf('_atom_site_fract_y');
    const iz = loop.headers.indexOf('_atom_site_fract_z');
    if (ix < 0 || iy < 0 || iz < 0) continue;

    const iType = loop.headers.indexOf('_atom_site_type_symbol');
    const iLabel = loop.headers.indexOf('_atom_site_label');
    const iOcc = loop.headers.indexOf('_atom_site_occupancy');
    const iWyck = loop.headers.indexOf('_atom_site_wyckoff_symbol');

    for (const row of loop.rows) {
      const fx = parseCifFloat(row[ix]);
      const fy = parseCifFloat(row[iy]);
      const fz = parseCifFloat(row[iz]);
      if (!Number.isFinite(fx) || !Number.isFinite(fy) || !Number.isFinite(fz)) {
        continue;
      }
      const rawType = iType >= 0 ? row[iType] : '';
      const rawLabel = iLabel >= 0 ? row[iLabel] : rawType;
      const element = normalizeElementSymbol(rawType || rawLabel);
      const occupancy = iOcc >= 0 ? parseCifFloat(row[iOcc], 1) : 1;
      const wyckoff = iWyck >= 0 && row[iWyck] !== '?' && row[iWyck] !== '.' ? row[iWyck] : undefined;

      asymSites.push({
        element,
        frac: [wrap01(fx), wrap01(fy), wrap01(fz)],
        label: rawLabel || element,
        wyckoff,
        occupancy: occupancy > 0 ? occupancy : 1,
      });
    }
  }

  if (asymSites.length === 0) {
    throw new Error('No _atom_site_fract_x/y/z coordinates found in CIF.');
  }

  // Symmetry expansion with fractional deduplication (handles periodic wrap near 0/1)
  const expanded: Site[] = [];
  const tol = 0.004;

  const isNearFrac = (
    p: [number, number, number],
    q: [number, number, number],
  ) => {
    const df = (u: number, v: number) => {
      let d = Math.abs(u - v);
      if (d > 0.5) d = 1 - d;
      return d;
    };
    return df(p[0], q[0]) < tol && df(p[1], q[1]) < tol && df(p[2], q[2]) < tol;
  };

  for (const s of asymSites) {
    for (const op of symOps) {
      const f = applySymOp(op, s.frac);
      const dup = expanded.some(
        (ex) => ex.element === s.element && isNearFrac(ex.frac, f),
      );
      if (!dup) {
        expanded.push({
          ...s,
          frac: f,
        });
      }
    }
  }

  // Determine metadata
  const sgName =
    tags.get('_space_group_name_h-m_alt') ??
    tags.get('_symmetry_space_group_name_h-m') ??
    'P1';
  const sgNum = parseCifFloat(
    tags.get('_space_group_it_number') ??
      tags.get('_symmetry_int_tables_number'),
  );
  const spaceGroup = Number.isFinite(sgNum)
    ? `${sgName.replace(/\s+/g, '')} (${Math.round(sgNum)})`
    : sgName.trim();

  const zRaw = parseCifFloat(tags.get('_cell_formula_units_z'));
  const z = Number.isFinite(zRaw) && zRaw >= 1 ? Math.round(zRaw) : 1;

  // Formula counts from expanded unit cell
  const counts = new Map<string, number>();
  for (const s of expanded) {
    counts.set(s.element, (counts.get(s.element) ?? 0) + (s.occupancy ?? 1));
  }
  const derivedFormula = formatSubscriptFormula(counts, z);
  const rawFormula =
    tags.get('_chemical_formula_structural') ??
    tags.get('_chemical_formula_sum');
  const formulaPlain = rawFormula
    ? rawFormula.replace(/\s+/g, '')
    : derivedFormula.plain;

  const baseName = fileName.replace(/\.cif$/i, '');
  const commonName =
    tags.get('_chemical_name_mineral') ??
    tags.get('_chemical_name_common') ??
    tags.get('_data_name') ??
    baseName;

  // Auto-select sensible polyhedra centers (non-anion cations, preferring B-site cations over huge A-sites)
  const uniqueElements = Array.from(counts.keys());
  const hasAnion = uniqueElements.some((el) => isAnionElement(el));
  const cations = uniqueElements.filter((el) => !isAnionElement(el));
  const bSiteCations = cations.filter(
    (el) => getElementInfo(el).covalentRadius <= 1.78,
  );
  const polyhedraCenters: ElementSymbol[] = hasAnion
    ? bSiteCations.length > 0
      ? bSiteCations
      : cations
    : [];

  return {
    id: `cif-${Date.now()}`,
    formula: derivedFormula.pretty,
    formulaPlain,
    name: `${commonName} (CIF)`,
    nameZh: `${commonName} (自定义 CIF)`,
    spaceGroup,
    spaceGroupNumber: Number.isFinite(sgNum) ? Math.round(sgNum) : undefined,
    z,
    lattice: { a, b, c, alpha, beta, gamma },
    sites: expanded,
    polyhedraCenters,
    description: `Imported from ${fileName}: ${expanded.length} atoms in unit cell (${symOps.length} symops applied).`,
    descriptionZh: `导入自 ${fileName}：单胞共 ${expanded.length} 个原子（已展开 ${symOps.length} 条对称操作）。`,
    references: [`Imported CIF: ${fileName}`],
    isCustomCif: true,
    defaultView: 'iso',
  };
}
