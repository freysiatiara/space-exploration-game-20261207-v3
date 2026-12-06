// The discovery log: the running record of what the expedition found,
// shown on screen and counted at the end.
export function makeLog(limit) {
  const entries = [];
  return {
    entries,
    add(text) {
      entries.push(text);
      while (entries.length > limit) entries.shift();
    },
    count() {
      return entries.length;
    },
  };
}
