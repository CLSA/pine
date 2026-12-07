const { CN_api } = await import(`${CENOZO_URL}/js/api.mjs`);
const { CN_base_action } = await import(`${CENOZO_URL}/js/action/base_action.mjs`);
const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
const { CN_element_card } = await import(`${CENOZO_URL}/js/element/card.mjs`);
const { CN_element_label } = await import(`${CENOZO_URL}/js/element/label.mjs`);
const { CN_element_loading_box } = await import(`${CENOZO_URL}/js/element/loading_box.mjs`);
const { CN_input } = await import(`${CENOZO_URL}/js/input/input.mjs`);
const { CN_input_string } = await import(`${CENOZO_URL}/js/input/string.mjs`);
const { CN_session } = await import(`${CENOZO_URL}/js/session.mjs`);
import * as i18n_data from "../i18n/page.mjs";
import { CN_element_qnaire_navigator } from "../element/qnaire_navigator.mjs"
import {
  CN_model_base_qnaire_part,
  CN_clone_base_qnaire_part,
  CN_view_base_qnaire_part
} from "./base_qnaire_part.mjs";
import { CN_question } from "../question/question.mjs"

export class CN_model_page extends CN_model_base_qnaire_part {
  constructor() {
    super("page");
  }

  /**
   * Extend parent method
   */
  async clone_columns() {
    const columns = await super.clone_columns();
    CN_common.insert_property(columns, "after", "name", "tabulate", {
      title: "Tabulate",
      type: "boolean",
      help: "Determines whether questions on this page should be organized into a table.",
    });
    CN_common.insert_property(columns, "after", "tabulate", "question_count", {
      title: "Questions",
      table_prefix: false,
    });
    CN_common.insert_property(columns, "after", "question_count", "average_time", {
      title: "Average Time",
      table_prefix: false,
    });
    return columns;
  }

  /**
   * Extend parent method
   */
  async clone_properties() {
    const properties = await super.clone_properties();

    return {
      ...properties,
      ...{
        tabulate: {
          title: "Tabulate",
          type: "boolean",
          help: "Determines whether questions on this page should be organized into a table."
        },
        average_time: {
          title: "Average Time",
          type: "timesecond",
          meta: {},
          is_constant: () => true,
          is_hidden: () => "add" == this.get_action_name(),
        },
        max_time: {
          title: "Max Time (seconds)",
          type: "integer",
          is_hidden: () => "add" == this.get_action_name(),
          is_constant: () => true,
          help: `
            Maximum page time is automatically calculated to exclude major outliers by setting its value to that
            of the outer fence (3 times the interquartile width above the upper quartile).
          `,
        },
        note: { title: "Note", type: "text" },
        qnaire_id: { meta: { table: "module", column: "qnaire_id" }, is_hidden: () => true },
        module_id: { is_hidden: () => true },
      },
    };
  }
}

export class CN_clone_page extends CN_clone_base_qnaire_part {}
export class CN_view_page extends CN_view_base_qnaire_part {
  /**
   * Extends the parent method
   */
  _create_footer_element() {
    const footer_el = super._create_footer_element();
    const left_btn_group_el = footer_el.querySelector("div[name=left-btn-group]");

    const preview_btn_el = this.constructor.html(
      '<button name="preview" type="button" class="btn btn-light btn-outline-primary">Preview</button>'
    );
    left_btn_group_el.append(preview_btn_el);
    preview_btn_el.addEventListener(
      "click",
      () => CN_session.navigate_to(
        `qnaire/view/${this.get_property_value("qnaire_id")}/` +
        `module/view/${this.get_property_value("module_id")}/` +
        `page/render/${this.get_model().get_identifier()}`
      ),
    );

    return footer_el;
  }
}

export class CN_render_page extends CN_base_action {
  #qnaire_navigator;
  #record;
  #lang = null;
  #hotkey = false;
  #question_record_list = [];
  #question_element_list = [];
  #language_list = [];
  #attribute_list = null;
  #hotkey_btn_el;
  #hotkey_div_el;
  #language_btn_el;

  constructor(parent_el, model) {
    super("render", parent_el, model, i18n_data);

    // give more time for the questions to load before showing the placeholder
    this.set_placeholder_show_delay(1000);
  }

