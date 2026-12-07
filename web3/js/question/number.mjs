const { CN_input_integer } = await import(`${CENOZO_URL}/js/input/integer.mjs`);
const { CN_input_float } = await import(`${CENOZO_URL}/js/input/float.mjs`);
import { CN_base_question } from "./base_question.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_question_number extends CN_base_question {
  #form_input;

  /**
   * Extend parent method
   */
  set_question(question) {
    if (!question.hasOwnProperty("number_is_float")) {
      throw new Error(`CN_question_number's question is missing the "number_is_float" property`);
    }

    super.set_question(question);
  }

  /**
   * Extend parent method
   */
  _create_element() {
    const el = super._create_element();
    const q = this.get_question();

    this.#form_input = (
      q.number_is_float ?
      new CN_input_float(el, { id: `question-${q.id}`, required: true }) :
      new CN_input_integer(el, { id: `question-${q.id}`, required: true })
    );
    el.append(this.#form_input.get_element());

    return el;
  }
}
