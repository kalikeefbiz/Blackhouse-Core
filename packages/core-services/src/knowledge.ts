// The knowledge index: Markdown split into headed sections (stored verbatim, never summarised) and a
// ranked search over them. Pure functions: the CLI and the workspace call the same ones.
import type { DocumentKind, IndexedSection, KnowledgeDocument } from "@kalikeefbiz/bh-contracts";
import type { CoreData } from "./data.ts";

const STOP = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "it", "be", "as", "at", "by", "with", "its", "this", "that", "are", "from"]);

/** Lower-case word tokens, stop words removed. */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const m of text.toLowerCase().matchAll(/[\p{L}\p{N}]+(?:[._-][\p{L}\p{N}]+)*/gu)) {
    const w = m[0];
    if (STOP.has(w)) continue;
    out.push(w);
    // Also index the parts of joined words (BHWE_0_1, humanoid_v1, check-skeleton.ts).
    if (/[._-]/.test(w)) for (const part of w.split(/[._-]+/)) if (part && !STOP.has(part)) out.push(part);
  }
  return out;
}

/**
 * Splits Markdown into sections at ATX headings, ignoring headings inside fenced code. Text before the first
 * heading becomes a level-0 section. Section text is the source text verbatim (trimmed).
 */
export function indexMarkdown(markdown: string, title = "(preamble)"): IndexedSection[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const sections: IndexedSection[] = [];
  let current: IndexedSection = { heading: title, level: 0, line: 1, text: "" };
  let body: string[] = [];
  let fence: string | null = null;
  const flush = () => {
    current.text = body.join("\n").trim();
    if (current.level > 0 || current.text) sections.push(current);
  };
  lines.forEach((line, i) => {
    const f = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (f) {
      const marker = f[1]!;
      if (fence === null) fence = marker[0]!;
      else if (marker[0] === fence) fence = null;
    }
    const h = fence === null ? /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line) : null;
    if (h && !f) {
      flush();
      current = { heading: h[2]!.trim(), level: h[1]!.length, line: i + 1, text: "" };
      body = [];
    } else {
      body.push(line);
    }
  });
  flush();
  return sections;
}

export interface SearchOptions {
  limit?: number;
  scope?: string;
  kind?: DocumentKind;
}

export interface SearchHit {
  documentId: string;
  title: string;
  kind: DocumentKind;
  scope: string;
  repository: string | null;
  path: string | null;
  commit: string | null;
  url: string | null;
  heading: string;
  line: number;
  score: number;
  matched: string[];
  snippet: string;
}

interface Entry {
  doc: KnowledgeDocument;
  section: IndexedSection;
  tf: Map<string, number>;
  length: number;
  haystack: string;
}
interface Prepared {
  entries: Entry[];
  df: Map<string, number>;
  avgLength: number;
}

const cache = new WeakMap<object, Prepared>();
const HEADING_WEIGHT = 3;

function prepare(data: CoreData): Prepared {
  const hit = cache.get(data.knowledgeIndex);
  if (hit) return hit;
  const docs = new Map(data.knowledgeSources.documents.map((d) => [d.id, d]));
  const entries: Entry[] = [];
  const df = new Map<string, number>();
  for (const indexed of data.knowledgeIndex.documents) {
    const doc = docs.get(indexed.id);
    if (!doc) continue;
    for (const section of indexed.sections) {
      const tf = new Map<string, number>();
      const add = (t: string, w: number) => tf.set(t, (tf.get(t) ?? 0) + w);
      const head = tokenize(section.heading);
      const body = tokenize(section.text);
      for (const t of head) add(t, HEADING_WEIGHT);
      for (const t of body) add(t, 1);
      for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
      entries.push({ doc, section, tf, length: head.length * HEADING_WEIGHT + body.length, haystack: `${section.heading}\n${section.text}`.toLowerCase() });
    }
  }
  const avgLength = entries.reduce((s, e) => s + e.length, 0) / Math.max(1, entries.length);
  const prepared = { entries, df, avgLength };
  cache.set(data.knowledgeIndex, prepared);
  return prepared;
}

function snippet(text: string, terms: string[], width = 220): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const lower = flat.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const i = lower.indexOf(t);
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) return flat.slice(0, width) + (flat.length > width ? "…" : "");
  const start = Math.max(0, at - 60);
  const end = Math.min(flat.length, start + width);
  return (start > 0 ? "…" : "") + flat.slice(start, end) + (end < flat.length ? "…" : "");
}

/** Ranked matches (BM25 over sections, headings weighted, exact phrase boosted). Empty query, no hits. */
export function searchKnowledge(data: CoreData, query: string, options: SearchOptions = {}): SearchHit[] {
  const terms = [...new Set(tokenize(query))];
  if (terms.length === 0) return [];
  const { entries, df, avgLength } = prepare(data);
  const n = entries.length;
  const k1 = 1.2, b = 0.75;
  const phrase = query.trim().toLowerCase().replace(/\s+/g, " ");
  const hits: SearchHit[] = [];
  for (const e of entries) {
    if (options.scope && e.doc.scope !== options.scope) continue;
    if (options.kind && e.doc.kind !== options.kind) continue;
    let score = 0;
    const matched: string[] = [];
    for (const t of terms) {
      const tf = e.tf.get(t);
      if (!tf) continue;
      matched.push(t);
      const d = df.get(t) ?? 0;
      const idf = Math.log(1 + (n - d + 0.5) / (d + 0.5));
      score += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * e.length) / avgLength));
    }
    if (!matched.length) continue;
    score *= matched.length / terms.length; // favour sections that match every term
    if (terms.length > 1 && e.haystack.includes(phrase)) score *= 1.5;
    const src = e.doc.source;
    hits.push({
      documentId: e.doc.id,
      title: e.doc.title,
      kind: e.doc.kind,
      scope: e.doc.scope,
      repository: src.type === "git" ? src.repository : null,
      path: src.type === "git" ? src.path : (e.doc.contentFile ?? null),
      commit: src.type === "git" ? src.commit : null,
      url: src.type === "git"
        ? `https://github.com/${src.repository}/blob/${src.commit}/${src.path}#L${e.section.line}`
        : src.url,
      heading: e.section.heading,
      line: e.section.line,
      score: Math.round(score * 1000) / 1000,
      matched,
      snippet: snippet(e.section.text || e.section.heading, matched),
    });
  }
  hits.sort((a, b2) => b2.score - a.score || a.documentId.localeCompare(b2.documentId) || a.line - b2.line);
  return hits.slice(0, options.limit ?? 10);
}

/** The full, verbatim text of one indexed section, with its document. Null when it does not exist. */
export function getSection(data: CoreData, documentId: string, line: number): { document: KnowledgeDocument; section: IndexedSection } | null {
  const document = data.knowledgeSources.documents.find((d) => d.id === documentId);
  const section = data.knowledgeIndex.documents.find((d) => d.id === documentId)?.sections.find((s) => s.line === line);
  return document && section ? { document, section } : null;
}
