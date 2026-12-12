// queueService: the supervisor approval queue (in memory for the lab; a table in production). See queueService.md.
// Fail closed: anything the machine can't answer safely waits here; the customer sees "Checking with a supervisor".
// A supervisor approves only by name and only against a real record, and the approved answer is rendered from that
// record, never typed free-hand.

export class QueueError extends Error {
  constructor(statusCode, message) { super(message); this.statusCode = statusCode; }
}

export class ApprovalQueue {
  #items = new Map();
  #next = 1;

  /**
   * @param {(id: string) => boolean} isRecord        true if the id is a real record
   * @param {(id: string) => object} answerFor        grounded { answer, category, citations } for a record id
   * @param {() => string} now
   */
  constructor(isRecord, answerFor, now = () => new Date().toISOString()) {
    this.isRecord = isRecord;
    this.answerFor = answerFor;
    this.now = now;
  }

  /** Adds a waiting item. The draft (if any) is kept for the supervisor only. */
  add({ question, draft = null, confidence = 0, reasons = [] }) {
    const id = `Q-${String(this.#next++).padStart(4, '0')}`;
    const item = { id, question, draft, confidence, reasons, status: 'waiting', queuedAt: this.now() };
    this.#items.set(id, item);
    return item;
  }

  list(status) {
    return [...this.#items.values()].filter((i) => !status || i.status === status);
  }

  get(id) { return this.#items.get(id) ?? null; }

  approve(id, body) {
    const reviewer = typeof body?.reviewer === 'string' ? body.reviewer.trim() : '';
    const checkedRecordId = typeof body?.checkedRecordId === 'string' ? body.checkedRecordId.trim().toUpperCase() : '';
    if (!reviewer || !checkedRecordId) throw new QueueError(400, 'Give your name (reviewer) and the record you checked (checkedRecordId).');
    const item = this.#items.get(id);
    if (!item) throw new QueueError(404, `No queued answer ${id}.`);
    if (item.status !== 'waiting') throw new QueueError(409, `${id} is already ${item.status}.`);
    if (!this.isRecord(checkedRecordId)) throw new QueueError(400, `${checkedRecordId} is not a Vyom record: approve only against a real record.`);
    Object.assign(item, { status: 'approved', reviewer, checkedRecordId, approvedAt: this.now(), approved: this.answerFor(checkedRecordId) });
    return item;
  }

  clear() { this.#items.clear(); this.#next = 1; }
}
