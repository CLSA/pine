const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
import { CN_base_question } from "./base_question.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_question_boolean extends CN_base_question {
  #true_option = { name: "true", exclusive: true, popups: { en: "", fr: "" }, selected: false };
  #true_btn_el;
  #false_option = { name: "false", exclusive: true, popups: { en: "", fr: "" }, selected: false };
  #false_btn_el;

  constructor(parent_el, config = {}) {
    super(parent_el, config);

    const i18n_data = this.get_config("i18n_data");
    this.#true_option.prompts = { en: i18n_data.en.yes, fr: i18n_data.fr.yes };
    this.#false_option.prompts = { en: i18n_data.en.no, fr: i18n_data.fr.no };
  }

  /**
   * Extends parent method
   */
  set_disabled(disabled) {
    super.set_disabled(disabled);

    // set stage of all options
    this.constructor.set_disabled(this.#true_btn_el, disabled);
    this.constructor.set_disabled(this.#false_btn_el, disabled);
  }

  /**
   * Extends parent method
   */
  update_element() {
    super.update_element();
    const q = this.get_question();
    const a = this.get_answer();

    this._update_description(this.#true_option, this.#true_btn_el);
    this._update_description(this.#false_option, this.#false_btn_el);

    // define which boolean option is selected based on the question's answer
    this.#true_option.selected = true === a;
    this.#false_option.selected = false === a;

    // add the checkbox
    this.#true_btn_el.querySelector("div[name=description]").prepend(
      this.constructor.html(`<i name="box" class="bi bi-${true === a ? "x-square" : "square"} me-1"></i>`)
    );
    this.#false_btn_el.querySelector("div[name=description]").prepend(
      this.constructor.html(`<i name="box" class="bi bi-${false === a ? "x-square" : "square"} me-1"></i>`)
    );
  }

  /**
   * Extends parent method
   */
  _create_element() {
    const el = super._create_element();
    const q = this.get_question();

    const options_div_el = this.constructor.html(`
      <div class="btn-group-vertical w-100" role="group" aria-label="question options">
        <button type="button" name="true" class="btn btn-light btn-outline-primary py-2">
          <div class="d-flex"><div name="description"></div></div>
        </button>
        <button type="button" name="false" class="btn btn-light btn-outline-primary py-2">
          <div class="d-flex"><div name="description"></div></div>
        </button>
      </div>
    `);
    el.append(options_div_el);

    this.#true_btn_el = options_div_el.querySelector("button[name=true]");
    this.#true_btn_el.addEventListener("click", async () => {
      const a = true === this.get_answer() ? null : true;

      // update the UI now to speed up the change in checkboxes
      const i_el = this.#true_btn_el.querySelector("i[name=box]");
      if (true === a) {
        i_el.classList.replace("bi-square", "bi-x-square");
      } else {
        i_el.classList.replace("bi-x-square", "bi-square");
      }
      this.set_answer(a);
      this.run_event_listeners("answerchanged");
    });

    this.#false_btn_el = options_div_el.querySelector("button[name=false]");
    this.#false_btn_el.addEventListener("click", async () => {
      const a = false === this.get_answer() ? null : false;

      // update the UI now to speed up the change in checkboxes
      const i_el = this.#false_btn_el.querySelector("i[name=box]");
      if (false === a) {
        i_el.classList.replace("bi-square", "bi-x-square");
      } else {
        i_el.classList.replace("bi-x-square", "bi-square");
      }
      this.set_answer(a);
      this.run_event_listeners("answerchanged");
    });

    return el;
  }
}
