const { CN_model_equipment } = await import(`${CENOZO_URL}/js/model/equipment.mjs`);
const { CN_session } = await import(`${CENOZO_URL}/js/session.mjs`);
import { CN_question_base_input } from "./base_input.mjs";

export class CN_question_equipment extends CN_question_base_input {}
