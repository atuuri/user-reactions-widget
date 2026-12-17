// SPDX-License-Identifier: MIT
// Build-only: the element's private members that the minifier shortens in the bundle (vite.config.ts), for the
// 8 kB budget. Every occurrence of a listed name is renamed, so a name must never also be a host API, a wire
// field, an attribute, an event detail field, a public method or a `Strings` key: not `score`, `type`, `key`,
// `max`, `replace`, `send`, `hidden` or the like. test/embed.test.ts checks the list against the Strings keys.

export const MANGLED = /^(fid|failed|seen|thanked|hover|ptr|gone|timer|closer|floating|dismiss|thx|guard|expand|unwatch|rove|attr|emit|fail|init|watch|keep|gen|arm|count|queue|rate|submit|buttons|done)$/;