  /**
   * Extend parent method
   */
  t(path, params = {}) {
    return super.t(this.#lang, path, params);
  }

  /**
   * Extend parent method
   */
  set_disabled(disabled) {
    super.set_disabled(disabled);
    this.#question_element_list.forEach(question_element => {
      question_element.set_disabled(disabled)
    });
  }

  /**
   * Extend parent method
   */
  async get_text(type) {
    if ("crumb" == type) {
      return `${this.#record.name}: Preview`;
    }

    if ("header" == type) {
      return "";
    }

    return await super.get_text(type);
  }

  /**
   * Extend parent method
   */
  async on_navigate_to_parent() {
    await CN_session.navigate_to(this.get_model().get_view_url());
  }

  /**
   * Extend parent method
   */
  async on_dom_remove() {
    this.#question_record_list.forEach(question => {
      if (question.tooltip) question.tooltip.dispose();
      if (question.option_list) {
        question.option_list.filter(o => o.tooltip).forEach(option => option.tooltip.dispose());
      }
    });
  }

  /**
   * Extend parent method
   */
  async on_load() {
    // now parse all descriptions and collect attributes
    if (null == this.#attribute_list) this.#attribute_list = [];

    const url = this.get_model().get_view_url(null, "api");
    this.#record = await CN_api.get(url, {
      select: { column: [
        "name",
        "previous_id",
        "next_id",
        { table: "qnaire", column: "variable_suffix" },
        { table: "page", column: "id", alias: "page_id" },
        { table: "module", column: "id", alias: "module_id" },
        { table: "module", column: "qnaire_id" },
        { table: "base_language", column: "code", alias: "base_language_code" },
      ] }
    });

    if (!this.#lang) this.#lang = this.#record.base_language_code;

    const attributes = JSON.stringify(
      this.#attribute_list.reduce((obj, attribute) => {
        obj[attribute.name] = null == attribute.value ? "" : attribute.value;
        return obj
      }, {})
    );

    const answers = JSON.stringify(
      this.#question_record_list.reduce((obj, question, index) => {
        if (question.visible) obj[question.name] = this.#question_element_list[index].get_answer();
        return obj
      }, {})
    );

    const [question_response, language_response] = await Promise.all([
      CN_api.get(`${url}/question`, {
        attributes: attributes,
        answers: answers,
        select: {
          column: [
            "*",
            "prompts",
            "popups",
            { table: "device", column: "name", alias: "device" },
            { table: "equipment_type", column: "name", alias: "equipment_type" },
            { table: "lookup", column: "name", alias: "lookup" },
          ],
        },
        modifier: { order: "question.rank" },
      }),

      CN_api.get(`qnaire/${this.#record.qnaire_id}/language`, { select: { column: "code" } }),
    ]);

    question_response.forEach(question => {
      question = {
        ...question,
        ...{
          prompts: this.#parse_description_text(question.prompts),
          popups: this.#parse_description_text(question.popups),
        },
      };
      this.#collect_attributes(question);

      // create or update questions
      const question_index = this.#question_record_list.findIndex(q => q.name == question.name);
      if (-1 == question_index) {
        this.#question_record_list.push(question);
      } else {
        this.#question_record_list[question_index] = {
          ...this.#question_record_list[question_index],
          ...question,
        };
      }
    });
    this.#language_list = language_response;

    // get all question options
    await Promise.all(
      this.#question_record_list.filter(q => "list" == q.type).map(question =>
        (async () => {
          (await CN_api.get(`${url}/question/${question.id}/question_option`, {
            attributes: attributes,
            answers: answers,
            select: { column: ["*", "prompts", "popups"] },
            modifier: { order: "question_option.rank" },
          })).map(option => {
            option = {
              ...option,
              ...{
                prompts: this.#parse_description_text(option.prompts),
                popups: this.#parse_description_text(option.popups),
              }
            };
            this.#collect_attributes(option);

            // create or update options
            if (!question.option_list) question.option_list = [];
            const option_index = question.option_list.findIndex(q => q.name == option.name);
            if (-1 == option_index) {
              question.option_list.push(option);
            } else {
              question.option_list[option_index] = {
                ...question.option_list[option_index],
                ...option,
              };
            }
          });
        })()
      )
    );

    // TODO: add extra operations for other question types (starting old module.js line 1700)
  }

  /**
   * Extend parent method
   */
  async run(children = false) {
    this.set_disabled(true);
    await super.run(children);
    this.set_disabled(false);
  }

  /**
   * Extend parent method
   */
  update_element() {
    super.update_element();

    this.constructor.set_disabled(
      this.get_footer_element().querySelector("button[name=previous]"),
      !this.#record || !this.#record.previous_id
    );

    this.constructor.set_disabled(
      this.get_footer_element().querySelector("button[name=next]"),
      !this.#record || !this.#record.next_id
    );

    if (!this.#qnaire_navigator) {
      this.#qnaire_navigator = CN_element_qnaire_navigator.prepend(this.get_element());
    }
    this.#qnaire_navigator.update_element();

    if (this.#language_btn_el) {
      const btn_el = this.#language_btn_el.querySelector("button");
      const ul_el = this.#language_btn_el.querySelector("ul");
      btn_el.innerHTML = "";
      ul_el.innerHTML = "";
      this.#language_list.forEach(language => {
        const language_name = this.t(`language.${language.code}`);
        const btn_el = this.constructor.html(
          `<button type="button" class="dropdown-item">${language_name}</button>`
        );
        btn_el.addEventListener("click", () => {
          this.#lang = language.code;
          this.update_element();
        });
        const li_el = this.constructor.html("<li></li>");
        li_el.append(btn_el);
        ul_el.append(li_el);

        if (language.code == this.#lang) {
          this.#language_btn_el.querySelector("button.dropdown-toggle").innerHTML = language_name;
        }
      });
    }

    this.#hotkey_btn_el.innerHTML = this.t(`hotkey.${this.#hotkey ? "hide" : "show"}`);
    this.#hotkey_div_el.querySelector("div[name=title]").innerHTML = this.t("hotkey.title");

    const ul_el = this.#hotkey_div_el.querySelector("ul");
    ul_el.innerHTML = "";
    this.t("hotkey.body").forEach(line => {
      if (CN_common.is_array(line)) {
        const sub_ul_el = this.constructor.html("<ul></ul>");
        line.forEach(subline => {
          sub_ul_el.append(this.constructor.html(`<li>${subline}</li>`));
        });
        ul_el.append(sub_ul_el);
      } else {
        ul_el.append(this.constructor.html(`<li>${line}</li>`));
      }
    });

    // add questions that haven't already been added yet (setting visibility as we go)
    let last_visible_question = null;
    const questions_div_el = this.get_body_element();
    this.#question_record_list.forEach((question, index) => {
      let question_element = this.#question_element_list[index];
      if (!question_element) {
        question_element = CN_question.create_question(question.type, questions_div_el);
        question_element.set_lang(this.#lang);
        question_element.set_question(question);
        question_element.add_event_listener("answerchanged", this.run.bind(this));
        questions_div_el.append(question_element.get_element());

        question.hr_element = this.constructor.html('<hr class="my-4"></hr>');
        questions_div_el.append(question.hr_element);

        this.#question_element_list[index] = question_element;
      }

      question_element.set_lang(this.#lang);
      question_element.set_question(question);
      question_element.update_element();

      // update HR visibility
      this.constructor.set_hidden(question.hr_element, "comment" == question.type || !question.visible);
      if (question.visible) last_visible_question = question;
    });

    // hide the last <hr>
    if (last_visible_question) this.constructor.hide(last_visible_question.hr_element);

    // add active attributes
    const attributes_div_el = this.get_element().querySelector("div[name=attributes]");

    if (CN_common.is_array(this.#attribute_list)) {
      // remove the loading box
      const loading_el = attributes_div_el.querySelector("div.loading");
      if (loading_el) loading_el.remove();

      if (0 == this.#attribute_list.length) {
        attributes_div_el.innerHTML = "There are no active attributes on this page.";
      } else {
        this.#attribute_list.filter(a => !a.form_input).forEach((attribute, attribute_index) => {
          const attribute_div_el = this.constructor.html('<div name="attribute" class="row"></div>');
          if (0 < attribute_index) attribute_div_el.classList.add("mt-1");
          CN_element_label.append(attribute_div_el, {
            for: `attribute-${attribute.name}`,
            value: attribute.name,
            class: "col-sm-3",
          });
          attribute.form_input = new CN_input_string(attribute_div_el, {
            id: `attribute-${attribute.name}`,
            get_default: () => attribute.value,
            class: "col-sm-9",
            on_change: async (form_input) => {
              attribute.value = form_input.get_value();
              await this.run();
            },
          });
          attribute_div_el.append(attribute.form_input.get_element());
          attributes_div_el.append(attribute_div_el);
        });
      }
    }
  }

  /**
   * Extend parent method
   */
  _create_element() {
    const el = super._create_element();

    // insert add the hotkey div between the card header and body
    this.#hotkey_div_el = this.constructor.html(`
      <div class="bg-info-subtle px-3 pt-2">
        <div name="title" class="fs-5 fw-bold"></div>
        <ul></ul>
      </div>
    `);
    this.constructor.hide(this.#hotkey_div_el);
    el.querySelector("div.card-header").after(this.#hotkey_div_el);

    // add the attributes card
    const body_el = this.constructor.html('<div name="attributes"></div>');
    CN_element_loading_box.append(body_el);
    CN_element_card.append(el, { header: 'Active Attribute List', body: body_el });

    return el;
  }

  /**
   * Extend parent method
   */
  _create_header_element() {
    const header_el = super._create_header_element();

    this.#language_btn_el = this.constructor.html(`
      <div name="language" class="dropdown me-2">
        <button
          type="button"
          class="btn btn-light btn-outline-primary dropdown-toggle"
          data-bs-toggle="dropdown"
          aria-expanded="false"
        ></button>
        <ul class="dropdown-menu">
          <li><button type="button" class="dropdown-item">English</button></li>
          <li><button type="button" class="dropdown-item">French</button></li>
        </ul>
      </div>
    `);
    header_el.querySelector("div").after(this.#language_btn_el);

    this.#hotkey_btn_el = this.constructor.html(
      '<button type="button" class="btn btn-light btn-outline-primary"></button>'
    );
    this.#hotkey_btn_el.addEventListener("click", () => {
      this.#hotkey = !this.#hotkey;
      this.constructor.set_hidden(this.#hotkey_div_el, !this.#hotkey);
      this.#hotkey_btn_el.innerHTML = this.t(`hotkey.${this.#hotkey ? "hide" : "show"}`);
    });
    header_el.querySelector("div").after(this.#hotkey_btn_el);

    return header_el;
  }

  /**
   * Extend parent method
   */
  _create_body_element() {
    return this.constructor.html('<div name="questions"></div>');
  }

  /**
   * Extends the parent method
   */
  _create_footer_element() {
    const footer_el = this.constructor.html(`
      <div class="d-flex w-100">
        <div class="me-auto btn-group" role="group" name="left-btn-group"></div>
        <div class="btn-group" role="group" name="right-btn-group"></div>
      </div>
    `);
    const left_btn_group_el = footer_el.querySelector("div[name=left-btn-group]");
    const right_btn_group_el = footer_el.querySelector("div[name=right-btn-group]");
    const model = this.get_model();

    const previous_btn_el = this.constructor.html(`
      <button name="previous" type="button" class="btn btn-light btn-outline-primary">
        <i class="bi bi-chevron-left"></i>
      </button>
    `);
    left_btn_group_el.append(previous_btn_el);
    previous_btn_el.addEventListener("click", async () => {
      const view_path = await model.get_neighbour_view_url(this.#record.previous_id);
      await CN_session.navigate_to(view_path.replace(/page\/view/, "page/render"));
    });

    const next_btn_el = this.constructor.html(`
      <button name="next" type="button" class="btn btn-light btn-outline-primary">
        <i class="bi bi-chevron-right"></i>
      </button>
    `);
    left_btn_group_el.append(next_btn_el);
    next_btn_el.addEventListener("click", async () => {
      const view_path = await model.get_neighbour_view_url(this.#record.next_id);
      await CN_session.navigate_to(view_path.replace(/page\/view/, "page/render"));
    });

    const view_btn_el = this.constructor.html(
      '<button name="view" type="button" class="btn btn-primary">View Page</button>'
    );
    right_btn_group_el.append(view_btn_el);
    view_btn_el.addEventListener("click", this.on_navigate_to_parent.bind(this));

    return footer_el;
  }

  /**
   * ADD DOCS
   */
  #parse_description_text(text, show_hidden = null) {
    var lang = null;
    if (!CN_common.is_string(text)) text = "";
    return text.split("`").reduce((obj, part) => {
      if (null !== show_hidden) {
        // replace hidden and reverse-hidden codes
        part = (
          show_hidden ?
          part.replace(/{{!.*!}}/sg, "").replace(/{{/sg, "").replace(/}}/sg, "") :
          part.replace(/{{!/sg, "").replace(/!}}/sg, "").replace(/{{.*}}/sg, "")
        );
      }

      if (null == lang) {
        lang = part;
      } else {
        obj[lang] = null == part.match(/<[a-zA-Z]+>/) ? CN_common.nl_to_br(part) : part;
        lang = null;
      }
      return obj;
    }, {});
  }

  /**
   * ADD DOCS
   */
  #collect_attributes(question_or_option) {
    // search for new attributes and add them to the #attribute_list as an object
    if (CN_common.is_string(question_or_option.precondition)) {
      const matches = question_or_option.precondition.match(/@[A-Za-z0-9_]+@|\bshowhidden\b/g);
      if (null != matches && 0 < matches.length) {
        matches.map(attribute => attribute.replace(/@/g, "")).forEach(attribute => {
          if (!this.#attribute_list.find(a => a.name == attribute)) {
            this.#attribute_list.push({ name: attribute, value: null });
          }
        });
      }
    }
  }
}
