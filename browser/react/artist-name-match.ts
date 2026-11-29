// Literal, case-insensitive substring. String#match would compile the query
// as a RegExp and throw on characters like "(" or "*".
export function artistNameMatches(name: string, query: string): boolean {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}
