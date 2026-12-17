import { CN_base_question } from "./base_question.mjs";

export class CN_question_signature extends CN_base_question {
  #canvas_el;
  #signature_btn_el;
  #signature_pad = null;
  #object_url = null;

  /**
   * Extends parent method
   */
  update_element() {
    super.update_element();

    this.#signature_btn_el.innerHTML = this.t(this.#signature_pad ? "remove_signature" : "add_signature");
  }

  /**
   * Extends parent method
   */
  _create_question_element() {
    const question_el = this.constructor.html("<div></div>");

    this.#canvas_el = this.constructor.html('<canvas class="rounded border border-1"></canvas>');
    question_el.append(this.#canvas_el);

    this.#signature_btn_el = this.constructor.html(
      '<button type="button" class="btn btn-light btn-outline-primary w-100"></button>'
    );
    this.#signature_btn_el.addEventListener("click", () => {
      if (this.#signature_pad) {
        this.#hide_signature();
      } else {
        this.#show_signature();
      }
    });
    question_el.append(this.#signature_btn_el);

    this.#hide_signature();

    window.addEventListener("resize", () => this.#on_canvas_resize());

    return question_el;
  }

  /**
   * ADD DOCS
   */
  #show_signature() {
    this.#signature_pad = new SignaturePad(this.#canvas_el, { backgroundColor: "rgb(240,240,240)" });
    this.#signature_pad.addEventListener("endStroke", async () => {
      this.#object_url = this.#signature_pad.toDataURL();
    });
    this.constructor.show(this.#canvas_el);
    this.#on_canvas_resize();
    this.#signature_btn_el.innerHTML = this.t("remove_signature");
  }

  /**
   * ADD DOCS
   */
  #hide_signature() {
    this.constructor.hide(this.#canvas_el);
    if (this.#signature_pad) this.#signature_pad.clear();
    this.#object_url = null;
    this.#signature_pad = null;
    this.#signature_btn_el.innerHTML = this.t("add_signature");
  }

  /**
   * ADD DOCS
   */
  #on_canvas_resize() {
    this.#canvas_el.style.height = "10em";
    this.#canvas_el.style.width = "100%";
    const ratio =  Math.max(window.devicePixelRatio || 1, 1);
    this.#canvas_el.width = this.#canvas_el.offsetWidth * ratio;
    this.#canvas_el.height = this.#canvas_el.offsetHeight * ratio;
    this.#canvas_el.getContext("2d").scale(ratio, ratio);
    if (this.#signature_pad && this.#object_url) this.#signature_pad.fromDataURL(this.#object_url);
  }
}
