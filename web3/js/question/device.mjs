import { CN_base_question } from "./base_question.mjs";

export class CN_question_device extends CN_base_question {
  /**
   * Extends parent method
   */
  _create_element() {
    const el = super._create_element();

    // add a warning if the question's device_id property is empty
    if (!this.get_question().device_id) {
      const badge_el = el.querySelector("div.badge");
      if (badge_el) {
        badge_el.after(this.constructor.html(
          '<div class="badge text-bg-danger ms-1">CONFIGURATION ERROR: device not selected</div>'
        ));
      }
    }

    return el;
  }
}
