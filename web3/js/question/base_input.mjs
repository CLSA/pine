import { CN_base_question } from "./base_question.mjs";
import { CN_element_question } from "../element/question.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_question_base_input extends CN_base_question {
  #question_element;

  constructor(parent_el, config = {}) {
    super(parent_el, config);

    if ("CN_question_base_input" == this.constructor) {
      throw new Error("Abstract class CN_question_base_input can't be instantiated.");
    }
  }

  /**
   * ADD DOCS
   */
  get_question_element() {
    return this.#question_element;
  }

  /**
   * Extend parent method
   */
  set_lang(lang) {
    super.set_lang(lang);
    if (this.#question_element) this.#question_element.set_lang(lang);
  }

  /**
   * Extend parent method
   */
  set_answer(answer) {
    super.set_answer(answer);
    if (this.is_dkna() || this.is_refuse()) this.#question_element.set_value(null);
  }

  /**
   * Extend parent method
   */
  set_disabled(disabled) {
    if (this.#question_element) this.#question_element.set_disabled(disabled);
  }

  /**
   * Extend parent method
   */
  update_element() {
    super.update_element();
    if (this.#question_element) this.#question_element.update_element();
  }

  /**
   * Extend parent method
   */
  _create_question_element() {
    const question = this.get_question();
    const question_type = (
      question.type.match(/^number/) ?
      question.type.replace(/number/, question.number_is_float ? "float" : "integer") :
      question.type
    );

    this.#question_element = new CN_element_question(question_type, null, {
      on_change: async (form_input, valid) => {
        if (valid) {
          this.set_answer(form_input.get_value_for_record());
          this.run_event_listeners("answerchanged");
        }
      },
    });
    this.#question_element.set_identifier(`question-${question.id}`);
    this.#question_element.set_lang(this.get_lang());
    if ("number with unit" == question.type) this.#question_element.set_unit_list(question.unit_list);
    return this.#question_element.get_element();
  }
}
