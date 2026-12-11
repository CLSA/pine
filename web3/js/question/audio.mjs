const { CN_input_audio } = await import(`${CENOZO_URL}/js/input/audio.mjs`);
import { CN_question_base_input } from "./base_input.mjs";

export class CN_question_audio extends CN_question_base_input {
  // getters and setters
  get_audio_type() { return this.get_form_input().get_audio_type(); }
  set_audio_type(type) { this.get_form_input().set_audio_type(type); }

  /**
   * Extend parent method
   */
  set_lang(lang) {
    super.set_lang(lang);

    const form_input = this.get_form_input();
    if (form_input) {
      form_input.set_config("record_text", this.t("record"));
      form_input.set_config("re_record_text", this.t("re_record"));
      form_input.set_config("stop_text", this.t("stop"));
    }
  }

  /**
   * Extend parent method
   */
  update_element() {
    super.update_element();

    const form_input = this.get_form_input();
    const control_div_el = form_input.get_control_div_element();
    control_div_el.querySelector("div[name=record] span").innerHTML = this.t(
      form_input.get_recording_in_progress() ? "stop" :
      form_input.get_value() ? "re_record" :
      "record"
    );
  }

  /**
   * Extend parent method
   */
  _get_input_type() {
    return "audio";
  }
}
