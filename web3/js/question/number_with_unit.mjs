import { CN_question_base_input } from "./base_input.mjs";

export class CN_question_number_with_unit extends CN_question_base_input {
  /**
   * Extends parent method
   */
  _create_element() {
    const el = super._create_element();

    // add a warning if the question's unit_list properties are empty arrays (only need to check the first one)
    const unit_list = this.get_question().unit_list;
    if (0 == unit_list[Object.keys(unit_list)[0]].length) {
      const badge_el = el.querySelector("div.badge");
      if (badge_el) {
        badge_el.after(this.constructor.html(
          '<div class="badge text-bg-danger ms-1">CONFIGURATION ERROR: unit list not defined</div>'
        ));
      }
    }

    return el;
  }
}
