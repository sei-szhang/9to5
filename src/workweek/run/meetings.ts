import { meetingStatus, type Meeting, type MeetingStatus } from "../meetings";
import { WEEKDAYS, type DialoguePrompt, type NpcPlacement, type TaskDefinition } from "../types";
import { boostedProbability, reputationHelpBoost } from "../help";
import { RunTasks } from "./tasks";
import { talkLines, type Speaker, type TalkLine } from "../meeting-talk";
import {
  type CalendarEntry,
  type MeetingDone,
  type MeetingState,
  type MeetingStatusChange,
  type MeetingView,
  type Offer,
  type PromptResult,
  type PromptRoll,
} from "./types";

/** Meetings and the calendar. */
export abstract class RunMeetings extends RunTasks {
  /** Implemented in the people layer. */
  protected abstract gateOpen(g: { min?: number; max?: number } | undefined): boolean;
  /** Implemented in the perks layer. */
  abstract get help(): {
    readonly ready: boolean;
    readonly minutesLeft: number;
    readonly uses: number;
    readonly charges: number;
    /** Minutes until each used charge is back, the next one first. */
    readonly recharge: readonly number[];
  };
  /** Implemented in the help layer. */
  protected abstract spendHelp(): void;
  /** Implemented in the clock layer. */
  abstract get joinMinutes(): number;

  /** A resolved meeting by occurrence id. */
  meeting(id: string): Meeting | undefined {
    return this.meetings.find((m) => m.id === id);
  }

  /** The status of a meeting now. */
  statusOf(id: string): MeetingStatus | undefined {
    const m = this.meeting(id);
    return m ? meetingStatus(m, this.now, this.joinMinutes) : undefined;
  }

  /** The player's answer, teleport and attendance for a meeting. */
  meetingState(id: string): MeetingState {
    let st = this.meetingStates.get(id);
    if (!st) {
      st = { rsvp: "none", teleported: false, attendance: "none" };
      this.meetingStates.set(id, st);
    }
    return st;
  }

  /** True while the meeting is on the calendar: accepted and not deleted (SCR-290). */
  onCalendar(id: string): boolean {
    return this.meetingStates.get(id)?.rsvp === "accepted";
  }

  /** A meeting with its status, state and result, whether or not it is on the calendar. */
  meetingEntry(id: string): CalendarEntry | undefined {
    const m = this.meeting(id);
    if (!m) return undefined;
    const state: Readonly<MeetingState> = this.meetingStates.get(m.id) ?? {
      rsvp: "none",
      teleported: false,
      attendance: "none",
    };
    const paid = this.earnings.filter((x) => x.source.startsWith(`meeting:${m.id}/`));
    const over = state.attendance === "attended" || state.attendance === "abandoned";
    return {
      meeting: m,
      paysEp: this.earnsEp,
      status: meetingStatus(m, this.now, this.joinMinutes),
      state,
      room: this.roomLabels.get(`${m.floorId}/${m.spaceId}`),
      taskCount: m.taskIds.length + m.promptIds.length,
      result: over
        ? { ep: paid.reduce((s, x) => s + x.ep, 0), pp: paid.reduce((s, x) => s + x.pp, 0) }
        : undefined,
    };
  }

  private entries(list: readonly Meeting[]): CalendarEntry[] {
    return list.flatMap((m) => this.meetingEntry(m.id) ?? []);
  }

  /** The calendar: accepted meetings in time order; only day `day` (0-based) when given. */
  calendar(day?: number): CalendarEntry[] {
    return this.entries(
      this.meetings.filter((m) => this.onCalendar(m.id) && (day === undefined || m.day === day)),
    );
  }

  /** Meetings whose Inbox invitation has arrived and can still be accepted. */
  invitations(): CalendarEntry[] {
    return this.entries(
      this.meetings.filter((m) => this.invited(m) && this.canAcceptMeeting(m.id)),
    );
  }

  protected invited(m: Meeting): boolean {
    return m.invitationId !== undefined && this.delivered.has(m.invitationId);
  }

  /** Whether an offered meeting can still be answered: not answered yet, and not past starting. */
  canAcceptMeeting(id: string): boolean {
    const m = this.meeting(id);
    if (!m) return false;
    const st = this.meetingStates.get(id);
    if (st && (st.rsvp !== "none" || st.attendance !== "none")) return false;
    const status = meetingStatus(m, this.now, this.joinMinutes);
    return status === "not-started" || status === "starting";
  }

