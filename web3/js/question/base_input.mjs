const { CN_input } = await import(`${CENOZO_URL}/js/input/input.mjs`);
import { CN_base_question } from "./base_question.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_question_base_input extends CN_base_question {
  #form_input;

  constructor(parent_el, config = {}) {
    super(parent_el, config);

    if ("CN_question_base_input" == this.constructor) {
      throw new Error("Abstract class CN_question_base_input can't be instantiated.");
    }
  }

  /**
   * Extend parent method
   */
  get_input_type() {
    return this.get_question().type;
  }

  /**
   * Extend parent method
   */
  set_disabled(disabled) {
    if (this.#form_input) this.#form_input.set_disabled(disabled);
  }

  /**
   * Extend parent method
   */
  _create_question_element() {
    const question_el = this.constructor.html("<div></div>");
    this.#form_input = CN_input.create_input(this.get_input_type(), question_el, {
      id: `question-${this.get_question().id}`,
      required: true,
      on_change: this.run_event_listeners.bind(this, "answerchanged"),
    });
    question_el.append(this.#form_input.get_element());
    return question_el;
  }
}
