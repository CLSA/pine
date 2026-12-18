const { CN_api } = await import(`${CENOZO_URL}/js/api.mjs`);
const { CN_base_action } = await import(`${CENOZO_URL}/js/action/base_action.mjs`);
const { CN_base_element } = await import(`${CENOZO_URL}/js/element/base_element.mjs`);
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
import { CN_question_audio } from "../question/audio.mjs"
import { CN_question_boolean } from "../question/boolean.mjs"
import { CN_question_comment } from "../question/comment.mjs"
import { CN_question_date } from "../question/date.mjs"
import { CN_question_device } from "../question/device.mjs"
import { CN_question_equipment } from "../question/equipment.mjs"
import { CN_question_list } from "../question/list.mjs"
import { CN_question_lookup } from "../question/lookup.mjs"
import { CN_question_number } from "../question/number.mjs"
import { CN_question_number_with_unit } from "../question/number_with_unit.mjs"
import { CN_question_signature } from "../question/signature.mjs"
import { CN_question_string } from "../question/string.mjs"
import { CN_question_text } from "../question/text.mjs"
import { CN_question_time } from "../question/time.mjs"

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
  #show_hidden = true;
  #record;
  #lang = null;
  #hotkey = false;
  #module_tooltip;
  #page_tooltip;
  #question_list = [];
  #element_list = [];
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
  t(path, params = {}, lang = null) {
    return super.t(path, params, lang ? lang : this.#lang);
  }

  /**
   * Extend parent method
   */
  set_disabled(disabled) {
    super.set_disabled(disabled);
    this.#element_list.forEach(element => element.set_disabled(disabled));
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
    this.#question_list.forEach(q => {
      if (q.tooltip) q.tooltip.dispose();
      if (q.option_list) {
        q.option_list.filter(o => o.tooltip).forEach(o => o.tooltip.dispose());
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
        "module_prompts",
        "module_popups",
        "prompts",
        "popups",
        { table: "qnaire", column: "variable_suffix" },
        { table: "page", column: "id", alias: "page_id" },
        { table: "module", column: "id", alias: "module_id" },
        { table: "module", column: "qnaire_id" },
        { table: "base_language", column: "code", alias: "base_language_code" },
      ] }
    });

    this.#record.module_prompts = this.constructor.parse_description(
      this.#record.module_prompts,
      this.#show_hidden,
    );
    this.#record.module_popups = this.constructor.parse_description(
      this.#record.module_popups,
      this.#show_hidden,
    );
    this.#record.page_prompts = this.constructor.parse_description(
      this.#record.prompts,
      this.#show_hidden,
    );
    this.#record.page_popups = this.constructor.parse_description(
      this.#record.popups,
      this.#show_hidden,
    );
    delete this.#record.prompts;
    delete this.#record.popups;

    if (!this.#lang) this.#lang = this.#record.base_language_code;

    const attributes = JSON.stringify(
      this.#attribute_list.reduce((obj, a) => {
        obj[a.name] = null == a.value ? "" : a.value;
        return obj
      }, {})
    );

    const answers = JSON.stringify(
      this.#question_list.reduce((obj, q, q_index) => {
        if (q.visible) obj[q.name] = this.#element_list[q_index].get_answer();
        return obj
      }, {})
    );

    const [language_response, question_response] = await Promise.all([
      CN_api.get(`qnaire/${this.#record.qnaire_id}/language`, { select: { column: "code" } }),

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
    ]);

    this.#language_list = language_response;
    question_response.forEach(q => {
      q.prompts = this.constructor.parse_description(q.prompts, this.#show_hidden);
      q.popups = this.constructor.parse_description(q.popups, this.#show_hidden);
      this.#collect_attributes(q);

      // create or update questions
      const found_index = this.#question_list.findIndex(temp_q => temp_q.name == q.name);
      if (-1 == found_index) {
        if (q.unit_list) q.unit_list = this.#parse_unit_list(q.unit_list);
        this.#question_list.push(q);
      } else {
        this.#question_list[found_index] = {
          ...this.#question_list[found_index],
          ...q,
        };
      }
    });

    // get all question options
    await Promise.all(
      this.#question_list.filter(q => "list" == q.type).map(q =>
        (async () => {
          (await CN_api.get(`question/${q.id}/question_option`, {
            attributes: attributes,
            answers: answers,
            select: { column: ["*", "prompts", "popups"] },
            modifier: { order: "question_option.rank" },
          })).map(o => {
            o.prompts = this.constructor.parse_description(o.prompts, this.#show_hidden);
            o.popups = this.constructor.parse_description(o.popups, this.#show_hidden);
            this.#collect_attributes(o);

            // create or update options
            if (!q.option_list) q.option_list = [];
            const found_index = q.option_list.findIndex(temp_o => temp_o.name == o.name);
            if (-1 == found_index) {
              if (o.unit_list) o.unit_list = this.#parse_unit_list(o.unit_list);
              q.option_list.push(o);
            } else {
              q.option_list[found_index] = {
                ...q.option_list[found_index],
                ...o,
              };
            }
          });
        })()
      )
    );

    this.#attribute_list.sort((x, y) => x.name.localeCompare(y.name));

    // TODO: check old module.js line 1700 for missing functionality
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

    // now display the module, page and question list
    const body_el = this.get_body_element();

    if (this.#record) {
      this.#module_tooltip = this.constructor.update_description(
        this.#record.module_prompts[this.#lang],
        this.#record.module_popups[this.#lang],
        body_el.querySelector("div[name=module]"),
        this.#module_tooltip
      );

      this.#page_tooltip = this.constructor.update_description(
        this.#record.page_prompts[this.#lang],
        this.#record.page_popups[this.#lang],
        body_el.querySelector("div[name=page]"),
        this.#page_tooltip
      );
    }

    // add questions one time only (setting visibility as we go)
    let last_visible_q = null;
    const questions_div_el = body_el.querySelector("div[name=questions]");
    this.#question_list.forEach((q, q_index) => {
      let element = this.#element_list[q_index];
      if (!element) {
        element = (
          q.type.match(/^audio/) ? new CN_question_audio(questions_div_el) :
          "boolean" == q.type ? new CN_question_boolean(questions_div_el) :
          "comment" == q.type ? new CN_question_comment(questions_div_el) :
          "date" == q.type ? new CN_question_date(questions_div_el) :
          "device" == q.type ? new CN_question_device(questions_div_el) :
          "equipment" == q.type ? new CN_question_equipment(questions_div_el) :
          "list" == q.type ? new CN_question_list(questions_div_el) :
          "lookup" == q.type ? new CN_question_lookup(questions_div_el) :
          "number" == q.type ? new CN_question_number(questions_div_el) :
          "number with unit" == q.type ? new CN_question_number_with_unit(questions_div_el) :
          "signature" == q.type ? new CN_question_signature(questions_div_el) :
          "string" == q.type ? new CN_question_string(questions_div_el) :
          "text" == q.type ? new CN_question_text(questions_div_el) :
          "time" == q.type ? new CN_question_time(questions_div_el) :
          null
        );
        if (null == element) throw new Error(`Tried to create invalid question type "${q.type}"`);
        element.set_question(q);
        element.set_lang(this.#lang);
        element.add_event_listener("answerchanged", this.run.bind(this));
        questions_div_el.append(element.get_element());

        q.hr_element = this.constructor.html('<hr class="my-4"></hr>');
        questions_div_el.append(q.hr_element);

        this.#element_list[q_index] = element;
      }

      element.set_lang(this.#lang);
      element.set_question(q);
      element.update_element();

      // update HR visibility
      this.constructor.set_hidden(q.hr_element, "comment" == q.type || !q.visible);
      if (q.visible) last_visible_q = q;
    });

    // hide the last <hr>
    if (last_visible_q) this.constructor.hide(last_visible_q.hr_element);

    // add active attributes
    const attributes_div_el = this.get_element().querySelector("div[name=attributes]");

    if (CN_common.is_array(this.#attribute_list)) {
      // remove the loading box
      const loading_el = attributes_div_el.querySelector("div.loading");
      if (loading_el) loading_el.remove();

      if (0 == this.#attribute_list.length) {
        attributes_div_el.innerHTML = "There are no active attributes on this page.";
      } else {
        this.#attribute_list.filter(a => !a.form_input).forEach((a, a_index) => {
          const attribute_div_el = this.constructor.html('<div name="attribute" class="row"></div>');
          if (0 < a_index) attribute_div_el.classList.add("mt-1");
          CN_element_label.append(attribute_div_el, {
            for: `attribute-${a.name}`,
            value: a.name,
            class: "col-sm-3",
          });
          a.form_input = new CN_input_string(attribute_div_el, {
            id: `attribute-${a.name}`,
            get_default: () => a.value,
            class: "col-sm-9",
            on_change: async (form_input) => {
              a.value = form_input.get_value();
              await this.run();
            },
          });
          attribute_div_el.append(a.form_input.get_element());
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
    return this.constructor.html(`
      <div>
        <div name="module">
          <div name="label" class="d-flex"><div name="description"></div></div>
        </div>
        <div name="page">
          <div name="label" class="d-flex"><div name="description"></div></div>
        </div>
        <div name="questions"></div>
      </div>
    `);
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
  #parse_unit_list(unit_list) {
    if (null == unit_list) return null;

    const get_name = (input, lang) => {
      let name_obj = input;

      // if a string is provided then convert it to an object
      if (CN_common.is_string(name_obj)) {
        name_obj = {};
        name_obj[this.#lang] = input;
      }

      // get the name for the appropriate language, or the base language as a fall-back
      return (
        name_obj.hasOwnProperty(lang) ? name_obj[lang] :
        name_obj.hasOwnProperty(this.#lang) ? name_obj[this.#lang] :
        null
      );
    }

    // convert the unit_list property to an array used by the select element
    const data = JSON.parse(unit_list);

    let enum_obj = {};
    this.#language_list.forEach(language => {
      enum_obj[language.code] = [];
      if (CN_common.is_array(data)) {
        data.forEach(item => {
          if (CN_common.is_string(item)) {
            // if only a string is provided then use it as the key and value for all languages
            enum_obj[language.code].push({ key: item, value: item });
          } else if (CN_common.is_object(item)) {
            for (const key in item) {
              const name = get_name(item[key], language.code);
              if (null != name) enum_obj[language.code].push({ key: key, value: name });
            }
          }
        });
      } else if (CN_common.is_object(data)) {
        for (const key in data) {
          const name = get_name(data[key], language.code);
          if (null != name) enum_obj[language.code].push({ key: key, value: name });
        }
      }
    });

    return enum_obj;
  }

  /**
   * ADD DOCS
   */
  #collect_attributes(question_or_option) {
    // search for new attributes and add them to the #attribute_list as an object
    if (CN_common.is_string(question_or_option.precondition)) {
      const matches = question_or_option.precondition.match(/@[A-Za-z0-9_]+@|\bshowhidden\b/g);
      if (null != matches && 0 < matches.length) {
        matches.map(name => name.replace(/@/g, "")).forEach(name => {
          if (!this.#attribute_list.find(a => a.name == name)) {
            this.#attribute_list.push({ name: name, value: null });
          }
        });
      }
    }
  }

  /**
   * ADD DOCS
   */
  static parse_description(text, show_hidden = false) {
    let lang = null;
    if (!CN_common.is_string(text)) text = "";
    return text.split("`").reduce((obj, part) => {
      // replace hidden and reverse-hidden codes
      part = (
        show_hidden ?
        part.replace(/{{!.*!}}/sg, "").replace(/{{/sg, "").replace(/}}/sg, "") :
        part.replace(/{{!/sg, "").replace(/!}}/sg, "").replace(/{{.*}}/sg, "")
      );

      if (null == lang) {
        lang = part;
      } else {
        obj[lang] = null == part.match(/<[a-zA-Z]+>/) ? CN_common.nl_to_br(part) : part;
        lang = null;
      }
      return obj;
    }, {});
  }

  static update_description(prompt, popup, el, tooltip) {
    const label_el = el.querySelector("div[name=label]");
    label_el.querySelector("div[name=description]").innerHTML = prompt;

    let new_tooltip = null;
    let i_el = label_el.querySelector("i[name=tooltip]");
    if (popup) {
      if (!i_el) {
        i_el = CN_base_element.html(`
          <i
            name="tooltip"
            class="bi bi-info-circle-fill me-1"
            data-bs-toggle="tooltip"
            data-bs-html="true"
            data-bs-title="${popup.replace(/"/g, "&quot;")}"
          ></i>
        `);
        label_el.prepend(i_el);
        new_tooltip = new bootstrap.Tooltip(i_el);
      } else {
        i_el.setAttribute('data-bs-title', popup.replace(/"/g, "&quot;"));
      }
    } else {
      if (tooltip) tooltip.dispose();
      if (i_el) i_el.remove();
    }

    return new_tooltip;
  }
}
