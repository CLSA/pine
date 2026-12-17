import { CN_question_base_input } from "./base_input.mjs";

export class CN_question_lookup extends CN_question_base_input {
  /**
   * Extends parent method
   */
  _create_element() {
    const el = super._create_element();

    // add a warning if the question's lookup_id property is empty
    if (!this.get_question().lookup_id) {
      const badge_el = el.querySelector("div.badge");
      if (badge_el) {
        badge_el.after(this.constructor.html(
          '<div class="badge text-bg-danger ms-1">CONFIGURATION ERROR: lookup not selected</div>'
        ));
      }
    }

    return el;
  }
}
