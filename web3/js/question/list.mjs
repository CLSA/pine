const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
const { CN_input } = await import(`${CENOZO_URL}/js/input/input.mjs`);
import { CN_base_question } from "./base_question.mjs";
import { CN_element_question } from "../element/question.mjs";

// convenience function
function id(value) { return CN_common.is_object(value) ? value.id : value; }

/**
 * @event answerchanged(answer): ran when the question's answer is changed
 */
export class CN_question_list extends CN_base_question {
  #element_list = [];
  #extra_elements_list = [];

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
   * Extend parent method
   */
  set_lang(lang) {
    super.set_lang(lang);
    this.#extra_elements_list.forEach(element_list => element_list.forEach(element => element.set_lang(lang)));
  }

  /**
   * Extends parent method
   */
  update_element() {
    super.update_element();

    this.get_question().option_list.forEach((o, o_index) => {
      const option_a = this.get_answer();
      const element = this.#element_list[o_index];
      this._update_description(o, element);

      // add the plus icon for multiple answers or the checkbox for single answers
      const description_el = element.querySelector("div[name=description]");
      if (o.multiple_answers) {
        description_el.prepend(this.constructor.html('<i name="box" class="bi bi-plus-square me-1"></i>'));
      } else {
        o.selected = this.#is_option_selected(o.id);
        description_el.prepend(
          this.constructor.html(`<i name="box" class="bi bi-${o.selected ? "x-square" : "square"} me-1"></i>`)
        );
      }

      // update the option's extra details
      if (o.extra) {
        // add error bages if the type has units but the unit list isn't defined
        if ("number with unit" == o.extra && 0 == o.unit_list[Object.keys(o.unit_list)[0]].length) {
          description_el.append(this.constructor.html(
            '<div class="badge text-bg-danger ms-1">CONFIGURATION ERROR: unit list not defined</div>'
          ));
        }

        if (o.multiple_answers) {
          element.querySelectorAll("div[name=extra]").forEach(extra_div_el => extra_div_el.remove());
          this.#extra_elements_list[o_index].forEach(extra_element => extra_element.get_element().remove());
          this.#extra_elements_list[o_index] = [];

          const extra_list = this.#get_option_value(o.id);
          if (extra_list) {
            // create any missing extra elements
            for (let i = 0; i < extra_list.length; i++) {
              const extra_div_el = this.constructor.html('<div name="extra" class="d-flex"></div>');
              const extra_element = this.#create_extra_element(extra_div_el, o, i);
              extra_element.set_value(extra_list[i]);
              this.#extra_elements_list[o_index].push(extra_element);
              const extra_btn_el = this.constructor.html(
                '<button type="button" class="btn btn-danger"><i class="bi bi-x-circle-fill"></i></button>'
              );
              extra_btn_el.addEventListener("click", () => {
                // remove this value from the option's value array
                const a = this.get_answer();
                const found_index = a.findIndex(x => o.id == id(x));
                a[found_index].value.splice(i, 1);
                if (0 == a[found_index].value.length) a.splice(found_index, 1);

                this.set_answer(0 < a.length ? a : null);
                this.update_element();
                this.run_event_listeners("answerchanged", this.get_answer());
              });
              extra_div_el.append(extra_btn_el);
              element.append(extra_div_el);
            }
          }
        } else {
          // create the extra element
          if (0 == this.#extra_elements_list[o_index].length) {
            this.#extra_elements_list[o_index].push(this.#create_extra_element(element, o));
          }

          // set the enable state based on whether the option is selected
          const extra_element = this.#extra_elements_list[o_index][0];
          if (!o.selected) extra_element.set_value(null);
          extra_element.set_disabled(!o.selected);
          extra_element.update_element();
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
      // create an empty array to hold all extra elements
      this.#extra_elements_list[o_index] = [];

      const element = this.constructor.html('<div></div>');
      this.#element_list[o_index] = element;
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
              const selected = this.#is_option_selected();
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
        this.update_element();
        this.run_event_listeners("answerchanged", this.get_answer());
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

      question_el.append(element);
    });

    return question_el;
  }

  /**
   * ADD DOCS
   */
  #is_option_selected(option_id) {
    const a = this.get_answer();
    return CN_common.is_array(a) && undefined != a.find(v => id(v) == option_id);
  }

  /**
   * ADD DOCS
   */
  #get_option_value(option_id) {
    const a = this.get_answer();
    let value = undefined;
    if (CN_common.is_array(a)) {
      const option_a = a.find(x => option_id == id(x));
      if (option_a && CN_common.is_object(option_a)) value = option_a.value;
    }
    return value;
  }

  /**
   * ADD DOCS
   */
  #create_extra_element(parent_el, option, v_index = null) {
    // convert "number" and "number with unit" types to integer or float
    const type = (
      option.extra.match(/^number/) ?
      option.extra.replace(/number/, option.number_is_float ? "float" : "integer") :
      option.extra
    );
    const extra_element = new CN_element_question(type, parent_el, { class: "flex-fill" });

    extra_element.add_event_listener("answerchanged", async (answer) => {
      const a = this.get_answer();
      const o_index = a.findIndex(x => option.id == id(x));
      if (null == v_index) {
        a[o_index].value = answer;
      } else {
        a[o_index].value[v_index] = answer;
      }

      this.set_answer(a);
      this.run_event_listeners("answerchanged", this.get_answer());
    });

    extra_element.set_identifier(`o${option.id}${null == v_index ? "" : `-${v_index}`}`);
    extra_element.set_lang(this.get_lang());
    if ("number with unit" == option.extra) extra_element.set_unit_list(option.unit_list);
    parent_el.append(extra_element.get_element());

    return extra_element;
  }
}
