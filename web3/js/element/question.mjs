const { CN_base_element } = await import(`${CENOZO_URL}/js/element/base_element.mjs`);
const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
const { CN_input } = await import(`${CENOZO_URL}/js/input/input.mjs`);
const { CN_model_equipment } = await import(`${CENOZO_URL}/js/model/equipment.mjs`);
const { CN_session } = await import(`${CENOZO_URL}/js/session.mjs`);
import * as i18n_data from "../i18n/question.mjs";
import { CN_model_lookup } from "../model/lookup.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_element_question extends CN_base_element {
  #type;
  #identifier = null;
  #lang = null;
  #form_input;
  #unit_form_input;

  #equipment_type_id = null;
  #lookup_id = null;
  #unit_list = null;

  constructor(type, parent_el, config = {}) {
    const valid_types = [
      "audio (ogg)", "audio (wav)", "date", "equipment", "integer", "integer with unit",
      "float", "float with unit", "lookup", "string", "text", "time"
    ];
    if (!CN_common.is_object(config)) {
      throw new Error("Non-object config argument passed to CN_element_question constructor");
    } else if (!valid_types.includes(type)) {
      throw new Error(`
        Cannot create CN_element_question using invalid type "${type}", only one of the following is allowed:
        ${valid_types.join(", ")}
      `);
    }

    // don't replace classes, append them instead
    config.class = ["rounded border border-1", config.class].join(" ").trim();

    super(parent_el, {
      ...{
        i18n_data: i18n_data,
      },
      ...config
    });

    this.#type = type;
  }

  // getters and setters
  get_identifier() { return this.#identifier; }
  set_identifier(identifier) { this.#identifier = identifier; }
  get_equipment_type_id(equipment_type_id) { return this.#equipment_type_id; }
  set_equipment_type_id(equipment_type_id) { this.#equipment_type_id = equipment_type_id; }
  get_lookup_id(lookup_id) { return this.#lookup_id; }
  set_lookup_id(lookup_id) { this.#lookup_id = lookup_id; }
  get_unit_list(unit_list) { return this.#unit_list; }
  set_unit_list(unit_list) { this.#unit_list = unit_list; }
  get_lang(lang) { return this.#lang; }

  /**
   * ADD DOCS
   */
  set_lang(lang) {
    this.#lang = lang;

    if (this.#type.match(/^audio/)) {
      if (this.#form_input) {
        this.#form_input.set_config("record_text", this.t("record"));
        this.#form_input.set_config("re_record_text", this.t("re_record"));
        this.#form_input.set_config("stop_text", this.t("stop"));
      }
    }

    if (this.#unit_form_input) this.#unit_form_input.set_config("placeholder", this.t("choose"));
  }

  /**
   * ADD DOCS
   */
  get_value() {
    return (
      this.#type.match(/ with unit$/) ?
      { value: this.#form_input.get_value_for_record(), unit: this.#unit_form_input.get_value_for_record() } :
      this.#form_input.get_value_for_record()
    );
  }

  /**
   * ADD DOCS
   */
  set_value(value) {
    if (this.#type.match(/ with unit$/)) {
      this.#form_input.set_value(CN_common.is_object(value) ? value.value : null);
      this.#unit_form_input.set_value(CN_common.is_object(value) ? value.unit : "");
    } else {
      this.#form_input.set_value(value);
    }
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
    if (this.#form_input) this.#form_input.set_disabled(disabled);
    if (this.#unit_form_input) this.#unit_form_input.set_disabled(disabled);
  }

  /**
   * Extend parent method
   */
  update_element() {
    super.update_element();

    // TODO: implement question.incomplete

    if (this.#type.match(/^audio/)) {
      const control_div_el = this.#form_input.get_control_div_element();
      control_div_el.querySelector("div[name=record] span").innerHTML = this.t(
        this.#form_input.get_recording_in_progress() ? "stop" :
        this.#form_input.get_value() ? "re_record" :
        "record"
      );
    }

    if (this.#unit_form_input) this.#unit_form_input.update();
  }

  /**
   * Extends parent method
   */
  _create_element() {
    const el = super._create_element();

    const matches = this.#type.match(/^audio \((.*)\)/);
    const audio_type = matches ? matches[1] : null;
    const input_type = (
      ["equipment", "lookup"].includes(this.#type) ? "typeahead" :
      audio_type ? "audio" :
      this.#type
    );
    const input_params = {
      id: this.#identifier,
      error_timeout: 2000,
      placeholder: "",
      on_change: async (form_input, valid) => {
        if (valid) this.run_event_listeners("answerchanged", this.get_value());
      },
    };

    if ("equipment" == this.#type) {
      input_params.typeahead = CN_model_equipment.get_typeahead({
        modifier: {
          where: [
            { column: "equipment.equipment_type_id", operator: "=", value: this.#equipment_type_id },
            { column: "equipment.active", operator: "=", value: true },
            { column: "equipment.site_id", operator: "=", value: CN_session.get("site", "id") },
          ],
        },
      });
    } else if ("lookup" == this.#type) {
      input_params.typeahead = CN_model_lookup.get_typeahead({
        modifier: {
          where: [
            { column: "lookup_item.lookup_id", operator: "=", value: this.#lookup_id },
          ],
        },
      });
    }

    this.#form_input = CN_input.create_input(input_type.replace(/ with unit/, ""), el, input_params);
    if (audio_type) this.#form_input.set_audio_type(audio_type);
    el.append(this.#form_input.get_element());
    this.#form_input.get_control_element().style.height = "40px";

    if (this.#type.match(/ with unit$/)) {
      el.classList.add("d-flex");
      this.#form_input.get_element().classList.add("w-50");
      this.#unit_form_input = CN_input.create_input("enum", el, {
        id: `${this.#identifier}-unit`,
        class: "w-50",
        error_timeout: 2000,
        get_default: () => "",
        placeholder: this.t("choose"),
        on_change: async (form_input, valid) => {
          if (valid) this.run_event_listeners("answerchanged", this.get_value());
        },
        enum: {
          get_enums: () => CN_common.is_object(this.#unit_list) ? this.#unit_list[this.#lang] : [],
        },
      });
      el.append(this.#unit_form_input.get_element());
      this.#unit_form_input.get_control_element().style.height = "40px";
    }

    return el;
  }
}
