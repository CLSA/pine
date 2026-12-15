const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
const { CN_input } = await import(`${CENOZO_URL}/js/input/input.mjs`);
import { CN_base_question } from "./base_question.mjs";
import { CN_element_question } from "../element/question.mjs";

// convenience function
function id(value) { return CN_common.is_object(value) ? value.id : value; }

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_question_list extends CN_base_question {
  #element_list = [];
  #extra_element_list = [];

  /**
   * Extend parent method
   */
  set_question(question) {
    if (!question.hasOwnProperty("option_list")) {
      throw new Error(`CN_question_list's question is missing the "option_list" property`);
    }

    super.set_question(question);
  }

  /**
   * Extends parent method
   */
  set_disabled(disabled) {
    super.set_disabled(disabled);

    // set stage of all options
    this.get_question().option_list.forEach((o, o_index) => {
      this.constructor.set_disabled(this.#element_list[o_index], disabled);
    });
  }

  /**
   * Extends parent method
   */
  update_element() {
    super.update_element();
    const q = this.get_question();
    const a = this.get_answer();

    q.option_list.forEach((o, o_index) => {
      const element = this.#element_list[o_index];
      this._update_description(o, element);

      // add the plus icon for multiple answers or the checkbox for single answers
      const description_el = element.querySelector("div[name=description]");
      if (o.multiple_answers) {
        description_el.prepend(this.constructor.html('<i name="box" class="bi bi-plus-square me-1"></i>'));
      } else {
        o.selected = CN_common.is_array(a) && a.find(x => o.id == id(x));
        description_el.prepend(
          this.constructor.html(`<i name="box" class="bi bi-${o.selected ? "x-square" : "square"} me-1"></i>`)
        );
      }

      // update the option's extra details
      if (o.extra) {
        if (o.multiple_answers) {
          // TODO: multiple extra answers, so create each one
        } else {
          // only one extra answer, set the enable state based on whether the option is selected
          const extra_element = this.#extra_element_list[o_index];
          if (extra_element) {
            if (!o.selected) // extra_element.set_value(null); TODONEXT: re-implement
            extra_element.set_disabled(!o.selected);
          }
        }
      }

      // update visibility
      this.constructor.set_hidden(element, !o.visible);
    });
  }

  /**
   * Extends parent method
   */
  _create_question_element() {
    const q = this.get_question();

    const question_el = this.constructor.html(
      '<div class="w-100" role="group" aria-label="question options">'
    );
    q.option_list.forEach((o, o_index) => {
      const element = this.constructor.html('<div></div>');
      if (o.extra && !o.multiple_answers) element.classList.add("d-sm-flex");

      const btn_el = this.constructor.html(
        '<button type="button" class="btn btn-light btn-outline-primary py-2 w-100"></button>'
      );
      btn_el.addEventListener("click", () => {
        // make sure the answer is an array
        let a = this.get_answer();
        if (!CN_common.is_array(a)) a = [];

        const found_index = a.findIndex(x => o.id == id(x));
        if (-1 == found_index) {
          const value = (
            o.extra ?
            // when there is extra data create an object with id and value properties
            {
              id: o.id,
              value: (
                // options with multiple answers always start as an empty array
                o.multiple_answers ? [null] :
                // number with unit options create an object with value and unit properties
                "number with unit" == o.extra ? { value: null, unit: null } :
                // otherwise all that's needed is a null value
                null
              ),
            } :
            // when there is no extra data use the option's ID only
            o.id
          );

          if (o.exclusive) {
            // replace all answers with the selected option only
            a = [value];
          } else {
            // remove any exclusive options
            a = a.filter(v => !q.option_list.find(temp_o => id(v) == temp_o.id).exclusive);

            // add the selected option and sort
            a.push(value);
            a.sort((x, y) => id(x) - id(y));
          }

          // update the UI
          if (!o.multiple_answers) {
            this.#element_list.forEach((element, element_index) => {
              const o = q.option_list[element_index];
              const selected = a.find(v => id(v) == o.id);
              element.querySelector("i[name=box]").classList.replace(
                selected ? "bi-square" : "bi-x-square",
                selected ? "bi-x-square" : "bi-square"
              );
            });
          }
        } else {
          if (o.multiple_answers) {
            // add another if the last answer isn't null
            const list = a[found_index];
            if (null != list.value[list.value.length-1]) a[found_index].value.push(null);
          } else {
            // un-select the option by removing it from the answer
            a.splice(found_index, 1);
            if (0 == a.length) a = null;
          }
        }

        this.set_answer(a);
        this.run_event_listeners("answerchanged");
      });
      btn_el.append(this.constructor.html(
        '<div name="label" class="d-flex"><div name="description"></div></div>'
      ));

      if (o.extra && !o.multiple_answers) {
        const btn_div_el = this.constructor.html('<div class="col-sm-6"></div>');
        btn_div_el.append(btn_el);
        element.append(btn_div_el);
      } else {
        element.append(btn_el);
      }

      // add the extra input(s)
      if (o.extra && !o.multiple_answers) {
        const extra_element = new CN_element_question(
          o.extra.match(/^number/) ?  o.extra.replace(/number/, o.number_is_float ? "float" : "integer") : o.extra,
          element,
          {
            class: "flex-fill",
            on_change: async () => {
              if (valid) {
                // TODO: make work for multiple answers
                let a = this.get_answer();
                const temp_index = a.findIndex(x => o.id == id(x));
                if ("number with unit" == o.extra) {
                  a[temp_index].value.value = form_input.get_value_for_record();
                } else {
                  a[temp_index].value = form_input.get_value_for_record();
                }
                this.set_answer(a);
                this.run_event_listeners("answerchanged");
              }
            },
          },
        );
        extra_element.set_lang(this.get_lang());
        extra_element.set_identifier(`option-${o.id}`);
        extra_element.add_event_listener("answerchanged", this.run_event_listeners.bind(this, "answerchanged"));
        element.append(extra_element.get_element());
        this.#extra_element_list[o_index] = extra_element;
        /*
            on_change: async (form_input, valid) => {
              if (valid) {
                // TODO: make work for multiple answers
                let a = this.get_answer();
                const temp_index = a.findIndex(x => o.id == id(x));
                if ("number with unit" == o.extra) {
                  a[temp_index].value.value = form_input.get_value_for_record();
                } else {
                  a[temp_index].value = form_input.get_value_for_record();
                }
                this.set_answer(a);
                this.run_event_listeners("answerchanged");
              }
            },

              on_change: async (form_input, valid) => {
                if (valid) {
                  // TODO: make work for multiple answers
                  let a = this.get_answer();
                  const temp_index = a.findIndex(x => o.id == id(x));
                  a[temp_index].value.unit = form_input.get_value_for_record();
                  this.set_answer(a);
                  this.run_event_listeners("answerchanged");
                }
              }
        */
      }

      question_el.append(element);

      this.#element_list[o_index] = element;
    });

    return question_el;
  }
}
