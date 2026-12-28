// Short forms for a task in a day of the week. `giver` is a person who offers it; without one it
// arrives by `mail`, which is [sender, subject, body].

export const mail = (sender, subject, body) => [sender, subject, body];
const task = (id, title, kind, rest) => ({ id, title, kind, ...rest });

export const talk = (id, title, to, rest) => task(id, title, "talk", { to, ...rest });
export const fetch = (id, title, from, to, item, rest) =>
  task(id, title, "fetch", { from, to, item, ...rest });
export const quiz = (id, title, q, rest) => task(id, title, "quiz", { q, ...rest });
export const game = (id, title, gameType, rest) =>
  task(id, title, "game", { game: gameType, ...rest });
