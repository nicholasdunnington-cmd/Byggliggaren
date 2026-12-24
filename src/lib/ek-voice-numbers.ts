/** Reject changed quantities in the cosmetic rewrite; never guess what the speaker meant. */
function numbers(text: string): string[] {
  const digits = (text.match(/\d+(?:[ \u00a0\u202f]\d{3})*(?:[,.]\d+)?/g) ?? [])
    .map(value => value.replace(/[ \u00a0\u202f]/g, "").replace(",", "."));
  const words = (text.toLowerCase().match(/\p{L}+/gu) ?? []).filter(word =>
    /^(?:noll|två|tre|fyra|fem|sex|sju|åtta|nio|tio|elva|tolv|tretton|fjorton|femton|sexton|sjutton|arton|nitton|tjugo|trettio|fyrtio|femtio|sextio|sjuttio|åttio|nittio|hundra|tusen|miljon|miljoner)+$/.test(word));
  return [...digits, ...words].sort();
}

export function safeVoiceRewrite(spoken: string, tidy: string): string {
  const before = numbers(spoken), after = numbers(tidy);
  return tidy.trim() && before.length === after.length && before.every((value, i) => value === after[i])
    ? tidy.trim() : spoken;
}