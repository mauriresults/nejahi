'use strict';
// Only return attributes shared by every matching row when the centre is ambiguous.
function resolveResult(rows, number) {
  const matches = rows.filter(row => row[0] === number);
  if (matches.length < 2) return { row: matches[0] };
  const choices = [...new Set(matches.map(row => row[5]))];
  if (choices.every(Boolean) && choices.length === matches.length)
    return { choices, matches };
  const first = matches[0];
  if (!first[1] || !matches.every(row => [1, 2, 4, 5].every(i => row[i] === first[i])))
    return { ambiguous: true };
  return { shared: true, row: [number, first[1], first[2], 0, first[4], first[5]] };
}
if (typeof module !== 'undefined') module.exports = { resolveResult };
