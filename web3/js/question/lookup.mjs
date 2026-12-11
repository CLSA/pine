import { CN_question_base_input } from "./base_input.mjs";

export class CN_question_lookup extends CN_question_base_input {
  /**
   * Extend parent method
   */
  _get_input_type() {
    return "typeahead";
  }

  /**
   * Extend parent method
   */
  _get_input_params() {
    return {
      ...super._get_input_params(),
      ...{
        typeahead: {
          list: [] // TODO: implement
        },
      },
    };
  }
}
