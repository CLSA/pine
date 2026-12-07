const { CN_input_date } = await import(`${CENOZO_URL}/js/input/date.mjs`);
import { CN_base_question } from "./base_question.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_question_date extends CN_base_question {
  #form_input;

  /**
   * Extend parent method
   */
  _create_element() {
    const el = super._create_element();
    this.#form_input = new CN_input_date(el, { id: `question-${this.get_question().id}`, required: true });
    el.append(this.#form_input.get_element());
    return el;
  }
}
