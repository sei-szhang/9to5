# Interaction panel

How talking to people and using objects looks. This is the design as built (SCR-1880 to 1882 and
1900 to 1902, 2026-12-26). The behavior is specified in [05 §4](../spec/05-gameplay.md).

**Contents:** [Why](#why) · [Layout](#layout) · [Decisions](#decisions) ·
[Not covered](#not-covered)

## Why

The first version opened large windows with all their text at once, which covered the office and
read as forms. The panel keeps the world in view and shows one thing at a time.

## Layout

A panel at the bottom center, right above the time bar:

| Part   | Holds                                                                          |
| ------ | ------------------------------------------------------------------------------ |
| Left   | Portrait or object picture, name, social dots                                  |
| Middle | Role, the line being said, then a task on offer with its rewards, or a meeting |
| Right  | Choices, all in one look, the way out last                                     |

On an upright phone the choices stand under the other two, two by two. On a sideways phone they stay
at the right, two by two. The on-screen task list stays up, to be read only.

A quiz, question or game opens in a window above, and the panel shrinks to a strip with the picture and the line.

## Decisions

| Question            | Decision (human, 2026-12-26)                                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Choices on a phone  | Under the speech                                                                                                             |
| Panel under a game  | A slim strip                                                                                                                 |
| Long text           | A box about three lines high that scrolls; words appear one at a time                                                        |
| Text pace           | A setting, **Interaction text speed**                                                                                        |
| Task on offer       | Name and rewards only; the rest is in the Inbox and the task list                                                            |
| Social answer strip | Colors and widths under the answer, its gain or loss beside it and a color legend below; a bounce shows where the roll lands |
| Chat window         | Fades when quiet unless pinned                                                                                               |

## Not covered

Meetings and the starting point keep their own windows. The camera does not move and people do not turn
for a talk.
