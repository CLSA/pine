const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
import { CN_base_question } from "./base_question.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_question_list extends CN_base_question {
  #element_list = [];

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

      // add the checkbox
      element.querySelector("div[name=description]").prepend(
        this.constructor.html(`<i name="box" class="bi bi-${o.selected ? "x-square" : "square"} me-1"></i>`)
      );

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
      '<div class="btn-group-vertical w-100" role="group" aria-label="question options">'
    );
    q.option_list.forEach((o, o_index) => {
      const element = this.constructor.html(
        '<button type="button" class="btn btn-light btn-outline-primary py-2"></button>'
      );
      element.addEventListener("click", () => {
        // convenience function
        function id(value) { return CN_common.is_object(value) ? value.id : value; }

        // make sure the answer is an array
        let a = this.get_answer();
        if (!CN_common.is_array(a)) a = [];

        const found_index = a.findIndex(x => o.id == id(x));
        if (-1 == found_index) {
          if (o.exclusive) {
            // replace all answers with the selected option only
            a = [o.extra ? { id: o.id, value: o.multiple_answers ? [] : null } : o.id];
          } else {
            // remove any exclusive options
            a = a.filter(v => !q.option_list.find(temp_o => id(v) == temp_o.id).exclusive);

            // add the selected option and sort
            a.push(o.extra ? { id: o.id, value: o.multiple_answers ? [] : null } : o.id);
            a.sort((x, y) => id(x) - id(y));
          }

          // update the UI
          this.#element_list.forEach((element, element_index) => {
            const o = q.option_list[element_index];
            const selected = a.find(v => id(v) == o.id);
            element.querySelector("i[name=box]").classList.replace(
              selected ? "bi-square" : "bi-x-square",
              selected ? "bi-x-square" : "bi-square"
            );
          });
        } else {
          a.splice(found_index, 1);
          if (0 == a.length) a = null;
        }

        this.set_answer(a);
        this.run_event_listeners("answerchanged");
      });
      element.append(this.constructor.html(
        '<div name="label" class="d-flex"><div name="description"></div></div>'
      ));
      question_el.append(element);

      this.#element_list[o_index] = element;
    });

    return question_el;
  }
}
