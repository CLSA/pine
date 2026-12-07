const { CN_common } = await import(`${CENOZO_URL}/js/common.mjs`);
import { CN_base_question } from "./base_question.mjs";

/**
 * @event answerchanged: ran when the question's answer is changed
 */
export class CN_question_list extends CN_base_question {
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
    this.get_question().option_list.forEach(o => {
      this.constructor.set_disabled(o.element, disabled);
    });
  }

  /**
   * Extends parent method
   */
  update_element() {
    super.update_element();
    const q = this.get_question();
    const a = this.get_answer();

    q.option_list.forEach(o => {
      this._update_description(o, o.element);

      // add the checkbox
      o.element.querySelector("div[name=description]").prepend(
        this.constructor.html(`<i name="box" class="bi bi-${o.selected ? "x-square" : "square"} me-1"></i>`)
      );
    });

    // update visibility
    q.option_list.forEach(o => this.constructor.set_hidden(o.element, !o.visible));
  }

  /**
   * Extends parent method
   */
  _create_element() {
    const el = super._create_element();
    const q = this.get_question();
    let a = this.get_answer();

    const options_div_el = this.constructor.html(
      '<div class="btn-group-vertical w-100" role="group" aria-label="question options">'
    );
    q.option_list.forEach(o => {
      o.element = this.constructor.html(
        '<button type="button" class="btn btn-light btn-outline-primary py-2"></button>'
      );
      o.element.addEventListener("click", async () => {
        if (!a) a = [];

        const answer_index = a.findIndex(x => o.id == (CN_common.is_object(x) ? x.id : x));
        if (-1 == answer_index) {
          // remove all options if the selected one is exclusive
          if (o.exclusive) {
            if (!a) a = [];
            q.option_list.filter(option => option.id != o.id).forEach(option => {
              option.element.querySelector("i[name=box]").classList.replace("bi-x-square", "bi-square");
            });
          }

          a.push(o.extra ?  { id: o.id, value: o.multiple_answers ? [] : null } : o.id);
          a.sort((x, y) => (CN_common.is_object(x) ? x.id : x) - (CN_common.is_object(y) ? y.id : y));
          o.element.querySelector("i[name=box]").classList.replace("bi-square", "bi-x-square");
        } else {
          a.splice(answer_index, 1);
          if (0 == a.length) a = null;
          o.element.querySelector("i[name=box]").classList.replace("bi-x-square", "bi-square");
        }

        this.set_answer(a);
        this.run_event_listeners("answerchanged");
      });
      o.element.append(this.constructor.html(
        '<div class="d-flex"><div name="description"></div></div>'
      ));
      options_div_el.append(o.element);
    });
    el.append(options_div_el);

    return el;
  }
}