  /** The meeting's ordered tasks, from its template (the meeting flow runs them in order). */
  meetingTasks(id: string): TaskDefinition[] {
    const m = this.meeting(id);
    if (!m) return [];
    return m.taskIds.flatMap((t) => {
      const task = this.tasks.get(t);
      return task ? [task] : [];
    });
  }

  /**
   * Answers a meeting invitation from the Inbox; false when there is nothing to answer. Accepting
   * puts it on the calendar and takes the invitation out of the Inbox.
   */
  respondToInvitation(id: string, accept: boolean): boolean {
    const m = this.meeting(id);
    if (!m || !this.invited(m)) return false;
    const from = this.inbox.find((x) => x.meetingId === id)?.sender ?? this.words.apps.calendar;
    return this.respond(id, accept, from);
  }

  /** The same for the meeting an NPC offers today (SCR-290). */
  respondToMeetingOffer(npcId: string, accept: boolean): boolean {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const m = c ? this.npcMeeting(c) : undefined;
    if (!c || !m) return false;
    return this.respond(m.id, accept, this.personOf(c).person?.name ?? c.id);
  }

  private respond(id: string, accept: boolean, from: string): boolean {
    if (!this.canAcceptMeeting(id)) return false;
    const st = this.meetingState(id);
    st.rsvp = accept ? "accepted" : "declined";
    if (accept) {
      st.acceptedAt = this.now;
      st.acceptedFrom = from;
      this.clearInvitations(id);
    }
    this.changed();
    return true;
  }

  private clearInvitations(id: string): void {
    for (let i = this.inbox.length - 1; i >= 0; i -= 1) {
      const msg = this.inbox[i];
      if (msg?.meetingId !== id) continue;
      if (msg.offerIds.length === 0) this.inbox.splice(i, 1);
      else delete msg.meetingId;
    }
  }

  /** The meeting an NPC offers today, while it can still be accepted. */
  protected npcMeeting(c: NpcPlacement): Meeting | undefined {
    const { day } = this.today();
    const entry = c.days[day % WEEKDAYS.length]?.meetingOffer;
    if (!entry || !this.gateOpen(entry.reputation)) return undefined;
    const m = this.meeting(entry.meetingCandidateId);
    return m?.day === day && this.canAcceptMeeting(m.id) ? m : undefined;
  }

  // ---- Attending a meeting (round 3 items 28 and 29, #104, #105; SCR-210) -----------------

  /** Whether the meeting can be joined now: on the calendar, still starting and not attended before. */
  canJoin(id: string): boolean {
    const m = this.meeting(id);
    return (
      !!m &&
      this.onCalendar(id) &&
      meetingStatus(m, this.now, this.joinMinutes) === "starting" &&
      (this.meetingStates.get(id)?.attendance ?? "none") === "none"
    );
  }

  /** Joins a meeting that is starting; the caller checks that the player is in its room. */
  joinMeeting(id: string): boolean {
    const m = this.meeting(id);
    if (!m || !this.canJoin(id)) return false;
    const st = this.meetingState(id);
    st.attendance = "joined";
    st.flow = { step: 0, answers: {} };
    this.startStep(m, 0);
    this.changed();
    return true;
  }

  private stepAttemptId(meetingId: string, taskId: string): string {
    return `meeting:${meetingId}/${taskId}`;
  }

  /** Starts the attempt of task step `index` (a question step needs none). */
  private startStep(m: Meeting, index: number): void {
    const task = this.tasks.get(m.taskIds[index] ?? "");
    if (!task) return;
    const id = this.stepAttemptId(m.id, task.id);
    const offer: Offer = {
      id,
      task,
      deadline: { day: WEEKDAYS[m.day] ?? "mon", at: m.end },
      source: "meeting",
      origin: m.title,
      status: "accepted",
    };
    const rng = this.rng(`select:${id}`);
    const puzzle = task.activity.type === "minigame" ? this.pickPuzzle(task, id, rng) : {};
    this.attempts.set(id, {
      id,
      offer,
      status: "active",
      acceptedAt: this.now,
      ...(task.activity.type === "trivia" ? { trivia: this.pickTrivia(task, rng) } : {}),
      ...puzzle,
    });
  }

