const { CN_model_equipment } = await import(`${CENOZO_URL}/js/model/equipment.mjs`);
const { CN_session } = await import(`${CENOZO_URL}/js/session.mjs`);
import { CN_question_base_input } from "./base_input.mjs";

export class CN_question_equipment extends CN_question_base_input {
  /**
   * Extends parent method
   */
  _create_element() {
    const el = super._create_element();

    // add a warning if the question's equipment_type_id property is empty
    if (!this.get_question().equipment_type_id) {
      const badge_el = el.querySelector("div.badge");
      if (badge_el) {
        badge_el.after(this.constructor.html(
          '<div class="badge text-bg-danger ms-1">CONFIGURATION ERROR: equipment type not selected</div>'
        ));
      }
    }

    return el;
  }
}
