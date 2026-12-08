const { CN_base_element } = await import(`${CENOZO_URL}/js/element/base_element.mjs`);
const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
import * as i18n_data from "../i18n/question.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_base_question extends CN_base_element {
  #lang = null;
  #question;
  #answer = null;
  #dkna_btn_el = null;
  #refuse_btn_el = null;

  constructor(parent_el, config = {}) {
    super(parent_el, {
      ...{
        variable_suffix: null,
        i18n_data: i18n_data,
      },
      ...config
    });

    if ("CN_base_question" == this.constructor) {
      throw new Error("Abstract class CN_base_question can't be instantiated.");
    }
  }

  /**
   * Extend parent method
   */
  t(path, params = {}) {
    return super.t(this.#lang, path, params);
  }

  // getters and setters
  get_lang(lang) { return this.#lang; }
  set_lang(lang) { this.#lang = lang; }
  get_answer(answer) { return this.#answer; }
  set_answer(answer) { this.#answer = answer; }
  get_question(question) { return this.#question; }

  /**
   * ADD DOCS
   */
  set_question(question) {
    if (!CN_common.is_object(question)) {
      throw new Error("CN_element_question requires the config to have an question property being an object");
    } else if (!question.hasOwnProperty("id")) {
      throw new Error("CN_element_question requires the question property to have an id property");
    } else if (!question.hasOwnProperty("name")) {
      throw new Error("CN_element_question requires the question property to have an name property");
    } else if (!question.hasOwnProperty("type")) {
      throw new Error("CN_element_question requires the question property to have an type property");
    }

    this.#question = question;
    if (question.answer) this.#answer = question.answer;
  }

  /**
   * Sets the disabled state for all of the question's UI elements
   */
  set_disabled(disabled) {
    if (this.#dkna_btn_el) this.constructor.set_disabled(this.#dkna_btn_el, disabled);
    if (this.#refuse_btn_el) this.constructor.set_disabled(this.#refuse_btn_el, disabled);
  }

  /**
   * Extends parent method
   */
  update_element() {
    super.update_element();

    // update description and visibility
    const el = this.get_element();
    const description_el = el.querySelector("div[name=description]");
    description_el.innerHTML = "";
    this._update_description(this.#question, el);
    this.constructor.set_hidden(el, !this.#question.visible);

    // add the dkna/refuse checkboxes
    const a = this.get_answer();
    if (this.#dkna_btn_el) {
      const selected = CN_common.is_object(a) && a.dkna;
      this.#dkna_btn_el.querySelector("i[name=box]").classList.replace(
        selected ? "bi-square" : "bi-x-square",
        selected ? "bi-x-square" : "bi-square"
      );
    }
    if (this.#refuse_btn_el) {
      const selected = CN_common.is_object(a) && a.refuse;
      this.#refuse_btn_el.querySelector("i[name=box]").classList.replace(
        selected ? "bi-square" : "bi-x-square",
        selected ? "bi-x-square" : "bi-square"
      );
    }
  }

  /**
   * Extends parent method
   */
  _create_element() {
    const el = super._create_element();

    const variable_suffix = this.get_config("variable_suffix");
    const suffix = variable_suffix ? `${variable_suffix}_` : "";
    const full_name = suffix + this.#question.name;
    el.setAttribute("name", full_name);

    // add the question's full variable name as a badge
    if ("comment" != this.#question.type) {
      el.append(this.constructor.html(`<div name="name" class="badge text-bg-primary mb-1">[${full_name}]</div>`));
    }

    // add an element for the question's description (set below)
    el.append(this.constructor.html('<div name="label" class="d-flex"><div name="description"></div></div>'));

    // add the question's UI
    const question_el = this.constructor.html('<div name="question"></div>');
    question_el.append(this._create_question_element());
    el.append(question_el);

    if ("comment" != this.#question.type) {
      const dkna_refuse_el = this.constructor.html('<div class="btn-group w-100"></div>');

      if (this.#question.dkna_allowed) {
        this.#dkna_btn_el = this.constructor.html(`
          <button type="button" class="btn btn-light btn-outline-primary w-50">
            <div name="label" class="d-flex">
              <i name="box" class="bi bi-square me-1"></i>
              <div name="description">${this.t("dkna")}</div>
            </div>
          </button>
        `);
        this.#dkna_btn_el.addEventListener("click", () => {
          let a = this.get_answer();
          a = CN_common.is_object(a) && a.dkna ? null : { dkna: true };

          this.#dkna_btn_el.querySelector("i[name=box]").classList.replace("bi-square", "bi-x-square");
          if (this.#refuse_btn_el) {
            this.#refuse_btn_el.querySelector("i[name=box]").classList.replace("bi-x-square", "bi-square");
          }

          this.set_answer(a);
          this.run_event_listeners("answerchanged");
        });
        dkna_refuse_el.append(this.#dkna_btn_el);
      }

      if (this.#question.refuse_allowed) {
        this.#refuse_btn_el = this.constructor.html(`
          <button type="button" class="btn btn-light btn-outline-primary w-50">
            <div name="label" class="d-flex">
              <i name="box" class="bi bi-square me-1"></i>
              <div name="description">${this.t("refuse")}</div>
            </div>
          </button>
        `);
        this.#refuse_btn_el.addEventListener("click", () => {
          let a = this.get_answer();
          a = CN_common.is_object(a) && a.refuse ? null : { refuse: true };

          this.#refuse_btn_el.querySelector("i[name=box]").classList.replace("bi-square", "bi-x-square");
          if (this.#dkna_btn_el) {
            this.#dkna_btn_el.querySelector("i[name=box]").classList.replace("bi-x-square", "bi-square");
          }

          this.set_answer(a);
          this.run_event_listeners("answerchanged");
        });
        dkna_refuse_el.append(this.#refuse_btn_el);
      }

      el.append(dkna_refuse_el);
    }

    return el;
  }

  /**
   * Extends parent method
   */
  _create_question_element() {
    return "";
  }

  /**
   * ADD DOCS
   */
  _update_description(question_or_option, el) {
    const label_el = el.querySelector("div[name=label]");
    label_el.querySelector("div[name=description]").innerHTML = question_or_option.prompts[this.#lang];

    let popup = null;
    if (question_or_option.popups[this.#lang] || question_or_option.miminum || question_or_option.maximum) {
      popup = question_or_option.popups[this.#lang];
      if (["string", "text"].includes(question_or_option.type || question_or_option.extra)) {
        if (null != question_or_option.maximum) {
          popup += ` [maximum ${question_or_option.maximum} ${this.t("characters")}]`;
        }
      } else {
        let minmax = [];
        if (null != question_or_option.minimum) minmax.push(`min: ${question_or_option.minimum}`);
        if (null != question_or_option.maximum) minmax.push(`max: ${question_or_option.maximum}`);
        if (0 < minmax.length) popup += ` [${minmax.join(", ")}]`;
      }
    }

    let i_el = label_el.querySelector("i[name=tooltip]");
    if (popup) {
      if (!i_el) {
        i_el = this.constructor.html(`
          <i
            name="tooltip"
            class="bi bi-info-circle-fill me-1"
            data-bs-toggle="tooltip"
            data-bs-html="true"
            data-bs-title="${popup.replace(/"/g, "&quot;")}"
          ></i>
        `);
        label_el.prepend(i_el);
        question_or_option.tooltip = new bootstrap.Tooltip(i_el);
      } else {
        i_el.setAttribute('data-bs-title', popup.replace(/"/g, "&quot;"));
      }
    } else {
      if (question_or_option.tooltip) {
        question_or_option.tooltip.dispose();
        question_or_option.tooltip = null;
      }
      if (i_el) {
        i_el.remove();
      }
    }
  }
}