  /** The joined meeting's current step; undefined unless the player is in the meeting. */
  meetingView(id: string): MeetingView | undefined {
    const m = this.meeting(id);
    const st = this.meetingStates.get(id);
    const flow = st?.flow;
    if (!m || st?.attendance !== "joined" || !flow) return undefined;
    const total = m.taskIds.length + m.promptIds.length;
    const base = { meeting: m, total, index: flow.step };
    const taskId = m.taskIds[flow.step];
    if (taskId !== undefined) {
      const attempt = this.attempts.get(this.stepAttemptId(id, taskId));
      return attempt
        ? {
            ...base,
            talk: attempt.status === "active" ? this.talkOf(m, st) : undefined,
            step: { kind: "task", attempt },
            stepDone: attempt.status !== "active",
          }
        : undefined;
    }
    const prompt = this.meetingPrompt(m, flow.step);
    if (!prompt) return undefined;
    const result = flow.answers[prompt.id];
    const odds: Record<string, number> = {};
    for (const c of prompt.choices)
      odds[c.id] = Math.round(boostedProbability(c.reward.percent / 100, flow.boost ?? 0) * 100);
    const stepDone = result !== undefined || flow.skipped === prompt.id;
    return {
      ...base,
      talk: stepDone ? undefined : this.talkOf(m, st),
      step: { kind: "prompt", prompt, odds, helped: flow.boost !== undefined, result },
      stepDone,
    };
  }

  /** The next line of the current step's talk, while there is one. */
  private talkOf(m: Meeting, st: MeetingState): MeetingView["talk"] {
    const lines = this.talkLinesOf(m, st);
    const index = st.flow?.heard ?? 0;
    const line = lines[index];
    return line && { ...line, index, total: lines.length };
  }

  /** What is said before the current step, and by whom (SCR-1941, SCR-2460). */
  private talkLinesOf(m: Meeting, st: MeetingState): TalkLine[] {
    const step = st.flow?.step ?? 0;
    const id = m.taskIds[step] ?? m.promptIds[step - m.taskIds.length] ?? "";
    const text = m.briefing[id];
    const from = st.acceptedFrom ?? this.words.apps.calendar;
    const cast: Speaker[] = this.files.setup.npcPlacements.map((c) => ({
      npcId: c.id,
      name: this.personOf(c).person?.name ?? c.id,
    }));
    return talkLines(cast, m.lines, step, text === undefined ? undefined : { from, text });
  }

  /** The player has read the line being said; false when nothing is being said. */
  hearMeetingLine(id: string): boolean {
    const flow = this.meetingStates.get(id)?.flow;
    if (!flow || !this.meetingView(id)?.talk) return false;
    flow.heard = (flow.heard ?? 0) + 1;
    this.changed();
    return true;
  }

  private meetingPrompt(m: Meeting, step: number): DialoguePrompt | undefined {
    const id = m.promptIds[step - m.taskIds.length];
    const prompt = this.files.questionBank.reputation.find((p) => p.id === id);
    return prompt && this.withInsight(prompt);
  }

  /** A prompt with its insight among the answers once its picture has been looked at (SCR-1063). */
  protected withInsight(prompt: DialoguePrompt): DialoguePrompt {
    const { insight } = prompt;
    if (!insight || !this.seenPictures.has(insight.pictureId)) return prompt;
    return { ...prompt, choices: [...prompt.choices, insight] };
  }

  /** The roll {@link answerMeetingPrompt} would make, without applying it (SCR-2240). */
  rollMeetingPrompt(id: string, choiceId: string): PromptRoll | undefined {
    const v = this.meetingView(id);
    if (this.lost || v?.step.kind !== "prompt" || v.stepDone) return undefined;
    const choice = v.step.prompt.choices.find((c) => c.id === choiceId);
    return choice && this.meetingRoll(id, v.step, choice);
  }

  private meetingRoll(
    id: string,
    step: { readonly prompt: DialoguePrompt; readonly odds: Readonly<Record<string, number>> },
    choice: DialoguePrompt["choices"][number],
  ): PromptRoll {
    const percent = step.odds[choice.id] ?? choice.reward.percent;
    const roll = this.rng(`roll:meeting:${id}/${step.prompt.id}/${choice.id}`).next() * 100;
    return { roll, percent, won: roll < percent };
  }

