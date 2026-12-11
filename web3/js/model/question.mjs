const { CN_action_list } = await import(`${CENOZO_URL}/js/action/list.mjs`);
const { CN_api } = await import(`${CENOZO_URL}/js/api.mjs`);
const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
const { CN_modal_confirm } = await import(`${CENOZO_URL}/js/modal/confirm.mjs`);
const { CN_session } = await import(`${CENOZO_URL}/js/session.mjs`);
import {
  CN_model_base_qnaire_part,
  CN_clone_base_qnaire_part,
  CN_view_base_qnaire_part
} from "./base_qnaire_part.mjs";

export class CN_model_question extends CN_model_base_qnaire_part {
  constructor() {
    super("question");
  }

  /**
   * Extend parent method
   */
  allow_add() {
    // do not allow adding questions from the qnaire
    return "qnaire" == this.get_parent_model().get_name() ? false : super.allow_add();
  }

  /**
   * Extend parent method
   */
  async clone_columns() {
    const columns = await super.clone_columns();
    CN_common.insert_property(columns, "after", "name", "question_option_count", {
      title: "Question Options",
      table_prefix: false,
    });
    for (const name in columns) columns[name].is_hidden = () => "qnaire" == this.get_parent_model().get_name();

    return {
      ...columns,
      ...{
        module_name: {
          column: "module.name",
          title: "Module",
          is_hidden: () => "qnaire" != this.get_parent_model().get_name(),
        },
        page_name: {
          column: "page.name",
          title: "Page",
          is_hidden: () => "qnaire" != this.get_parent_model().get_name(),
        },
        question_name: {
          column: "question.name",
          title: "Question",
          is_hidden: () => "qnaire" != this.get_parent_model().get_name(),
        },
        type: { title: "Type" },
        export: { title: "Exported", type: "boolean" },
        change_allowed: { title: "Change Allowed", type: "boolean" },
        module_id: { column: "module.id", is_hidden: () => true },
        page_id: { column: "page.id", is_hidden: () => true },
      },
    };
  }

  /**
   * Extend parent method
   */
  async clone_properties() {
    const root_model = CN_session.get_root_model();
    if (null == root_model) return await super.clone_properties();

    return {
      ...await super.clone_properties(),
      ...{
        type: {
          title: "Type",
          type: "enum",
          on_change: async (form_input, valid) => {
            const action = this.get_action();
            await action.on_property_change("type", valid);
            if ("view" == this.get_action_name() && "list" == form_input.get_value()) {
              this.get_child_model_list().find(model => "question_option" == model.get_name()).run();
            }
          },
        },
        export: { title: "Export", type: "boolean", help: "Whether answers to this question are exported." },
        change_allowed: {
          title: "Allow Answer to be Changed",
          type: "boolean",
          help: "Whether the respondent is allowed to change their answer once it is set.",
          is_hidden: () =>
            "add" == this.get_action_name() ||
            "comment" == this.get_action().get_property_value("type"),
        },
        dkna_allowed: {
          title: "Allow DKNA",
          type: "boolean",
          is_hidden: () =>
            "add" == this.get_action_name() ||
            "comment" == this.get_action().get_property_value("type"),
        },
        refuse_allowed: {
          title: "Allow Refuse",
          type: "boolean",
          is_hidden: () =>
            "add" == this.get_action_name() ||
            "comment" == this.get_action().get_property_value("type"),
        },
        device_id: {
          title: "Device",
          type: "enum",
          enum: { path: `${root_model.get_view_url(null, "api")}/device` },
          is_hidden: () =>
            "add" == this.get_action_name() ||
            "device" != this.get_action().get_property_value("type"),
        },
        equipment_type_id: {
          title: "Equipment Type",
          type: "enum",
          enum: { path: "equipment_type" },
          is_hidden: () =>
            "add" == this.get_action_name() ||
            "equipment" != this.get_action().get_property_value("type"),
        },
        lookup_id: {
          title: "Lookup",
          type: "enum",
          enum: { path: "lookup" },
          is_hidden: () =>
            "add" == this.get_action_name() ||
            "lookup" != this.get_action().get_property_value("type"),
        },
        number_is_float: {
          title: "Allow Decimals",
          type: "boolean",
          required: true,
          get_default: () => false,
          is_hidden: () =>
            "add" == this.get_action_name() ||
            !this.get_action().get_property_value("type").match(/^number/),
        },
        unit_list: {
          title: "Unit List",
          type: "text",
          help: `
            Must be defined in JSON format.  For example:<br>
            [ "mg", "IU" ]<br> or<br>
            [ { "MG": "mg" }, { "IU": { "en": "IU", "fr": "U. I." } } ]<br> or<br>
            { "MG": "mg", "IU": { "en": "IU", "fr": "U. I." } }
          `,
          is_hidden: () =>
            "add" == this.get_action_name() ||
            "number with unit" != this.get_action().get_property_value("type"),
        },
        minimum: {
          title: "Minimum",
          is_hidden: () =>
            "add" == this.get_action_name() ||
            !["date", "number", "number with unit"].includes(this.get_action().get_property_value("type")),
          help: "The minimum possible value for this question.",
        },
        maximum: {
          title: "Maximum",
          is_hidden: () =>
            "add" == this.get_action_name() ||
            !["audio (ogg)", "audio (wav)", "date", "number", "number with unit", "string", "text"].includes(
              this.get_action().get_property_value("type")
            ),
          help: `
            The maximum possible value for this question, maximum number of seconds for audio recordings,
            or the maximum number of characters for string or text questions.
          `,
        },
        default_answer: {
          title: "Default Answer",
          is_hidden: () => !["boolean", "date", "number", "string", "text", "time"].includes(
            this.get_action().get_property_value("type")
          ),
          on_change: async (form_input, valid) => {
            // encode as JSON first, if possible
            let value = form_input.get_value();
            try { value = JSON.parse(value); } catch (error) {}
            value = JSON.stringify(value);
            await form_input.set_value(value);
            await this.get_action().on_property_change("default_answer", valid);
          },
        },
        note: { title: "Note", type: "text" },
      },
    };
  }

