import { CN_question_base_input } from "./base_input.mjs";

export class CN_question_number extends CN_question_base_input {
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
  _get_input_type() {
    return this.get_question().number_is_float ? "float" : "integer";
  }
}