  /** Answers the current reputation question, rolled on the run seed like a work talk. */
  answerMeetingPrompt(id: string, choiceId: string): PromptResult | undefined {
    const v = this.meetingView(id);
    const flow = this.meetingStates.get(id)?.flow;
    if (this.lost || v?.step.kind !== "prompt" || v.stepDone || !flow) return undefined;
    const choice = v.step.prompt.choices.find((c) => c.id === choiceId);
    if (!choice) return undefined;
    const { percent, won } = this.meetingRoll(id, v.step, choice);
    const raw = won ? choice.reward.reputation : choice.penalty.reputation;
    const delta = this.softened(raw);
    const before = this.reputation;
    this.changeReputation(raw);
    const result = { choiceId, delta, won, percent };
    flow.answers[v.step.prompt.id] = result;
    this.choices.set(v.step.prompt.id, choiceId);
    const unlocked = won ? this.access.unlock(choice.reward.unlock ?? [], "talk") : undefined;
    this.changed();
    this.announce(unlocked);
    for (const fn of this.meetingAnswerListeners) fn(this.reputation - before);
    return result;
  }

  /** Task Help on the current reputation question (as {@link helpPrompt}). */
  helpMeetingPrompt(id: string): boolean {
    const v = this.meetingView(id);
    const flow = this.meetingStates.get(id)?.flow;
    if (v?.step.kind !== "prompt" || v.stepDone || v.step.helped || !flow || !this.help.ready)
      return false;
    flow.boost = reputationHelpBoost(this.rng(`help:meeting:${id}:${String(this.helpUses)}`));
    this.spendHelp();
    this.changed();
    return true;
  }

  /** Moves to the next step once the current one is finished. */
  nextMeetingStep(id: string): boolean {
    const v = this.meetingView(id);
    const flow = this.meetingStates.get(id)?.flow;
    if (!v?.stepDone || !flow || v.index + 1 >= v.total) return false;
    flow.step += 1;
    delete flow.boost;
    delete flow.heard;
    this.startStep(v.meeting, flow.step);
    this.changed();
    return true;
  }

  /**
   * Ends the player's attendance: "attended" after the last step is finished, else "abandoned".
   * Rewards of finished tasks are kept either way; an unfinished one pays nothing. The caller
   * then moves the player out and the clock to the meeting's end. Returns the meeting.
   */
  leaveMeeting(id: string): Meeting | undefined {
    const v = this.meetingView(id);
    if (!v) return undefined;
    if (v.step.kind === "task") this.abandon(v.step.attempt.id);
    const attended = v.stepDone && v.index + 1 === v.total;
    this.setAttendance(id, attended ? "attended" : "abandoned");
    const done = this.meetingTotals(v.meeting, attended);
    for (const fn of this.meetingDoneListeners) fn(done);
    return v.meeting;
  }

  /** The sum of what the meeting's tasks paid and its questions moved. */
  private meetingTotals(meeting: Meeting, attended: boolean): MeetingDone {
    const paid = this.earnings.filter((e) => e.source.startsWith(`meeting:${meeting.id}/`));
    const answers = Object.values(this.meetingStates.get(meeting.id)?.flow?.answers ?? {});
    return {
      meeting,
      attended,
      ep: paid.reduce((s, e) => s + e.ep, 0),
      pp: paid.reduce((s, e) => s + e.pp, 0),
      reputation: answers.reduce((s, a) => s + a.delta, 0),
    };
  }

  /** Records attendance (the meeting flow: joined, abandoned, attended). */
  setAttendance(id: string, attendance: MeetingState["attendance"]): void {
    if (!this.meeting(id)) return;
    this.meetingState(id).attendance = attendance;
    this.changed();
  }

  /** Calls `fn` when a meeting's status changes (e.g. to "starting"); returns the unsubscribe. */
  onMeetingStatus(fn: (c: MeetingStatusChange) => void): () => void {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  /**
   * Reports meeting status changes. With `emit` false (run start, restore) it only records the
   * current state. Returns true when anything changed.
   */
  protected syncMeetings(emit: boolean): boolean {
    let changed = false;
    for (const m of this.meetings) {
      const status = meetingStatus(m, this.now, this.joinMinutes);
      const previous = this.lastStatus.get(m.id);
      if (status === previous) continue;
      this.lastStatus.set(m.id, status);
      if (previous === undefined && !emit) continue;
      changed = true;
      if (emit) for (const fn of this.statusListeners) fn({ meeting: m, status, previous });
    }
    return changed;
  }
}
