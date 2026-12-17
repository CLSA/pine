import { CN_base_question } from "./base_question.mjs";
import { CN_element_question } from "../element/question.mjs";

/**
 * @event answerchanged(answer): ran when the question's answer is changed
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
    const q = this.get_question();
    const question_type = (
      q.type.match(/^number/) ?
      q.type.replace(/number/, q.number_is_float ? "float" : "integer") :
      q.type
    );

    this.#question_element = new CN_element_question(question_type, null);
    this.#question_element.add_event_listener("answerchanged", async (a) => {
      this.set_answer(a);
      this.run_event_listeners("answerchanged", this.get_answer());
    });
    this.#question_element.set_identifier(`q${q.id}`);
    this.#question_element.set_lang(this.get_lang());

    // add additional question details based on the question type
    if ("lookup" == q.type) {
      this.#question_element.set_lookup_id(q.lookup_id);
    } else if ("equipment" == q.type) {
      this.#question_element.set_equipment_type_id(q.equipment_type_id);
    } else if ("number with unit" == q.type) {
      this.#question_element.set_unit_list(q.unit_list);
    }

    return this.#question_element.get_element();
  }
}
