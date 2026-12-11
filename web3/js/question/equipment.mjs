const { CN_model_equipment } = await import(`${CENOZO_URL}/js/model/equipment.mjs`);
const { CN_session } = await import(`${CENOZO_URL}/js/session.mjs`);
import { CN_question_base_input } from "./base_input.mjs";

export class CN_question_equipment extends CN_question_base_input {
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
        typeahead: CN_model_equipment.get_typeahead({
          modifier: {
            where: [
              { column: "equipment.active", operator: "=", value: true },
              { column: "equipment.site_id", operator: "=", value: CN_session.get("site", "id") },
            ],
          },
        }),
      },
    };
  }
}
