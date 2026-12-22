// SPDX-License-Identifier: MIT
// Dev-only helper: loads docs/api/openapi.yaml and validates payloads against its schemas.
// Used by the tests and by the dev mock endpoint. Not part of the published bundle.
//
// Implements only the JSON Schema keywords the contract uses. Any other keyword is
// reported as an error, so a spec change cannot silently go unchecked.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

type Schema = Record<string, any>;

// String form: test environments may replace the global URL class.
const SPEC_PATH = join(dirname(fileURLToPath(import.meta.url)), '../docs/api/openapi.yaml');
export const spec: Schema = parse(readFileSync(SPEC_PATH, 'utf8'));

const KNOWN = new Set([
  '$ref', 'type', 'required', 'properties', 'additionalProperties', 'enum',
  'minimum', 'maximum', 'minLength', 'maxLength', 'maxProperties', 'format', 'pattern', 'description',
  'const', 'if', 'then', 'else',
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolve(s: Schema): Schema {
  if (!s.$ref) return s;
  return (s.$ref as string).replace(/^#\//, '').split('/').reduce((o: Schema, k) => o[k], spec);
}

function check(schema: Schema | boolean, v: unknown, at: string, out: string[]) {
  // Boolean schemas: `false` forbids the value (e.g. `score: false` for open feedback), `true` allows anything.
  if (schema === false) return void out.push(`${at}: not allowed`);
  if (schema === true) return;
  const s = resolve(schema);
  for (const k of Object.keys(s)) if (!KNOWN.has(k)) out.push(`${at}: unsupported schema keyword "${k}"`);
  const t = s.type;
  const isObject = !!v && typeof v == 'object' && !Array.isArray(v);
  // Untyped schemas (if/then/else branches) still apply their object keywords to objects.
  if (t == 'object' || (t == null && isObject && (s.required || s.properties))) {
    if (!isObject) return void out.push(`${at}: expected object`);
    const o = v as Record<string, unknown>;
    const keys = Object.keys(o);
    for (const r of s.required ?? []) if (!(r in o)) out.push(`${at}: missing required "${r}"`);
    if (s.maxProperties != null && keys.length > s.maxProperties) out.push(`${at}: more than ${s.maxProperties} properties`);
    for (const k of keys) {
      // `in`, not truthiness: a `false` property schema must still be checked (it forbids the key).
      if (s.properties && k in s.properties) check(s.properties[k], o[k], `${at}.${k}`, out);
      else if (s.additionalProperties === false) out.push(`${at}: unexpected property "${k}"`);
      else if (typeof s.additionalProperties == 'object') check(s.additionalProperties, o[k], `${at}.${k}`, out);
    }
  } else if (t == 'string') {
    if (typeof v != 'string') return void out.push(`${at}: expected string`);
    if (s.minLength != null && v.length < s.minLength) out.push(`${at}: shorter than ${s.minLength}`);
    if (s.maxLength != null && v.length > s.maxLength) out.push(`${at}: longer than ${s.maxLength}`);
    if (s.format == 'uuid' && !UUID.test(v)) out.push(`${at}: not a uuid`);
    // ECMA-262 regex, unanchored, as JSON Schema defines `pattern`.
    if (s.pattern != null && !new RegExp(s.pattern, 'u').test(v)) out.push(`${at}: does not match ${s.pattern}`);
  } else if (t == 'integer') {
    if (!Number.isInteger(v)) return void out.push(`${at}: expected integer`);
    if (s.minimum != null && (v as number) < s.minimum) out.push(`${at}: below ${s.minimum}`);
    if (s.maximum != null && (v as number) > s.maximum) out.push(`${at}: above ${s.maximum}`);
  } else if (t != null) {
    out.push(`${at}: unsupported type "${t}"`);
  }
  if (s.enum && !s.enum.includes(v)) out.push(`${at}: not one of ${s.enum.join(', ')}`);
  if ('const' in s && v !== s.const) out.push(`${at}: must be ${JSON.stringify(s.const)}`);
  // if/then/else: the `if` schema only decides which branch applies; its own errors are discarded.
  if (s.if) {
    const probe: string[] = [];
    check(s.if, v, at, probe);
    const branch = probe.length ? s.else : s.then;
    if (branch !== undefined) check(branch, v, at, out);
  }
}

/** Request body content for `POST <path>` (e.g. "/v1/feedback"). */
export function requestBody(path: string): { schema: Schema; examples: Record<string, unknown> } {
  const c = spec.paths[path].post.requestBody.content['application/json'];
  const examples: Record<string, unknown> = {};
  for (const [name, ex] of Object.entries<any>(c.examples ?? {})) examples[name] = ex.value;
  return { schema: c.schema, examples };
}

/** Returns a list of validation errors (empty when valid) for a request body sent to `path`. */
export function validateRequest(path: string, body: unknown): string[] {
  const out: string[] = [];
  check(requestBody(path).schema, body, 'body', out);
  return out;
}

/**
 * The text/plain form of an impression: JSON text with the project key as `key`. Returns the key
 * and the rest of the body, or null when the text is not a JSON object with a string `key`.
 */
export function parseKeyed(text: string): { key: string; body: Record<string, unknown> } | null {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return null;
  }
  if (!v || typeof v != 'object' || Array.isArray(v)) return null;
  const { key, ...body } = v as Record<string, unknown>;
  return typeof key == 'string' && key ? { key, body } : null;
}

/** The contract's example of the text/plain form of `POST <path>`. */
export function plainExample(path: string): string {
  return spec.paths[path].post.requestBody.content['text/plain'].example;
}
