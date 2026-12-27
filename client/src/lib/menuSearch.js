function normalize(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prevDiag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = prev[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, prevDiag + cost);
      prevDiag = temp;
    }
  }
  return prev[b.length];
}

function typoLimit(token) {
  const len = token.length;
  if (len <= 2) return 0;
  if (len <= 4) return 1;
  if (len <= 7) return 2;
  return 3;
}

/** A query word matches a name word by prefix, or by a small typo on the whole word. */
function wordMatches(token, word) {
  if (!token || !word) return false;
  if (word.startsWith(token)) return true;
  const limit = typoLimit(token);
  if (limit === 0) return false;
  if (Math.abs(token.length - word.length) > limit) return false;
  return levenshtein(token, word) <= limit;
}

/**
 * Items whose names match the query. An empty query leaves the list unchanged.
 * Each typed word must match a word in the name. "lat" finds Latte, not Chocolate.
 */
export function filterMenuItemsByName(items, query) {
  const list = Array.isArray(items) ? items : [];
  const tokens = normalize(query).split(" ").filter(Boolean);
  if (!tokens.length) return list;
  return list.filter((item) => {
    const words = normalize(item?.name).split(" ").filter(Boolean);
    return tokens.every((token) => words.some((word) => wordMatches(token, word)));
  });
}
