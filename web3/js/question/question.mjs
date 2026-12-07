const { CN_base_object } = await import(`${CENOZO_URL}/js/base_object.mjs`);

import { CN_question_audio } from "./audio.mjs"
import { CN_question_boolean } from "./boolean.mjs"
import { CN_question_comment } from "./comment.mjs"
import { CN_question_date } from "./date.mjs"
import { CN_question_device } from "./device.mjs"
import { CN_question_equipment } from "./equipment.mjs"
import { CN_question_list } from "./list.mjs"
import { CN_question_lookup } from "./lookup.mjs"
import { CN_question_number } from "./number.mjs"
import { CN_question_number_with_unit } from "./number_with_unit.mjs"
import { CN_question_signature } from "./signature.mjs"
import { CN_question_string } from "./string.mjs"
import { CN_question_text } from "./text.mjs"
import { CN_question_time } from "./time.mjs"

export class CN_question extends CN_base_object {
  constructor () {
    throw new Error(
      "Abstract class CN_question can't be instantiated, use static create_question() method instead."
    );
  }

  /**
   * ADD DOCS
   */
  static create_question(type, parent_el, config = {}) {
    if ("audio" == type) return new CN_question_audio(parent_el, config);
    if ("boolean" == type) return new CN_question_boolean(parent_el, config);
    if ("comment" == type) return new CN_question_comment(parent_el, config);
    if ("date" == type) return new CN_question_date(parent_el, config);
    if ("device" == type) return new CN_question_device(parent_el, config);
    if ("equipment" == type) return new CN_question_equipment(parent_el, config);
    if ("list" == type) return new CN_question_list(parent_el, config);
    if ("lookup" == type) return new CN_question_lookup(parent_el, config);
    if ("number" == type) return new CN_question_number(parent_el, config);
    if ("number_with_unit" == type) return new CN_question_number_with_unit(parent_el, config);
    if ("signature" == type) return new CN_question_signature(parent_el, config);
    if ("string" == type) return new CN_question_string(parent_el, config);
    if ("text" == type) return new CN_question_text(parent_el, config);
    if ("time" == type) return new CN_question_time(parent_el, config);

    throw new Error(`Tried to create invalid question type "${type}"`);
  }
}
