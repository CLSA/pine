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
   * ADD DOCS
   */
  get_form_input() {
    return this.#form_input;
  }

  /**
   * Extend parent method
   */
  set_answer(answer) {
    super.set_answer(answer);
    if (this.is_dkna() || this.is_refuse()) this.#form_input.set_value(null);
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
  update_element() {
    super.update_element();

    // TODO: implement question.incomplete
  }

  /**
   * ADD DOCS
   */
  _get_input_type() {
    return this.get_question().type;
  }

  /**
   * ADD DOCS
   */
  _get_input_params() {
    return {
      id: `question-${this.get_question().id}`,
      required: true,
      on_change: async (form_input, valid) => {
        if (valid) {
          this.set_answer(form_input.get_value_for_record());
          this.run_event_listeners("answerchanged");
        }
      },
    };
  }

  /**
   * Extend parent method
   */
  _create_question_element() {
    const question_el = this.constructor.html("<div></div>");
    this.#form_input = CN_input.create_input(this._get_input_type(), question_el, this._get_input_params());
    question_el.append(this.#form_input.get_element());
    return question_el;
  }
}
