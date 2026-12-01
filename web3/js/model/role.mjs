const classes = await import(`${CENOZO_URL}/js/model/role.mjs`);

export class CN_model_role extends classes.CN_model_role {
  async clone_properties() {
    const properties = await super.clone_properties();
    delete properties.edit_address;
    delete properties.edit_phone;
    return properties;
  }
}