  /**
   * Extend parent method
   */
  get_child_model_list() {
    const action = this.get_action();
    return (
      "view" == action.get_type() && "list" != action.get_property_value("type") ?
      super.get_child_model_list().filter(model => "question_option" != model.get_name()) :
      super.get_child_model_list()
    );
  }

  /**
   * Returns a typeahead object for models that have a typeahead property referencing this model
   * @return object
   * @static
   */
  static get_typeahead(params = {}) {
    return {
      get_list: async (value) => {
        const api_params = CN_common.merge_objects({
          select: {
            column: [{
              table: "question",
              column: "id",
              alias: "key",
            }, {
              table: "question",
              column: 'CONCAT( question.name, " (", question.type, ")" )',
              alias: "value",
              table_prefix: false,
            }],
          },
          modifier: {
            where: [{
              column: "question.name",
              operator: "like",
              value: `%${value}%`,
            }],
            order: 'CONCAT( question.name, " (", question.type, ")" )',
            limit: 20,
          },
        }, params);
        return await CN_api.get("question", api_params);
      },
    };
  }
}

export class CN_list_question extends CN_action_list {
  /**
   * Extend parent method
   */
  async on_row_click(record) {
    const model = this.get_model();
    if (!this.is_choosing() && "qnaire" == model.get_parent_model().get_name()) {
      // add full qnaire/module/page path when selecting question from qnaire parent
      const url = model.get_view_url(record.id);
      await CN_session.navigate_to(
        url.replace(
          /question\/view/,
          `module/view/${record.module_id}/page/view/${record.page_id}/question/view`
        )
      );
    } else {
      await super.on_row_click(record);
    }
  }
}

export class CN_clone_question extends CN_clone_base_qnaire_part {}
export class CN_view_question extends CN_view_base_qnaire_part {
  /**
   * Extend parent method
   */
  async on_set_property(prop_name, run = true) {
    const url = this.get_model().get_view_url(null, "api");

    let options_removed = false;
    if ("name" == prop_name) {
      // see if the question has any dependencies
      const response = await CN_api.get(url, { select: { column: "qnaire_dependencies" } });
      const dependencies = JSON.parse(response.qnaire_dependencies);
      if (dependencies) {
        let message = `
          The following parts of the questionnaire refer to this question in their precondition
          and will automatically be updated to refer to the question's new name:
          <ul>
        `;
        for (const table in dependencies) {
          const table_name = CN_common.uc_words(table.replace("_", " "));
          for (const column in dependencies[table]) {
            message += `<li>${table_name} ${column}: ${dependencies[table][column].join(", ")}</li>\n`;
          }
        }
        message += `
          </ul>
          Are you sure you wish to proceed?
        `;
        if (!(await CN_modal_confirm.create_and_open({ message: message }))) return;
      }
    } else if ("type" == prop_name) {
      const new_type = this.get_property_value(prop_name);
      if ("list" != new_type) {
        // see if any options will be deleted due to this change
        const response = await CN_api.get(url, { select: { column: "type" } });
        if ("list" == response.type) {
          const options = await CN_api.count(`${url}/question_option`);
          if (0 < options) {
            let message = `
              By changing this question's type from "list" to "${new_type}" all question options will be deleted.
              <br/>
              <br/>
              Are you sure you wish to proceed?
            `;
            if (!(await CN_modal_confirm.create_and_open({ message: message }))) return;
            options_removed = true;
          }
        }
      }
    }

    await super.on_set_property(prop_name, false);
    if (run) await this.run(options_removed);
  }
}
